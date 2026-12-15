import { notFound } from "next/navigation";
import { auth, isConfigured } from "@/auth";
import { publicEvent } from "@/models/event-invites";
import { WarmmapBrand } from "@/components/brand";
import { EventJoin } from "@/components/event-join";
export const dynamic = "force-dynamic";
export const metadata = { title: "Join an event | WarmMap Cards", robots: { index: false, follow: false } };
export default async function JoinEventPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const event = await publicEvent(token); if (!event) notFound();
  const session = isConfigured ? await auth() : null;
  return <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center px-5 py-12"><WarmmapBrand /><div className="mt-8 w-full"><EventJoin token={token} signedIn={Boolean(session?.user)} initialEvent={event} /></div></main>;
}
