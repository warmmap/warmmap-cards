import { createHash, randomUUID } from "node:crypto";
import { database } from "@/lib/mongodb";
import { contactIdentity, meetingContext, type NetworkEvent, type SavedContact, type SaveContactInput, type SaveReceipt } from "@/lib/network";
import { collections } from "@/config/collections";
type ContactDocument = SavedContact & { ownerId: string; fingerprint: string; identities?: string[]; sourceSlugs?: string[]; editedFields?: string[] };
type EventDocument = Omit<NetworkEvent, "role" | "shareToken"> & {
  ownerId: string; inviteToken?: string; inviteDisabled?: boolean; inviteExpires?: string; inviteEmails?: string[];
};
export type EventMembership = { eventId: string; userId: string; joinedAt: string; notes: string };
export async function networkCollections() { const db = await database(); return { contacts: db.collection<ContactDocument>(collections.contacts), events: db.collection<EventDocument>(collections.events) }; }
export async function loadNetwork(ownerId: string) {
  const { contacts, events } = await networkCollections();
  const db = await database();
  const [saved, memberships, preferences] = await Promise.all([contacts.find({ ownerId }, { projection: { _id: 0, ownerId: 0, fingerprint: 0, identities: 0, sourceSlugs: 0, editedFields: 0 } }).sort({ updatedAt: -1 }).toArray(), db.collection<EventMembership>(collections.memberships).find({ userId: ownerId }).toArray(), db.collection<{ _id: string; activeEventId: string }>(collections.preferences).findOne({ _id: ownerId })]);
  const documents = await events.find({ $or: [{ ownerId }, { id: { $in: memberships.map(item => item.eventId) } }] }).sort({ date: -1 }).toArray();
  const occasions: NetworkEvent[] = documents.map(event => {
    const owns = event.ownerId === ownerId;
    return { id: event.id, name: event.name, date: event.date, location: event.location, createdAt: event.createdAt, archived: Boolean(event.archived), notes: owns ? event.notes : memberships.find(item => item.eventId === event.id)?.notes || "", role: owns ? "organizer" : "member", ...(owns && event.inviteToken ? { shareToken: event.inviteToken } : {}) };
  });
  return { contacts: saved, events: occasions, activeEventId: occasions.some(event => event.id === preferences?.activeEventId && !event.archived) ? preferences!.activeEventId : "" };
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
  if (eventId) {
    const { events } = await networkCollections();
    if (!await events.findOne({ id: eventId, archived: { $ne: true } }) || !await canAccessEvent(ownerId, eventId)) return false;
  }
  const db = await database();
  await db.collection<{ _id: string; activeEventId: string }>(collections.preferences).updateOne({ _id: ownerId }, { $set: { activeEventId: eventId } }, { upsert: true });
  return true;
}
export function fingerprintFor(details: SaveContactInput["details"], sourceSlug = "") {
  return createHash("sha256").update(contactIdentity(details, sourceSlug)).digest("hex");
}

export async function saveToNetwork(ownerId: string, input: SaveContactInput): Promise<SaveReceipt | null> {
  const { contacts, events } = await networkCollections();
  if (input.meeting.eventId && !await canAccessEvent(ownerId, input.meeting.eventId)) return null;
  const context = meetingContext(input.meeting.eventId ? await events.findOne({ id: input.meeting.eventId }) : null);
  await contacts.createIndex({ ownerId: 1, fingerprint: 1 }, { unique: true });
  const fingerprint = fingerprintFor(input.details, input.sourceSlug);
  const identity = { ownerId, $or: [{ fingerprint }, { identities: fingerprint }, ...(input.sourceSlug ? [{ sourceSlug: input.sourceSlug }, { sourceSlugs: input.sourceSlug }] : [])] };
  const meetingId = input.scanId || randomUUID();
  const now = new Date().toISOString();
  const meeting = { ...input.meeting, ...context, id: meetingId, createdAt: now };
  const db = await database();
  return db.client.withSession(session => session.withTransaction(async () => {
    const contact = await contacts.findOne(identity, { session });
    if (!contact) {
      const id = randomUUID();
      await contacts.insertOne({ id, ownerId, fingerprint, details: input.details, sourceSlug: input.sourceSlug, meetings: [meeting], createdAt: now, updatedAt: now }, { session });
      return { contactId: id, meetingId };
    }
    if (contact.meetings.some(saved => saved.id === meetingId)) return { contactId: contact.id, meetingId };
    const details = { ...contact.details };
    for (const field of Object.keys(input.details) as (keyof SaveContactInput["details"])[]) {
      const value = input.details[field];
      if (field === "name" && value === "Shared contact") continue;
      if ((typeof value === "string" ? value : value?.length) && !contact.editedFields?.includes(field)) Object.assign(details, { [field]: value });
    }
    await contacts.updateOne({ _id: contact._id }, {
      $set: { details, updatedAt: now },
      $addToSet: { identities: fingerprint, ...(input.sourceSlug ? { sourceSlugs: input.sourceSlug } : {}) },
      $push: { meetings: meeting },
    }, { session });
    return { contactId: contact.id, meetingId };
  })).catch(async error => {
    // Simultaneous first scans can race on the unique contact index.
    if ((error as { code?: number }).code !== 11000) throw error;
    return saveToNetwork(ownerId, { ...input, scanId: meetingId });
  });
}
