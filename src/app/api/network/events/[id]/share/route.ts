import { accountId, apiFailure, ApiError, checkOrigin, readJson } from "@/lib/api";
import { invitePath, inviteSettingsSchema } from "@/lib/event-invite";
import { editEventInvitation, shareEvent } from "@/models/event-invites";

function invitationResponse(request: Request, invitation: NonNullable<Awaited<ReturnType<typeof shareEvent>>>) {
  const joinUrl = invitation.token ? new URL(invitePath(invitation.token), process.env.AUTH_URL || request.url).href : "";
  return Response.json({ ...invitation, joinUrl }, { headers: { "Cache-Control": "private, no-store" } });
}
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    checkOrigin(request); const userId = await accountId(); const { id } = await params;
    const invitation = await shareEvent(userId, id);
    if (!invitation) throw new ApiError("Only the event organizer can create its join link.", 403);
    return invitationResponse(request, invitation);
  } catch (error) { return apiFailure(error); }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    checkOrigin(request);
    const userId = await accountId();
    const { id } = await params;
    const parsed = inviteSettingsSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError("Enter a valid expiration date and up to 100 email addresses.");
    const invitation = await editEventInvitation(userId, id, parsed.data);
    if (!invitation) throw new ApiError("Only the event organizer can edit its invitation.", 403);
    return invitationResponse(request, invitation);
  } catch (error) { return apiFailure(error); }
}
