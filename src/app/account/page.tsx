import { redirect } from "next/navigation";
import { googleAuth, isConfigured } from "@/auth";
import { AccountSettings } from "@/components/account-settings";
import { WarmmapBrand } from "@/components/brand";

export const dynamic = "force-dynamic";
export const metadata = { title: "Account settings · WarmMap Cards", robots: { index: false, follow: false } };

export default async function AccountPage() {
  const session = isConfigured ? await googleAuth() : null;
  if (!session?.user?.id) redirect("/signin?returnTo=%2Faccount");
  return (
    <main className="mx-auto grid max-w-2xl gap-5 px-4 py-8">
      <WarmmapBrand />
      <h1 className="text-3xl font-semibold">Account settings</h1>
      <AccountSettings email={session.user.email || ""} />
    </main>
  );
}
