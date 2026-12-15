import QRCode from "qrcode";
import { publicEvent } from "@/models/event-invites";
import { apiFailure, ApiError } from "@/lib/api";
import { invitePath } from "@/lib/event-invite";
export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params;
    if (!await publicEvent(token)) throw new ApiError("Event invitation not found.", 404);
    const url = new URL(invitePath(token), process.env.AUTH_URL || request.url).href;
    const png = await QRCode.toBuffer(url, { width: 800, margin: 2, color: { dark: "#292524", light: "#ffffff" }, errorCorrectionLevel: "M" });
    const disposition = new URL(request.url).searchParams.has("download") ? "attachment" : "inline";
    return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Content-Disposition": `${disposition}; filename="warmmap-event-qr.png"`, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  } catch (error) { return apiFailure(error); }
}
