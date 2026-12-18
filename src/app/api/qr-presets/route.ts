import { accountId, apiFailure, ApiError, checkOrigin, readJson } from "@/lib/api";
import { qrPresetInput } from "@/lib/qr-preset";
import { createQrPreset, listQrPresets } from "@/models/qr-preset";

export async function GET() {
  try {
    const ownerId = await accountId();
    return Response.json({ presets: await listQrPresets(ownerId) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return apiFailure(error);
  }
}

export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const ownerId = await accountId();
    const parsed = qrPresetInput.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError(parsed.error.issues[0].message);
    const preset = await createQrPreset(ownerId, parsed.data);
    return Response.json({ preset }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return apiFailure(error);
  }
}
