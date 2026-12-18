import { WarmmapBrand } from "@/components/brand";
import { auth, configurationStatus, isConfigured } from "@/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { GoogleLogin } from "@/components/google-login";
import { safeSignInReturn } from "@/lib/event-invite";
export const dynamic = "force-dynamic";
export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string; returnTo?: string }> }) {
  const { error, returnTo } = await searchParams;
  const destination = safeSignInReturn(returnTo);
  const incoming = await headers();
  // Keep OAuth state cookies and callback on the same origin, including localhost aliases.
  const canonical = process.env.AUTH_URL;
  if (canonical && new URL(canonical).host !== incoming.get("host")) redirect(new URL(`/signin?returnTo=${encodeURIComponent(destination)}`, canonical).href);
  if (isConfigured && (await auth())?.user) redirect(destination);
  const status = configurationStatus();
  const messages: Record<string, string> = { OAuthCallbackError: "Google couldn’t finish sign-in. Check the callback URL and try again.", OAuthSignin: "Couldn’t connect to Google. Please try again.", AccessDenied: "Google sign-in was cancelled or access wasn’t granted.", Configuration: "Google sign-in needs configuration. Check the setup below.", OAuthAccountNotLinked: "Use the Google account you originally signed in with." };
  return <main className="signin-page"><WarmmapBrand /><section className="panel signin-panel"><span className="eyebrow">WARMMAP CARDS</span><h1>Sign in to your workspace</h1><p>Sign in to save people, remember where you met, and keep notes for your next conversation.</p>{error && <div role="alert" className="error-banner">{messages[error] || "Sign-in didn’t finish. Please try again and check your Google app configuration."}</div>}<GoogleLogin enabled={isConfigured} returnTo={destination} /><Link className="text-button" href="/demo">Explore the demo →</Link>{(!isConfigured || !status.database) && <div className="oauth-setup"><h2>Finish connecting your workspace</h2><p>Add the missing values in <code>.env.local</code>. This page reports presence only; credentials stay on the server.</p><ul>{[["Session secret", status.secret], ["Google client ID", status.googleId], ["Google client secret", status.googleSecret], ["MongoDB connection", status.database]].map(([label, ready]) => <li key={String(label)}><span>{label}</span><strong className={ready ? "setup-ready" : "setup-missing"}>{ready ? "Ready" : "Missing"}</strong></li>)}</ul><p>In Google Cloud, register this exact authorized redirect URI:</p><code className="callback-url">{canonical ? new URL("/api/auth/callback/google", canonical).href : `${process.env.NODE_ENV === "production" ? "https" : "http"}://${incoming.get("host")}/api/auth/callback/google`}</code><p>For an OAuth app in testing, add your Google account as a test user. Restart the server after editing environment values. MongoDB is needed for saving profiles and contacts.</p></div>}</section></main>;
}
