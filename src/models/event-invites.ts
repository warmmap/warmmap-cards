import { randomBytes } from "node:crypto";
import { database } from "@/lib/mongodb";
import { collections } from "@/config/collections";
import { inviteTokenPattern } from "@/lib/event-invite";
import { networkCollections, setActiveEvent, type EventMembership } from "./network";
import type { PublicEvent } from "@/lib/network";

export async function shareEvent(ownerId: string, eventId: string) {
  const { events } = await networkCollections();
  if (!await events.findOne({ id: eventId, ownerId })) return null;
  await events.createIndex({ inviteToken: 1 }, { unique: true, partialFilterExpression: { inviteToken: { $type: "string" } } });
  await events.updateOne({ id: eventId, ownerId, inviteToken: { $exists: false } }, { $set: { inviteToken: randomBytes(24).toString("base64url") } });
  return (await events.findOne({ id: eventId, ownerId }))!.inviteToken!;
}

export async function publicEvent(token: string): Promise<PublicEvent | null> {
  if (!inviteTokenPattern.test(token)) return null;
  const { events } = await networkCollections();
  const event = await events.findOne({ inviteToken: token });
  return event ? { id: event.id, name: event.name, date: event.date, location: event.location } : null;
}

export async function joinSharedEvent(userId: string, token: string) {
  if (!inviteTokenPattern.test(token)) return null;
  const { events } = await networkCollections();
  const event = await events.findOne({ inviteToken: token });
  if (!event) return null;
  if (event.ownerId !== userId) {
    const db = await database();
    const memberships = db.collection<EventMembership>(collections.memberships);
    await memberships.createIndex({ userId: 1, eventId: 1 }, { unique: true });
    try { await memberships.updateOne({ userId, eventId: event.id }, { $setOnInsert: { userId, eventId: event.id, joinedAt: new Date().toISOString(), notes: "" } }, { upsert: true }); }
    catch (error) { if ((error as { code?: number }).code !== 11000) throw error; }
  }
  await setActiveEvent(userId, event.id);
  return event.id;
}
