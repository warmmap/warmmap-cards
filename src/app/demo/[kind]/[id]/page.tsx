import { notFound } from "next/navigation";
import { z } from "zod";
import { DemoSharePreview } from "@/components/demo-share-preview";
import { NetworkProvider } from "@/components/network-provider";

export const metadata = { title: "Sharing preview | WarmMap Cards demo", robots: { index: false, follow: false } };

export default async function DemoSharePage({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  if ((kind !== "card" && kind !== "event") || !z.uuid().safeParse(id).success) notFound();
  return <NetworkProvider signedIn={false} sampleWorkspace><DemoSharePreview kind={kind} id={id} /></NetworkProvider>;
}
