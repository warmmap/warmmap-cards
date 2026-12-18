import { accountId, apiFailure, ApiError, checkOrigin, readJson } from "@/lib/api";
import { meetingInputSchema, meetingContext } from "@/lib/network";
import { canAccessEvent, networkCollections } from "@/models/network";
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string; meetingId: string }> }) {
  try {
    checkOrigin(request); const ownerId = await accountId(); const { id, meetingId } = await params;
    const parsed = meetingInputSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError(parsed.error.issues[0].message);
    const { contacts, events } = await networkCollections();
    const access = !parsed.data.eventId || await canAccessEvent(ownerId, parsed.data.eventId);
    if (!access) {
      const result = await contacts.updateOne({ id, ownerId, meetings: { $elemMatch: { id: meetingId, eventId: parsed.data.eventId } } }, {
        $set: { "meetings.$.metOn": parsed.data.metOn, "meetings.$.notes": parsed.data.notes, updatedAt: new Date().toISOString() },
      });
      if (!result.matchedCount) throw new ApiError("Event not found", 404);
      return Response.json({ saved: true });
    }
    const context = meetingContext(parsed.data.eventId ? await events.findOne({ id: parsed.data.eventId }) : null);
    const result = await contacts.updateOne({ id, ownerId, "meetings.id": meetingId }, { $set: { "meetings.$.event": context.event, "meetings.$.eventLabel": context.eventLabel, "meetings.$.eventId": parsed.data.eventId, "meetings.$.metOn": parsed.data.metOn, "meetings.$.notes": parsed.data.notes, updatedAt: new Date().toISOString() } });
    if (!result.matchedCount) throw new ApiError("Meeting not found", 404);
    return Response.json({ saved: true });
  } catch (error) { return apiFailure(error); }
}
