import { z } from "zod";
import { auth } from "@/auth";
import { accountId, apiFailure, ApiError, checkOrigin, readJson } from "@/lib/api";
import { inviteTokenPattern } from "@/lib/event-invite";
import { joinSharedEvent } from "@/models/event-invites";
export async function POST(request: Request) {
  try {
    checkOrigin(request); const userId = await accountId();
    const input = z.object({ token: z.string().regex(inviteTokenPattern) }).safeParse(await readJson(request));
    if (!input.success) throw new ApiError("Invalid event invitation.", 400);
    const eventId = await joinSharedEvent(userId, input.data.token, (await auth())?.verifiedEmail);
    if (!eventId) throw new ApiError("This event invitation is no longer available.", 404);
    return Response.json({ eventId, activeEventId: eventId });
  } catch (error) { return apiFailure(error); }
}
