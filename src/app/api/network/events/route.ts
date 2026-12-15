import { randomUUID } from "node:crypto";
import { accountId, apiFailure, ApiError, checkOrigin, readJson } from "@/lib/api";
import { eventInputSchema } from "@/lib/network";
import { networkCollections } from "@/models/network";
export async function POST(request: Request) {
  try {
    checkOrigin(request); const ownerId = await accountId();
    const parsed = eventInputSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError(parsed.error.issues[0].message);
    const event = { ...parsed.data, id: randomUUID(), createdAt: new Date().toISOString() };
    const { events } = await networkCollections(); await events.insertOne({ ...event, ownerId });
    return Response.json({ event }, { status: 201 });
  } catch (error) { return apiFailure(error); }
}
