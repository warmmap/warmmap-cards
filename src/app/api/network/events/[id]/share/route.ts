import { accountId, apiFailure, ApiError, checkOrigin } from "@/lib/api";
import { invitePath } from "@/lib/event-invite";
import { shareEvent } from "@/models/event-invites";
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    checkOrigin(request); const userId = await accountId(); const { id } = await params;
    const token = await shareEvent(userId, id);
    if (!token) throw new ApiError("Only the event organizer can create its join link.", 403);
    return Response.json({ token, joinUrl: new URL(invitePath(token), process.env.AUTH_URL || request.url).href });
  } catch (error) { return apiFailure(error); }
}
