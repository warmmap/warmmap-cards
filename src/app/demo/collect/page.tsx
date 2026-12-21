import { NetworkProvider } from "@/components/network-provider";
import { CollectedCard } from "@/components/collected-card";

export const metadata = { title: "Contact card preview | WarmMap Cards demo", robots: { index: false, follow: false } };

export default function DemoCollectPage() {
  return <NetworkProvider signedIn={false} sampleWorkspace><CollectedCard demoOnly /></NetworkProvider>;
}
