import { z } from "zod";
import { accountId, apiFailure, ApiError, checkOrigin } from "@/lib/api";
import { removeQrPreset } from "@/models/qr-preset";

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
