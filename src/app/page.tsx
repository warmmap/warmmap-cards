import { cache } from "react";
import type { Metadata } from "next";
import { auth, isConfigured } from "@/auth";
import { Dashboard } from "@/components/dashboard";
import { NetworkProvider } from "@/components/network-provider";
import { PublicHome } from "@/components/public-home";
import { homeDescription, homeTitle, noIndex, publicPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
const getSession = cache(async () => isConfigured ? auth() : null);

export async function generateMetadata(): Promise<Metadata> {
  const session = await getSession();
  return session?.user
    ? { title: "Your workspace | WarmMap Cards", robots: noIndex }
    : publicPageMetadata(homeTitle, homeDescription, "/");
}

export default async function Home() {
  const session = await getSession();
  if (!session?.user) return <PublicHome />;
  return <NetworkProvider signedIn><Dashboard configured={isConfigured} user={{ name: session.user.name || "", email: session.user.email || "" }} /></NetworkProvider>;
}
