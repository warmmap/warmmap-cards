import { accountId, apiFailure, ApiError, checkOrigin, readJson } from "@/lib/api";
import { saveContactSchema } from "@/lib/network";
import { saveToNetwork } from "@/models/network";
export async function POST(request: Request) {
  try {
    checkOrigin(request); const ownerId = await accountId();
    const parsed = saveContactSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError(parsed.error.issues[0].message);
    const receipt = await saveToNetwork(ownerId, parsed.data);
    if (!receipt) throw new ApiError("Choose an event you created or joined.");
    return Response.json({ saved: true, ...receipt }, { status: 201 });
  } catch (error) { return apiFailure(error); }
}
