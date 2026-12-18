import { Dashboard } from "@/components/dashboard";
import { NetworkProvider } from "@/components/network-provider";
import { isConfigured } from "@/auth";

export const metadata = { title: "Try the demo | WarmMap Cards" };

export default function DemoPage() {
  return <NetworkProvider signedIn={false}><Dashboard configured={isConfigured} user={null} /></NetworkProvider>;
}
