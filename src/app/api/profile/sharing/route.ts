import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { UpdateFilter } from "mongodb";
import { accountId, apiFailure, ApiError, checkOrigin, readJson } from "@/lib/api";
import { publicAliasSchema } from "@/lib/contact";
import { database } from "@/lib/mongodb";
import { collections } from "@/config/collections";
import { ownedProfile } from "@/models/profile";

const sharingInput = z.discriminatedUnion("action", [
  z.object({ action: z.literal("address"), address: publicAliasSchema }),
  z.object({ action: z.enum(["rotate", "revoke"]) }),
]);
type ShareSettings = { _id: string; publicAlias?: string; unlistedId?: string };

export async function PATCH(request: Request) {
  try {
    checkOrigin(request);
    const id = await accountId();
    const parsed = sharingInput.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError("Use 3–48 letters, numbers, or single hyphens for a custom address.");
    const profiles = (await database()).collection<ShareSettings>(collections.profiles);
    await profiles.createIndex({ publicAlias: 1 }, { unique: true, partialFilterExpression: { publicAlias: { $type: "string" } } });
    const input = parsed.data;
    const change: UpdateFilter<ShareSettings> = input.action === "address"
      ? input.address ? { $set: { publicAlias: input.address } } : { $unset: { publicAlias: "" as const } }
      : input.action === "rotate" ? { $set: { unlistedId: randomUUID() } } : { $unset: { unlistedId: "" as const } };
    const profile = await profiles.findOneAndUpdate({ _id: id }, change, { returnDocument: "after" });
    if (!profile) throw new ApiError("Save your card first.", 404);
    return Response.json({ profile: ownedProfile(profile) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return apiFailure(new ApiError("That address is already in use.", 409));
    return apiFailure(error);
  }
}
