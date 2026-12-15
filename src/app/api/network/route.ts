import { accountId, apiFailure } from "@/lib/api";
import { loadNetwork } from "@/models/network";
export async function GET() { try { return Response.json(await loadNetwork(await accountId()), { headers: { "Cache-Control": "private, no-store" } }); } catch (error) { return apiFailure(error); } }
