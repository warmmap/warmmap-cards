import { ApiError } from "@/lib/api";
import { database } from "@/lib/mongodb";
import { collections } from "@/config/collections";
import { meetingContext } from "@/lib/network";
import { fillContactDetails, type NetworkEdit } from "@/lib/network-edit";
import { canAccessEvent, fingerprintFor, networkCollections, type EventMembership } from "./network";

export async function editNetwork(ownerId: string, input: NetworkEdit) {
  const db = await database();
  const { contacts, events } = await networkCollections();
  const owned = { id: input.id, ownerId };
  const updatedAt = new Date().toISOString();
  const memberships = db.collection<EventMembership>(collections.memberships);
  const preferences = db.collection<{ _id: string; activeEventId: string }>(collections.preferences);
  let matched: number;

  switch (input.action) {
    case "edit-contact": {
      const current = await contacts.findOne(owned);
      if (!current) break;
      const fingerprint = fingerprintFor(input.details, current.sourceSlug);
      const conflict = await contacts.findOne({
        ownerId,
        id: { $ne: input.id },
        $or: [{ fingerprint }, { identities: fingerprint }],
      });
      if (conflict) throw new ApiError("Another contact has these details. Merge the contacts to keep both histories.", 409);
      const editedFields = Object.keys(input.details).filter(key =>
        JSON.stringify(input.details[key as keyof typeof input.details]) !== JSON.stringify(current.details[key as keyof typeof current.details]),
      );
      try {
        matched = (await contacts.updateOne({ ...owned, updatedAt: current.updatedAt }, {
          $set: { details: input.details, updatedAt },
          $addToSet: { identities: fingerprint, editedFields: { $each: editedFields } },
        })).matchedCount;
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error;
        throw new ApiError("Another contact has these details.", 409);
      }
      if (!matched) throw new ApiError("The contact changed while you were editing. Reopen it and try again.", 409);
      return;
    }
    case "delete-contact":
      matched = (await contacts.deleteOne(owned)).deletedCount;
      break;
    case "merge-contact": {
      if (input.id === input.sourceId) throw new ApiError("Choose another contact to merge.");
      await db.client.withSession(session => session.withTransaction(async () => {
        const target = await contacts.findOne(owned, { session });
        const source = await contacts.findOne({ ownerId, id: input.sourceId }, { session });
        if (!target || !source) throw new ApiError("A contact no longer exists.", 404);
        const meetings = new Map([...source.meetings, ...target.meetings].map(meeting => [meeting.id, meeting]));
        await contacts.updateOne({ _id: target._id }, {
          $set: {
            details: fillContactDetails(target.details, source.details),
            meetings: [...meetings.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
            introDraft: target.introDraft ?? source.introDraft ?? "",
            updatedAt,
          },
          $addToSet: {
            identities: { $each: [source.fingerprint, ...(source.identities || [])] },
            sourceSlugs: { $each: [source.sourceSlug, ...(source.sourceSlugs || [])].filter(Boolean) },
            editedFields: { $each: source.editedFields || [] },
          },
        }, { session });
        await contacts.deleteOne({ _id: source._id }, { session });
      }));
      return;
    }
    case "save-intro":
      matched = (await contacts.updateOne(owned, { $set: { introDraft: input.draft, updatedAt } })).matchedCount;
      break;
    case "add-meeting": {
      const eventId = input.meeting.eventId;
      if (eventId && !await canAccessEvent(ownerId, eventId)) throw new ApiError("Event not found.", 404);
      const event = eventId ? await events.findOne({ id: eventId }) : null;
      const meeting = { ...input.meeting, ...meetingContext(event), id: input.meetingId, createdAt: updatedAt };
      matched = (await contacts.updateOne({ ...owned, "meetings.id": { $ne: input.meetingId } }, {
        $push: { meetings: meeting }, $set: { updatedAt },
      })).matchedCount;
      if (!matched) matched = await contacts.countDocuments({ ...owned, "meetings.id": input.meetingId }, { limit: 1 });
      break;
    }
    case "delete-meeting":
      matched = (await contacts.updateOne({ ...owned, "meetings.id": input.meetingId }, {
        $pull: { meetings: { id: input.meetingId } }, $set: { updatedAt },
      })).matchedCount;
      break;
    case "edit-event":
      matched = (await events.updateOne(owned, { $set: input.event })).matchedCount;
      break;
    case "archive-event":
      matched = (await events.updateOne(owned, { $set: { archived: input.archived } })).matchedCount;
      if (matched && input.archived) await preferences.updateMany({ activeEventId: input.id }, { $set: { activeEventId: "" } });
      break;
    case "delete-event":
      await db.client.withSession(session => session.withTransaction(async () => {
        const event = await events.findOne(owned, { session });
        if (!event) throw new ApiError("Event not found.", 404);
        await contacts.updateMany({ "meetings.eventId": event.id }, {
          $set: { "meetings.$[meeting].event": meetingContext(event).event, "meetings.$[meeting].eventLabel": event.name },
        }, { arrayFilters: [{ "meeting.eventId": event.id }], session });
        await events.deleteOne(owned, { session });
        await memberships.deleteMany({ eventId: input.id }, { session });
        await preferences.updateMany({ activeEventId: input.id }, { $set: { activeEventId: "" } }, { session });
      }));
      return;
    case "leave-membership":
      matched = (await memberships.deleteOne({ userId: ownerId, eventId: input.id })).deletedCount;
      if (matched) await preferences.updateOne({ _id: ownerId, activeEventId: input.id }, { $set: { activeEventId: "" } });
      break;
    case "member-notes":
      matched = (await memberships.updateOne({ userId: ownerId, eventId: input.id }, { $set: { notes: input.notes } })).matchedCount;
      break;
  }
  if (!matched!) throw new ApiError("This item no longer exists in your workspace.", 404);
}
