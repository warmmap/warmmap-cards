import { test } from "node:test";
import assert from "node:assert/strict";
import { demoProfile, profileSchema, toVCard } from "./contact";
import { parseQrPayload } from "./scan";
import QRCode from "qrcode";
import jsQR from "jsqr";
import { workspaceView, workspaceViews } from "./workspace-view";
import { qrPayload, unwrapContactQr } from "./qr";
test("workspace links restore all tabs and keep contact review after sign-in", () => {
  for (const view of workspaceViews) assert.equal(workspaceView(`?view=${view}`), view);
  assert.equal(workspaceView("?view=unknown"), "overview");
  assert.equal(safeSignInReturn("/?view=contacts"), "/?view=contacts");
  assert.equal(safeSignInReturn("/?view=contacts&next=https://example.com"), "/");
});
import { eventInviteToken, invitePath, safeSignInReturn } from "./event-invite";
import { activeNetworkEvent, meetingContext, meetingEventName, contactFromPayload, contactIdentity, eventInputSchema, meetingInputSchema, saveContactSchema } from "./network";
test("rejects unsafe URLs and malformed email", () => {
  assert.equal(profileSchema.safeParse({ ...demoProfile, website: "javascript:alert(1)" }).success, false);
  assert.equal(profileSchema.safeParse({ ...demoProfile, email: "not-an-email" }).success, false);
  assert.equal(profileSchema.safeParse(demoProfile).success, true);
});
test("accepts bare website and social links in profile and saved contact forms", () => {
  const profile = profileSchema.parse({
    ...demoProfile,
    website: " warmmap.com ",
    linkedin: "linkedin.com/in/alex",
    instagram: "http://instagram.com/alex",
  });
  assert.equal(profile.website, "https://warmmap.com");
  assert.equal(profile.linkedin, "https://linkedin.com/in/alex");
  assert.equal(profile.instagram, "http://instagram.com/alex");
  const contact = saveContactSchema.parse({
    details: { ...profile, website: "www.warmmap.com/about?from=card#team" },
    meeting: { eventId: "", metOn: "2026-12-15", notes: "" },
  });
  assert.equal(contact.details.website, "https://www.warmmap.com/about?from=card#team");
  for (const website of ["just a name", "/about", "ftp://warmmap.com", "example.com@other.example", "https://user:pass@warmmap.com"]) {
    assert.equal(profileSchema.safeParse({ ...demoProfile, website }).success, false, website);
  }
});
test("escapes vCard newlines, delimiters, and backslashes", () => {
  const result = toVCard({ ...demoProfile, name: "Alex;Morgan, Jr.", bio: "Hello\r\nTEL:evil\\test" });
  assert.ok(result.includes("FN:Alex\\;Morgan\\, Jr."));
  assert.ok(result.includes("NOTE:Hello\\nTEL:evil\\\\test"));
  assert.equal(result.includes("\r\nTEL:evil"), false);
  assert.ok(result.endsWith("END:VCARD\r\n"));
});
test("folds Unicode vCard lines to at most 75 bytes without losing characters", () => {
  const profile = { ...demoProfile, bio: "☀️ a warm hello, ".repeat(20) };
  const card = toVCard(profile);
  for (const line of card.split("\r\n")) assert.ok(Buffer.byteLength(line, "utf8") <= 75);
  assert.ok(card.replace(/\r\n /g, "").includes("NOTE:☀️ a warm hello\\, ".repeat(1)));
});
test("scanner decodes generated contact and profile QR codes", () => {
  for (const payload of [toVCard(demoProfile), "https://warmmap.example/p/123"]) {
    const qr = QRCode.create(payload, { errorCorrectionLevel: "M" });
    const scale = 5, margin = 4;
    const size = (qr.modules.size + margin * 2) * scale;
    const pixels = new Uint8ClampedArray(size * size * 4).fill(255);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const row = Math.floor(y / scale) - margin, col = Math.floor(x / scale) - margin;
      if (row >= 0 && col >= 0 && row < qr.modules.size && col < qr.modules.size && qr.modules.get(row, col)) {
        const i = (y * size + x) * 4; pixels[i] = pixels[i + 1] = pixels[i + 2] = 0;
      }
    }
    const decoded = jsQR(pixels, size, size);
    assert.equal(decoded?.data, payload);
    const result = parseQrPayload(decoded!.data);
    if (result.type === "vcard") assert.equal(result.name, demoProfile.name);
    else assert.equal(result.url, payload);
  }
});
test("scanner rejects unsafe and unsupported QR payloads", () => {
  for (const value of ["javascript:alert(1)", "data:text/html,hello", "https://user:secret@example.com", "some text", "BEGIN:VCARD\nFN:unfinished"]) {
    assert.throws(() => parseQrPayload(value));
  }
  const result = parseQrPayload("BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Alex\\, Mor\r\n gan\r\nEND:VCARD");
  assert.equal(result.type === "vcard" && result.name, "Alex, Morgan");
});
test("imports QR contact fields without treating the person's bio as a private note", () => {
  const details = contactFromPayload(toVCard(demoProfile));
  assert.equal(details.name, demoProfile.name);
  assert.equal(details.email, demoProfile.email);
  assert.equal(details.phone, demoProfile.phone);
  assert.equal(details.bio, demoProfile.bio);
  assert.equal("notes" in details, false);
  assert.equal(contactIdentity(details), contactIdentity({ ...details, email: details.email.toUpperCase() }));
});
test("validates event references and real calendar dates", () => {
  assert.equal(eventInputSchema.safeParse({ name: "Meetup", date: "2026-02-30", location: "", notes: "" }).success, false);
  assert.equal(meetingInputSchema.safeParse({ eventId: "someone-elses-id", metOn: "2026-12-15", notes: "" }).success, false);
  const saved = saveContactSchema.parse({ details: demoProfile, sourceSlug: "", meeting: { eventId: "", metOn: "2026-12-15", notes: "Discussed design systems" }, ownerId: "attacker" });
  assert.equal("ownerId" in saved, false);
  assert.equal(saved.meeting.notes, "Discussed design systems");
  assert.equal("published" in saved.details, false);
});
test("untrusted scanned websites become editable links, never server fetch targets", () => {
  const details = contactFromPayload("https://example.com/person");
  assert.equal(details.website, "https://example.com/person");
  assert.equal(details.name, "example.com");
  const details2 = contactFromPayload("BEGIN:VCARD\nVERSION:3.0\nFN:Pat\nURL:javascript:alert(1)\nEMAIL:invalid\nEND:VCARD");
  assert.equal(details2.website, ""); assert.equal(details2.email, "");
});
test("all generated QRs open the app; private snapshots round-trip without publishing", () => {
  assert.equal(unwrapContactQr(qrPayload(demoProfile, "https://cards.example.com"), "https://cards.example.com"), toVCard(demoProfile));
  const live = { ...demoProfile, published: true, slug: "0a499ef6-a318-4096-b678-2805bd652431" };
  assert.equal(qrPayload(live, "https://cards.example.com"), `https://cards.example.com/p/${live.slug}`);
  assert.equal(unwrapContactQr(qrPayload(live, "https://cards.example.com", true), "https://cards.example.com"), toVCard(live));
  const unsaved = { ...live, slug: "" };
  assert.equal(unwrapContactQr(qrPayload(unsaved, "https://cards.example.com"), "https://cards.example.com"), toVCard(unsaved));
});
test("active event resolves only to an event present in the account", () => {
  const event = { id: "0a499ef6-a318-4096-b678-2805bd652431", name: "Meetup", date: "2026-12-15", location: "", notes: "", createdAt: "2026-12-15T00:00:00Z" };
  assert.equal(activeNetworkEvent({ contacts: [], events: [event], activeEventId: event.id })?.name, "Meetup");
  assert.equal(activeNetworkEvent({ contacts: [], events: [event], activeEventId: "another-account-event" }), null);
  assert.equal(activeNetworkEvent({ contacts: [], events: [event], activeEventId: "" }), null);
});
test("event invitations use exact app origins and preserve safe sign-in return paths", () => {
  const token = "a".repeat(32);
  const path = invitePath(token);
  assert.equal(eventInviteToken(`https://cards.example.com${path}`, "https://cards.example.com"), token);
  assert.equal(eventInviteToken(`https://attacker.example${path}`, "https://cards.example.com"), null);
  assert.equal(eventInviteToken(`https://cards.example.com.attacker.test${path}`, "https://cards.example.com"), null);
  assert.equal(eventInviteToken(`https://user:password@cards.example.com${path}`, "https://cards.example.com"), null);
  assert.equal(safeSignInReturn(path), path);
  for (const value of ["https://attacker.test", "//attacker.test", "/\\attacker.test", "/join/short", "/join/" + token + "/../../signin"]) assert.equal(safeSignInReturn(value), "/");
  assert.throws(() => invitePath("invalid"));
});

