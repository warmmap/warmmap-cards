import { unwrapContactQr } from "@/lib/qr";
import { z } from "zod";
import { ApiError, apiFailure, checkOrigin, readJson } from "@/lib/api";
import { contactFromPayload, contactDetailsSchema } from "@/lib/network";
import { parseQrPayload } from "@/lib/scan";
import { publicProfile } from "@/models/profile";
import { publicQrPreset } from "@/models/qr-preset";
import { eventInviteToken } from "@/lib/event-invite";
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const parsed = z.object({ payload: z.string().max(16000) }).safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError("Invalid QR content");
    let scan; let payload; try { payload = unwrapContactQr(parsed.data.payload, new URL(process.env.AUTH_URL || request.url).origin); scan = parseQrPayload(payload); } catch (error) { throw new ApiError((error as Error).message); }
    if (scan.type === "url") {
      const url = new URL(scan.url);
      const current = new URL(process.env.AUTH_URL || request.url);
      if (eventInviteToken(scan.url, current.origin)) throw new ApiError("This is an event invitation. Open the join link to join the event.");
      const localAlias = ["localhost", "127.0.0.1"].includes(current.hostname) && ["localhost", "127.0.0.1"].includes(url.hostname) && current.port === url.port;
      const preset = url.pathname.match(/^\/card\/([a-f0-9-]{36})\/?$/);
      if ((url.origin === current.origin || localAlias) && preset && z.uuid().safeParse(preset[1]).success) {
        const profile = await publicQrPreset(preset[1]);
        if (!profile) throw new ApiError("This shared card is no longer available.", 404);
        return Response.json({ details: contactDetailsSchema.parse(profile), sourceSlug: preset[1] }, {
          headers: { "Cache-Control": "no-store" },
        });
      }
      const match = url.pathname.match(/^\/p\/([a-z0-9-]{3,48})\/?$/);
      if ((url.origin === current.origin || localAlias) && match) {
        const profile = await publicProfile(match[1]); if (!profile) throw new ApiError("This card is no longer published.", 404);
        return Response.json({ details: contactDetailsSchema.parse(profile), sourceSlug: profile.slug });
      }
      // Never request arbitrary scanned URLs from the server.
    }
    return Response.json({ details: contactFromPayload(payload!), sourceSlug: "" });
  } catch (error) { return apiFailure(error); }
}
