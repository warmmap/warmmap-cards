import { auth, isConfigured } from "@/auth";
import { Dashboard } from "@/components/dashboard";
import { NetworkProvider } from "@/components/network-provider";
export const dynamic = "force-dynamic";
export default async function Home() {
  const session = isConfigured ? await auth() : null;
  return <NetworkProvider signedIn={Boolean(session?.user)}><Dashboard configured={isConfigured} user={session?.user ? { name: session.user.name || "", email: session.user.email || "" } : null} /></NetworkProvider>;
}
