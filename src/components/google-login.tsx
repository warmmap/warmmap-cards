"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { safeSignInReturn } from "@/lib/event-invite";
export function GoogleLogin({ enabled, returnTo = "/" }: { enabled: boolean; returnTo?: string }) {
  const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  return <><button className="primary full-width" disabled={!enabled || busy} onClick={async () => { setBusy(true); setError(""); try { await signIn("google", { redirectTo: safeSignInReturn(returnTo) }); } catch { setError("Couldn’t start Google sign-in. Please try again."); setBusy(false); } }}><span className="google-g">G</span>{busy ? "Connecting to Google…" : "Continue with Google"}</button>{error && <p className="inline-error" role="alert">{error}</p>}</>;
}
