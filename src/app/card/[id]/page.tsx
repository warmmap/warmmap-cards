import { notFound } from "next/navigation";
import { z } from "zod";
import { auth, isConfigured } from "@/auth";
import { WarmmapBrand } from "@/components/brand";
import { ContactCard } from "@/components/contact-card";
import { NetworkProvider } from "@/components/network-provider";
import { PublicSave } from "@/components/public-save";
import { contactDetailsSchema } from "@/lib/network";
import { presetPath } from "@/lib/qr-preset";
import { publicQrPreset } from "@/models/qr-preset";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Shared contact card · WarmMap Cards",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function SharedCardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const profile = await publicQrPreset(id);
  if (!profile) notFound();
  const session = isConfigured ? await auth() : null;
  return (
    <NetworkProvider signedIn={Boolean(session?.user)}>
      <main className="public-page">
        <WarmmapBrand />
        <ContactCard profile={{ ...profile, slug: id }} publicView />
        <PublicSave payload={presetPath(id)} slug={id} details={contactDetailsSchema.parse(profile)} />
      </main>
    </NetworkProvider>
  );
}
