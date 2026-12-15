import { WarmmapBrand } from "@/components/brand";
import { notFound } from "next/navigation";
import { publicProfile } from "@/models/profile";
import { ContactCard } from "@/components/contact-card";
import Link from "next/link";
import { auth, isConfigured } from "@/auth";
import { NetworkProvider } from "@/components/network-provider";
import { PublicSave } from "@/components/public-save";
import { toVCard } from "@/lib/contact";
export const dynamic = "force-dynamic";
export const metadata = { title: "Connect on Warmmap", robots: { index: false, follow: false } };
export default async function PublicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const profile = await publicProfile(slug);
  if (!profile) notFound();
  const session = isConfigured ? await auth() : null;
  return <NetworkProvider signedIn={Boolean(session?.user)}><main className="public-page"><WarmmapBrand /><ContactCard profile={profile} publicView /><PublicSave payload={toVCard(profile)} slug={profile.slug} /><p className="public-foot">Create and share your own contact card. <Link href="/">Create your card ↗</Link></p></main></NetworkProvider>;
}
