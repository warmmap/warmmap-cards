import { auth, isConfigured } from "@/auth";
import { NetworkProvider } from "@/components/network-provider";
import { CollectedCard } from "@/components/collected-card";
export const dynamic = "force-dynamic";
export const metadata = { title: "Save a connection · WarmMap Cards", robots: { index: false, follow: false } };
export default async function CollectPage() {
  const session = isConfigured ? await auth() : null;
  return <NetworkProvider signedIn={Boolean(session?.user)}><CollectedCard /></NetworkProvider>;
}
