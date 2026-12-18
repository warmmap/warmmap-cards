import { z } from "zod";
import { contactDetailsSchema, eventInputSchema, meetingInputSchema, type ContactDetails } from "./network";

export const networkEditSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("edit-contact"), id: z.uuid(), details: contactDetailsSchema }),
  z.object({ action: z.literal("delete-contact"), id: z.uuid() }),
  z.object({ action: z.literal("merge-contact"), id: z.uuid(), sourceId: z.uuid() }),
  z.object({ action: z.literal("save-intro"), id: z.uuid(), draft: z.string().max(4000) }),
  z.object({ action: z.literal("add-meeting"), id: z.uuid(), meetingId: z.uuid(), meeting: meetingInputSchema }),
  z.object({ action: z.literal("delete-meeting"), id: z.uuid(), meetingId: z.uuid() }),
  z.object({ action: z.literal("edit-event"), id: z.uuid(), event: eventInputSchema }),
  z.object({ action: z.literal("archive-event"), id: z.uuid(), archived: z.boolean() }),
  z.object({ action: z.literal("delete-event"), id: z.uuid() }),
  z.object({ action: z.literal("leave-membership"), id: z.uuid() }),
  z.object({ action: z.literal("member-notes"), id: z.uuid(), notes: z.string().trim().max(2000) }),
]);

export type NetworkEdit = z.infer<typeof networkEditSchema>;

export function fillContactDetails(current: ContactDetails, incoming: ContactDetails) {
  const details = { ...current };
  for (const field of Object.keys(incoming) as (keyof ContactDetails)[]) {
    const value = incoming[field];
    if (!details[field] && typeof value === "string" && value) Object.assign(details, { [field]: value });
  }
  if (!details.customFields?.length && incoming.customFields?.length) details.customFields = incoming.customFields;
  return details;
}
