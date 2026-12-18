import { loadEnvConfig } from "@next/env";
import { encode } from "next-auth/jwt";
import { MongoClient } from "mongodb";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { demoProfile } from "../src/lib/contact";
import { collections } from "../src/config/collections";
import jsQR from "jsqr";

// Exercise the real local routes with short-lived test sessions, then remove only
// records belonging to the unique test accounts. Never runs against a remote app.
async function main() {
  loadEnvConfig(process.cwd());
  const base = new URL(process.env.AUTH_URL || "http://127.0.0.1:3000");
  assert.ok(["localhost", "127.0.0.1"].includes(base.hostname) && base.protocol === "http:", "Integration tests require a local HTTP app");
  assert.ok(process.env.AUTH_SECRET && process.env.MONGODB_URI, "Configure AUTH_SECRET and MONGODB_URI first");
  const ownerA = `warmmap-test-${randomUUID()}`, ownerB = `warmmap-test-${randomUUID()}`;
  const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || "warmmap_cards");
  const cookie = async (sub: string) => `authjs.session-token=${await encode({ secret: process.env.AUTH_SECRET!, salt: "authjs.session-token", token: { sub, name: "Integration Test", email: "integration@example.com" }, maxAge: 300 })}`;
  const cookies = { a: await cookie(ownerA), b: await cookie(ownerB) };
  async function request(path: string, user: "a" | "b" | null, body?: unknown, method = "POST", expected = 200) {
    const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(30000), method: body ? method : "GET", headers: { ...(user ? { Cookie: cookies[user] } : {}), Origin: base.origin, "Content-Type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
    assert.ok(response.headers.get("content-type")?.includes("application/json"), `${path}: expected JSON, received HTTP ${response.status}`);
    const data = await response.json(); assert.equal(response.status, expected, `${path}: ${data.error || response.status}`); return data;
  }
  try {
    const providers = await request("/api/auth/providers", null);
    assert.equal(providers.google.callbackUrl, new URL("/api/auth/callback/google", base).href);
    await request("/api/network", null, undefined, "GET", 401);
    await request("/api/profile/qr", null, undefined, "GET", 401);
    const profile = (await request("/api/profile", "a", { ...demoProfile, published: true }, "PUT")).profile;
    const publishedQr = await fetch(new URL("/api/profile/qr", base), { headers: { Cookie: cookies.a } });
    assert.equal(publishedQr.status, 200); assert.ok(publishedQr.headers.get("content-disposition")?.includes("warmmap-qr.png"));
    assert.equal(publishedQr.headers.get("content-type"), "image/png");
    const publishedPng = Buffer.from(await publishedQr.arrayBuffer());
    assert.equal(publishedPng.subarray(0, 8).toString("hex"), "89504e470d0a1a0a"); assert.equal(publishedPng.readUInt32BE(16), 800);
    await request("/api/profile/qr", "b", undefined, "GET", 404);
    assert.equal((await request("/api/profile", "b")).profile, null);
    const event = (await request("/api/network/events", "a", { name: "Integration meetup", date: "2026-12-15", location: "Test venue", notes: "Private event" }, "POST", 201)).event;
    await request("/api/network/active-event", null, { eventId: event.id }, "PUT", 401);
    await request("/api/network/active-event", "b", { eventId: event.id }, "PUT", 404);
    await request("/api/network/active-event", "a", { eventId: event.id }, "PUT");
    assert.equal((await request("/api/network", "a")).activeEventId, event.id);
    assert.equal((await request("/api/network", "b")).activeEventId, "");
    const input = { details: demoProfile, sourceSlug: profile.slug, meeting: { eventId: event.id, metOn: "2026-12-15", notes: "Private first conversation" } };
    await request("/api/network/contacts", "b", input, "POST", 400);
    await request("/api/network/contacts", "a", input, "POST", 201);
    await request("/api/network/contacts", "a", { ...input, meeting: { ...input.meeting, notes: "Private second conversation" } }, "POST", 201);
    const network = await request("/api/network", "a");
    assert.equal(network.contacts.length, 1); assert.equal(network.contacts[0].meetings.length, 2); assert.equal(network.events.length, 1);
    const scanId = randomUUID();
    const scan = { ...input, scanId, meeting: { ...input.meeting, notes: "Auto-saved scan" } };
    const [savedScan, retry] = await Promise.all([request("/api/network/contacts", "a", scan, "POST", 201), request("/api/network/contacts", "a", scan, "POST", 201)]);
    assert.equal(savedScan.meetingId, retry.meetingId); assert.equal(savedScan.meetingId, scanId);
    const afterScan = await request("/api/network", "a");
    assert.deepEqual(afterScan.contacts[0].meetings[0].event, { id: event.id, name: event.name, date: event.date, location: event.location });
    assert.equal(afterScan.contacts.length, 1); assert.equal(afterScan.contacts[0].meetings.length, 3);
    assert.equal(afterScan.contacts[0].meetings.find((meeting: { id: string }) => meeting.id === scanId).eventId, event.id);
    const secondEvent = (await request("/api/network/events", "a", { name: "Second meetup", date: "2026-12-16", location: "", notes: "" }, "POST", 201)).event;
    await request("/api/network/active-event", "a", { eventId: secondEvent.id }, "PUT");
    assert.equal((await request("/api/network", "a")).activeEventId, secondEvent.id);
    assert.equal((await request("/api/network", "a")).contacts[0].meetings.find((meeting: { id: string }) => meeting.id === scanId).eventId, event.id);
    await request("/api/network/active-event", "a", { eventId: "" }, "PUT");
    assert.equal((await request("/api/network", "a")).activeEventId, "");
    assert.equal("ownerId" in network.contacts[0], false);
    const other = await request("/api/network", "b"); assert.equal(other.contacts.length, 0); assert.equal(other.events.length, 0);
    // One shared event, separate account memberships and contact collections.
    const invitation = await request(`/api/network/events/${event.id}/share`, "a", {});
    assert.equal((await request(`/api/network/events/${event.id}/share`, "a", {})).token, invitation.token);
    const preview = (await request(`/api/events/${invitation.token}`, null)).event;
    assert.deepEqual(Object.keys(preview).sort(), ["date", "id", "location", "name"]);
    assert.equal(preview.id, event.id); assert.equal(JSON.stringify(preview).includes("Private event"), false);
    await request(`/api/network/events/${event.id}/share`, "b", {}, "POST", 403);
    await request("/api/network/events/join", null, { token: invitation.token }, "POST", 401);
    await request("/api/network/events/join", "b", { token: "bad-token" }, "POST", 400);
    await request("/api/network/events/join", "b", { token: "z".repeat(32) }, "POST", 404);
    const qrResponse = await fetch(new URL(`/api/events/${invitation.token}/qr`, base));
    assert.equal(qrResponse.status, 200); assert.equal(qrResponse.headers.get("content-type"), "image/png");
    const { PNG } = require("pngjs");
    const eventPng = PNG.sync.read(Buffer.from(await qrResponse.arrayBuffer()));
    assert.equal(jsQR(new Uint8ClampedArray(eventPng.data), eventPng.width, eventPng.height)?.data, invitation.joinUrl);
    const publicJoin = await fetch(invitation.joinUrl);
    assert.equal(publicJoin.status, 200); const joinHtml = await publicJoin.text();
    assert.ok(joinHtml.includes(event.name)); assert.ok(!joinHtml.includes("Private event"));
    assert.equal((await request("/api/network/events/join", "b", { token: invitation.token })).eventId, event.id);
    await request("/api/network/events/join", "b", { token: invitation.token });
    const memberNetwork = await request("/api/network", "b");
    assert.equal(memberNetwork.activeEventId, event.id); assert.equal(memberNetwork.events.length, 1);
    assert.equal(memberNetwork.events[0].id, event.id); assert.equal(memberNetwork.events[0].role, "member");
    assert.equal(memberNetwork.events[0].notes, ""); assert.equal("shareToken" in memberNetwork.events[0], false);
    assert.equal(memberNetwork.contacts.length, 0);
    assert.equal(await db.collection(collections.memberships).countDocuments({ userId: ownerB, eventId: event.id }), 1);
    assert.equal(await db.collection(collections.events).countDocuments({ id: event.id }), 1);
    const memberSaved = await request("/api/network/contacts", "b", { ...input, scanId: randomUUID(), meeting: { ...input.meeting, notes: "Only attendee B can see this" } }, "POST", 201);
    assert.notEqual(memberSaved.contactId, network.contacts[0].id);
    await request(`/api/network/contacts/${memberSaved.contactId}/meetings/${memberSaved.meetingId}`, "b", { ...input.meeting, notes: "Attendee B updated private note" }, "PATCH");
    const memberAfterScan = await request("/api/network", "b");
    assert.equal(memberAfterScan.contacts.length, 1); assert.equal(memberAfterScan.contacts[0].meetings[0].eventId, event.id);
    assert.equal(memberAfterScan.contacts[0].meetings[0].notes, "Attendee B updated private note");
    const organizerAfterJoin = await request("/api/network", "a");
    assert.equal(organizerAfterJoin.contacts.length, 1); assert.equal(organizerAfterJoin.contacts[0].meetings.length, 3);
    assert.ok(!JSON.stringify(organizerAfterJoin).includes("Attendee B updated private note"));
    assert.equal(organizerAfterJoin.events.find((item: { id: string }) => item.id === event.id).notes, "Private event");
    assert.equal(organizerAfterJoin.activeEventId, "");
    await request(`/api/network/contacts/${memberSaved.contactId}/meetings/${memberSaved.meetingId}`, "a", input.meeting, "PATCH", 404);
    await request(`/api/network/events/${event.id}/share`, "b", {}, "POST", 403);
    await request("/api/network/active-event", "b", { eventId: "" }, "PUT");
    assert.equal((await request("/api/network", "b")).contacts[0].meetings[0].eventId, event.id);
    await request("/api/network/resolve", null, { payload: invitation.joinUrl }, "POST", 400);
    const person = network.contacts[0], meeting = person.meetings[0];
    await request(`/api/network/contacts/${person.id}/meetings/${meeting.id}`, "b", input.meeting, "PATCH", 404);
    await request(`/api/network/contacts/${person.id}/meetings/${meeting.id}`, "a", { ...input.meeting, notes: "Updated private note" }, "PATCH");
    assert.equal((await request("/api/network", "a")).contacts[0].meetings[0].notes, "Updated private note");
    const resolved = await request("/api/network/resolve", null, { payload: new URL(`/p/${profile.slug}`, base).href });
    assert.equal(resolved.sourceSlug, profile.slug); assert.equal("meetings" in resolved.details, false); assert.equal("notes" in resolved.details, false);
    await request(`/api/contacts/${profile.slug}`, null, undefined, "GET", 410);
    await request("/api/profile", "a", { ...demoProfile, published: false }, "PUT");
    const privateQr = await fetch(new URL("/api/profile/qr", base), { headers: { Cookie: cookies.a } });
    assert.equal(privateQr.status, 200); const privatePng = Buffer.from(await privateQr.arrayBuffer());
    assert.equal(privatePng.subarray(0, 8).toString("hex"), "89504e470d0a1a0a"); assert.notDeepEqual(privatePng, publishedPng);
    await request("/api/network/resolve", null, { payload: new URL(`/p/${profile.slug}`, base).href }, "POST", 404);

    const decodedPrivate = PNG.sync.read(privatePng);
    const appLink = jsQR(new Uint8ClampedArray(decodedPrivate.data), decodedPrivate.width, decodedPrivate.height)?.data;
    assert.ok(appLink && new URL(appLink).pathname === "/collect");
    const snapshot = await request("/api/network/resolve", null, { payload: appLink });
    assert.equal(snapshot.details.email, demoProfile.email);
    assert.equal(snapshot.sourceSlug, "");
    assert.equal((await fetch(new URL("/collect", base))).status, 200);
    const unknownReceipt = await request("/api/network/contacts", "a", { ...input, scanId: randomUUID(), meeting: { ...input.meeting, eventId: "", notes: "Reconnect over shared interests" } }, "POST", 201);
    const unknown = (await request("/api/network", "a")).contacts[0].meetings.find((item: { id: string }) => item.id === unknownReceipt.meetingId);
    assert.equal(unknown.eventId, ""); assert.equal(unknown.event, null); assert.equal(unknown.eventLabel, "Unknown");
    await request(`/api/network/contacts/${unknownReceipt.contactId}/meetings/${unknownReceipt.meetingId}`, "a", input.meeting, "PATCH");
    const reassigned = (await request("/api/network", "a")).contacts[0].meetings.find((item: { id: string }) => item.id === unknownReceipt.meetingId);
    assert.equal(reassigned.event.name, event.name); assert.equal(reassigned.eventLabel, event.name);
    assert.equal((await request("/api/network", "a")).contacts.length, 1);

    const presetInput = { name: "Event email card", audience: "Speaker shortlist", eventId: event.id, fields: ["email"], theme: "sage" };
    await request("/api/qr-presets", null, undefined, "GET", 401);
    await request("/api/qr-presets", "a", { ...presetInput, eventId: randomUUID() }, "POST", 404);
    const emailPreset = (await request("/api/qr-presets", "a", presetInput, "POST", 201)).preset;
    const phonePreset = (await request("/api/qr-presets", "a", {
      ...presetInput, name: "Phone card", eventId: "", fields: ["phone"], theme: "midnight",
    }, "POST", 201)).preset;
    assert.notEqual(emailPreset.id, phonePreset.id);
    const library = (await request("/api/qr-presets", "a")).presets;
    assert.deepEqual(new Set(library.map((preset: { id: string }) => preset.id)), new Set([emailPreset.id, phonePreset.id]));
    assert.deepEqual((await request("/api/qr-presets", "b")).presets, []);
    await request(`/api/qr-presets/${emailPreset.id}`, "b", {}, "DELETE", 404);

    const emailUrl = new URL(`/card/${emailPreset.id}`, base);
    const phoneUrl = new URL(`/card/${phonePreset.id}`, base);
    const cardPage = await fetch(emailUrl);
    assert.equal(cardPage.status, 200);
    const cardHtml = await cardPage.text();
    assert.ok(cardHtml.includes(demoProfile.email));
    for (const privateValue of [presetInput.name, presetInput.audience, event.name, demoProfile.phone, demoProfile.bio, profile.slug]) {
      assert.ok(!cardHtml.includes(privateValue), "Shared card HTML must omit private details");
    }
    await request("/api/profile", "a", { ...demoProfile, email: "later@example.com", published: true }, "PUT");
    const scannedEmail = await request("/api/network/resolve", null, { payload: emailUrl.href });
    assert.equal(scannedEmail.sourceSlug, emailPreset.id);
    assert.equal(scannedEmail.details.email, demoProfile.email);
    assert.equal(scannedEmail.details.phone, "");
    const scannedPhone = await request("/api/network/resolve", "b", { payload: phoneUrl.href });
    assert.equal(scannedPhone.details.email, "");
    assert.equal(scannedPhone.details.phone, demoProfile.phone);

    await request(`/api/qr-presets/${emailPreset.id}`, "a", {}, "DELETE");
    await request("/api/network/resolve", null, { payload: emailUrl.href }, "POST", 404);
    assert.equal((await fetch(emailUrl)).status, 404);
    await request("/api/network/resolve", null, { payload: phoneUrl.href });
    console.log("PASS: shared events, account contacts and notes, and independent QR presets with field privacy, stable snapshots, and revocation.");
  } finally {
    await db.collection(collections.qrPresets).deleteMany({ ownerId: { $in: [ownerA, ownerB] } });
    await db.collection(collections.contacts).deleteMany({ ownerId: { $in: [ownerA, ownerB] } });
    await db.collection(collections.events).deleteMany({ ownerId: { $in: [ownerA, ownerB] } });
    await db.collection(collections.preferences).deleteMany({ _id: { $in: [ownerA, ownerB] } } as never);
    await db.collection(collections.memberships).deleteMany({ userId: { $in: [ownerA, ownerB] } });
    await db.collection(collections.profiles).deleteMany({ _id: { $in: [ownerA, ownerB] } } as never);
    await client.close();
  }
}
main().catch(error => { console.error(error instanceof assert.AssertionError ? error.message : `Integration check failed (${error.name}). No credentials are printed.`); process.exitCode = 1; });
