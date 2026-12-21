import { Dashboard } from "@/components/dashboard";
import { NetworkProvider } from "@/components/network-provider";
import { isConfigured } from "@/auth";

export const metadata = { title: "Try the demo | WarmMap Cards", robots: { index: false, follow: false } };

export default function DemoPage() {
  return <NetworkProvider signedIn={false} sampleWorkspace><Dashboard configured={isConfigured} user={null} /></NetworkProvider>;
}
