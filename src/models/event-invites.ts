import { randomBytes } from "node:crypto";
import { database } from "@/lib/mongodb";
import { collections } from "@/config/collections";
import { inviteTokenPattern, type InviteSettings } from "@/lib/event-invite";
import { ApiError } from "@/lib/api";
import { networkCollections, setActiveEvent, type EventMembership } from "./network";
import type { PublicEvent } from "@/lib/network";

export async function shareEvent(ownerId: string, eventId: string) {
  const { events } = await networkCollections();
  const owned = { id: eventId, ownerId, archived: { $ne: true } };
  if (!await events.findOne(owned)) return null;
  await events.createIndex({ inviteToken: 1 }, { unique: true, partialFilterExpression: { inviteToken: { $type: "string" } } });
  await events.updateOne({ ...owned, inviteDisabled: { $ne: true }, inviteToken: { $exists: false } }, { $set: { inviteToken: randomBytes(24).toString("base64url") } });
  return inviteView(await events.findOne(owned));
}

function inviteView(event: { inviteToken?: string; inviteExpires?: string; inviteEmails?: string[] } | null) {
  return event && { token: event.inviteToken ?? "", expires: event.inviteExpires ?? "", emails: event.inviteEmails ?? [] };
}

export async function editEventInvitation(ownerId: string, eventId: string, input: InviteSettings) {
  const { events } = await networkCollections();
  const settings = { inviteExpires: input.expires, inviteEmails: [...new Set(input.emails.map(email => email.toLowerCase()))] };
  const action = input.action === "revoke"
    ? { $set: { ...settings, inviteDisabled: true }, $unset: { inviteToken: "" as const } }
    : input.action === "regenerate"
      ? { $set: { ...settings, inviteDisabled: false, inviteToken: randomBytes(24).toString("base64url") } }
      : { $set: settings };
  return inviteView(await events.findOneAndUpdate({ id: eventId, ownerId, archived: { $ne: true } }, action, { returnDocument: "after" }));
}

const openInvitation = (token: string) => ({
  inviteToken: token,
  archived: { $ne: true },
  inviteDisabled: { $ne: true },
  $or: [{ inviteExpires: { $exists: false } }, { inviteExpires: "" }, { inviteExpires: { $gte: new Date().toISOString().slice(0, 10) } }],
});

export async function publicEvent(token: string): Promise<PublicEvent | null> {
  if (!inviteTokenPattern.test(token)) return null;
  const { events } = await networkCollections();
  const event = await events.findOne(openInvitation(token));
  return event ? { id: event.id, name: event.name, date: event.date, location: event.location } : null;
}

export async function joinSharedEvent(userId: string, token: string, verifiedEmail?: string) {
  if (!inviteTokenPattern.test(token)) return null;
  const { events } = await networkCollections();
  const event = await events.findOne(openInvitation(token));
  if (!event) return null;
  if (event.ownerId !== userId) {
    if (event.inviteEmails?.length && (!verifiedEmail || !event.inviteEmails.includes(verifiedEmail.toLowerCase()))) {
      throw new ApiError("Use an invited Google account to join this event.", 403);
    }
    const db = await database();
    const memberships = db.collection<EventMembership>(collections.memberships);
    await memberships.createIndex({ userId: 1, eventId: 1 }, { unique: true });
    try { await memberships.updateOne({ userId, eventId: event.id }, { $setOnInsert: { userId, eventId: event.id, joinedAt: new Date().toISOString(), notes: "" } }, { upsert: true }); }
    catch (error) { if ((error as { code?: number }).code !== 11000) throw error; }
  }
  return await setActiveEvent(userId, event.id) ? event.id : null;
}
