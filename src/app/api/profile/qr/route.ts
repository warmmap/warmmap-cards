import QRCode from "qrcode";
import { accountId, apiFailure, ApiError } from "@/lib/api";
import { database } from "@/lib/mongodb";
import { collections } from "@/config/collections";
import { qrPayload, standardQrPath } from "@/lib/qr";
import { ownedProfile } from "@/models/profile";

export async function GET(request: Request) {
  try {
    const ownerId = await accountId();
    const db = await database();
    const doc = await db.collection(collections.profiles).findOne({ _id: ownerId as never });
    if (!doc) throw new ApiError("Save your card before downloading its QR code.", 404);
    const profile = ownedProfile(doc);
    if (!standardQrPath(profile)) throw new ApiError("Enable an unlisted link or publish your card first.", 404);
    const payload = qrPayload(profile, new URL(process.env.AUTH_URL || request.url).origin);
    const png = await QRCode.toBuffer(payload, { width: 800, margin: 4, color: { dark: profile.qrColor || "#34382f", light: "#ffffff" }, errorCorrectionLevel: "M" });
    return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Content-Disposition": 'attachment; filename="warmmap-qr.png"', "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch (error) { return apiFailure(error); }
}
