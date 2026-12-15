import { z } from "zod";
import { accountId, apiFailure, ApiError, checkOrigin, readJson } from "@/lib/api";
import { setActiveEvent } from "@/models/network";
export async function PUT(request: Request) {
  try {
    checkOrigin(request); const ownerId = await accountId();
    const parsed = z.object({ eventId: z.union([z.uuid(), z.literal("")]) }).safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError("Choose a valid event.");
    if (!await setActiveEvent(ownerId, parsed.data.eventId)) throw new ApiError("Choose an event you created or joined.", 404);
    return Response.json({ activeEventId: parsed.data.eventId });
  } catch (error) { return apiFailure(error); }
}
