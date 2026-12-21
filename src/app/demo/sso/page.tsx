import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { WarmmapBrand } from "@/components/brand";
import { SsoDemo } from "@/components/sso-demo";

export const metadata: Metadata = {
  title: "WarmMap single sign-on demo",
  robots: { index: false, follow: false },
};

export default function SsoDemoPage() {
  return (
    <main className="min-h-screen bg-background text-stone-950">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <WarmmapBrand />
          <Link href="/demo" className="outline button gap-2"><ArrowLeft size={16} /> Back to Cards demo</Link>
        </div>
      </header>
      <SsoDemo />
    </main>
  );
}
