import { createHash, randomUUID } from "node:crypto";
import { database } from "@/lib/mongodb";
import { contactIdentity, meetingContext, type NetworkEvent, type SavedContact, type SaveContactInput } from "@/lib/network";
import { collections } from "@/config/collections";
type ContactDocument = SavedContact & { ownerId: string; fingerprint: string };
type EventDocument = Omit<NetworkEvent, "role" | "shareToken"> & { ownerId: string; inviteToken?: string };
export type EventMembership = { eventId: string; userId: string; joinedAt: string; notes: string };
export async function networkCollections() { const db = await database(); return { contacts: db.collection<ContactDocument>(collections.contacts), events: db.collection<EventDocument>(collections.events) }; }
export async function loadNetwork(ownerId: string) {
  const { contacts, events } = await networkCollections();
  const db = await database();
  const [saved, memberships, preferences] = await Promise.all([contacts.find({ ownerId }, { projection: { _id: 0, ownerId: 0, fingerprint: 0 } }).sort({ updatedAt: -1 }).toArray(), db.collection<EventMembership>(collections.memberships).find({ userId: ownerId }).toArray(), db.collection<{ _id: string; activeEventId: string }>(collections.preferences).findOne({ _id: ownerId })]);
  const documents = await events.find({ $or: [{ ownerId }, { id: { $in: memberships.map(item => item.eventId) } }] }).sort({ date: -1 }).toArray();
  const occasions: NetworkEvent[] = documents.map(event => {
    const owns = event.ownerId === ownerId;
    return { id: event.id, name: event.name, date: event.date, location: event.location, createdAt: event.createdAt, notes: owns ? event.notes : memberships.find(item => item.eventId === event.id)?.notes || "", role: owns ? "organizer" : "member", ...(owns && event.inviteToken ? { shareToken: event.inviteToken } : {}) };
  });
  return { contacts: saved, events: occasions, activeEventId: occasions.some(event => event.id === preferences?.activeEventId) ? preferences!.activeEventId : "" };
}
export async function canAccessEvent(userId: string, eventId: string) {
  const { events } = await networkCollections();
  const event = await events.findOne({ id: eventId });
  if (!event) return false;
  if (event.ownerId === userId) return true;
  const db = await database();
  return Boolean(await db.collection<EventMembership>(collections.memberships).findOne({ userId, eventId }));
}
export async function setActiveEvent(ownerId: string, eventId: string) {
  if (eventId && !await canAccessEvent(ownerId, eventId)) return false;
  const db = await database();
  await db.collection<{ _id: string; activeEventId: string }>(collections.preferences).updateOne({ _id: ownerId }, { $set: { activeEventId: eventId } }, { upsert: true });
  return true;
}
export async function saveToNetwork(ownerId: string, input: SaveContactInput) {
  const { contacts, events } = await networkCollections();
  if (input.meeting.eventId && !await canAccessEvent(ownerId, input.meeting.eventId)) return null;
  const context = meetingContext(input.meeting.eventId ? await events.findOne({ id: input.meeting.eventId }) : null);
  await contacts.createIndex({ ownerId: 1, fingerprint: 1 }, { unique: true });
  const fingerprint = createHash("sha256").update(contactIdentity(input.details, input.sourceSlug)).digest("hex");
  const identity = { ownerId, $or: [{ fingerprint }, ...(input.sourceSlug ? [{ sourceSlug: input.sourceSlug }] : [])] };
  const match = { ...identity, ...(input.scanId ? { "meetings.id": { $ne: input.scanId } } : {}) };
  const meetingId = input.scanId || randomUUID();
  const now = new Date().toISOString();
  const update = { $set: { details: input.details, updatedAt: now, ...(input.sourceSlug ? { sourceSlug: input.sourceSlug } : {}) }, $setOnInsert: { id: randomUUID(), ownerId, fingerprint, createdAt: now, ...(!input.sourceSlug ? { sourceSlug: "" } : {}) }, $push: { meetings: { ...input.meeting, ...context, id: meetingId, createdAt: now } } };
  try { await contacts.updateOne(match, update, { upsert: true }); }
  catch (error) { if ((error as { code?: number }).code !== 11000) throw error; await contacts.updateOne(match, update); }
  const contact = await contacts.findOne(identity, { projection: { id: 1 } });
  if (!contact) throw new Error("Contact save did not complete");
  return { contactId: contact.id, meetingId };
}
