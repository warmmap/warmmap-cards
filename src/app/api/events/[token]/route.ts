import { publicEvent } from "@/models/event-invites";
import { apiFailure, ApiError } from "@/lib/api";
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const event = await publicEvent((await params).token);
    if (!event) throw new ApiError("This event invitation is no longer available.", 404);
    return Response.json({ event }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return apiFailure(error); }
}
