import { z } from "zod";
import { accountId, apiFailure, ApiError, checkOrigin, readJson } from "@/lib/api";
import { qrPresetInput } from "@/lib/qr-preset";
import { removeQrPreset, updateQrPreset } from "@/models/qr-preset";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    checkOrigin(request);
    const ownerId = await accountId();
    const { id } = await params;
    const parsed = z.union([qrPresetInput, z.object({ restore: z.literal(true) })]).safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError(parsed.error.issues[0].message);
    if (!z.uuid().safeParse(id).success) throw new ApiError("QR preset not found.", 404);
    const preset = await updateQrPreset(ownerId, id, parsed.data);
    if (!preset) throw new ApiError("QR preset not found.", 404);
    return Response.json({ preset }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return apiFailure(error);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    checkOrigin(request);
    const ownerId = await accountId();
    const { id } = await params;
    if (!z.uuid().safeParse(id).success || !await removeQrPreset(ownerId, id)) {
      throw new ApiError("QR preset not found.", 404);
    }
    return Response.json({ removed: true });
  } catch (error) {
    return apiFailure(error);
  }
}
