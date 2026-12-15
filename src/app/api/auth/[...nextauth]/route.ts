import { Auth } from "@auth/core";
import { authConfig } from "@/auth";

// NextURL normalizes 127.0.0.1 to localhost. Keep a standard Web Request here so
// Auth.js uses exactly the registered origin for both authorization and callback.
async function handle(request: Request) {
  const incoming = new URL(request.url);
  const canonical = new URL(incoming.pathname + incoming.search, process.env.AUTH_URL || incoming.origin);
  return Auth(new Request(canonical, { method: request.method, headers: request.headers, ...(request.method === "POST" ? { body: await request.arrayBuffer() } : {}) }), authConfig);
}
export const GET = handle;
export const POST = handle;
