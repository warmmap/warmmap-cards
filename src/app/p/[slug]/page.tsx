import { WarmmapBrand } from "@/components/brand";
import { notFound } from "next/navigation";
import { cache } from "react";
import type { Metadata } from "next";
import { publicProfile, publishedProfilePath } from "@/models/profile";
import { ContactCard } from "@/components/contact-card";
import Link from "next/link";
import { auth, isConfigured } from "@/auth";
import { NetworkProvider } from "@/components/network-provider";
import { PublicSave } from "@/components/public-save";
import { contactDetailsSchema } from "@/lib/network";
import { noIndex, publicPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
const getProfile = cache(publicProfile);
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getProfile(slug);
  if (!profile?.published || !profile.searchVisible) {
    return { title: "Shared contact card | WarmMap Cards", robots: noIndex, referrer: "no-referrer" };
  }
  const title = `${profile.name} | WarmMap Cards`;
  const role = [profile.title, profile.company].filter(Boolean).join(" at ");
  const summary = profile.bio.replace(/\s+/g, " ").trim();
  const description = (summary || [`${profile.name}${role ? ` · ${role}` : ""}.`, "View their digital business card on WarmMap Cards."].join(" ")).slice(0, 160);
  return { ...publicPageMetadata(title, description, publishedProfilePath(profile)), referrer: "no-referrer" };
}

export default async function PublicPage({ params }: Props) {
  const { slug } = await params;
  const profile = await getProfile(slug);
  if (!profile) notFound();
  const session = isConfigured ? await auth() : null;
  return <NetworkProvider signedIn={Boolean(session?.user)}><main className="public-page"><WarmmapBrand /><ContactCard profile={profile} publicView /><PublicSave payload={`/p/${slug}`} slug={profile.slug} details={contactDetailsSchema.parse(profile)} /><p className="public-foot">Create and share your own contact card. <Link href="/">Create your card ↗</Link></p></main></NetworkProvider>;
}
