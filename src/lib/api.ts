import { auth } from "@/auth";
export class ApiError extends Error { constructor(message: string, public status = 400) { super(message); } }
export async function accountId() { const session = await auth(); if (!session?.user?.id) throw new ApiError("Sign in to save contacts to your account.", 401); return session.user.id; }
export function checkOrigin(request: Request) {
  const trustedOrigin = new URL(process.env.AUTH_URL || request.url).origin;
  if (request.headers.get("origin") !== trustedOrigin) throw new ApiError("Invalid request origin", 403);
}
export async function readJson(request: Request) { const raw = await request.text(); if (raw.length > 24000) throw new ApiError("Request is too large", 413); try { return JSON.parse(raw); } catch { throw new ApiError("Invalid request data"); } }
export function apiFailure(error: unknown) { return Response.json({ error: error instanceof ApiError ? error.message : "We couldn’t reach your saved contacts. Check the database connection and try again." }, { status: error instanceof ApiError ? error.status : 503 }); }