test("contact snapshot links preserve Unicode and reject malformed or foreign payloads", () => {
  const profile = { ...demoProfile, name: "आदित्य ☀", bio: "Hello, नमस्ते" };
  const origin = "https://cards.example.com";
  const link = qrPayload(profile, origin);
  assert.equal(new URL(link).pathname, "/collect");
  assert.equal(contactFromPayload(unwrapContactQr(link, origin)).name, profile.name);
  assert.equal(unwrapContactQr(link, "https://other.example"), link);
  for (const value of ["/collect", "/collect#card=bad", "/collect#card=!!!"]) assert.throws(() => unwrapContactQr(new URL(value, origin).href, origin));
});
test("meeting context stores only public event details and labels unassigned meetings Unknown", () => {
  const event = { id: crypto.randomUUID(), name: "Meetup", date: "2026-12-15", location: "Pune", notes: "private organizer notes", createdAt: "today" };
  const context = meetingContext(event);
  assert.deepEqual(context.event, { id: event.id, name: event.name, date: event.date, location: event.location });
  assert.equal(meetingContext(null).eventLabel, "Unknown");
  const meeting = { id: crypto.randomUUID(), createdAt: "today", eventId: event.id, metOn: event.date, notes: "Private conversation", ...context };
  assert.equal(meetingEventName(meeting, []), "Meetup");
  assert.equal(meetingEventName({ ...meeting, eventId: "", ...meetingContext(null) }, []), "Unknown");
});
