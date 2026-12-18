import { accountId, apiFailure, ApiError, checkOrigin, readJson } from "@/lib/api";
import { networkEditSchema } from "@/lib/network-edit";
import { editNetwork } from "@/models/network-edit";

export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const ownerId = await accountId();
    const parsed = networkEditSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError(parsed.error.issues[0].message);
    await editNetwork(ownerId, parsed.data);
    return Response.json({ saved: true });
  } catch (error) {
    return apiFailure(error);
  }
}
