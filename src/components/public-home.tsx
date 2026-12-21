import Link from "next/link";
import { CalendarDays, ContactRound, QrCode } from "lucide-react";
import { demoProfile } from "@/lib/contact";
import { homeDescription, siteName, siteSettings } from "@/lib/seo";
import WarmMapApps from "./WarmMapApps";
import { WarmmapBrand } from "./brand";
import { ContactCard } from "./contact-card";
import { ThemeToggle } from "./theme-toggle";

const features = [
  { icon: QrCode, title: "Share a card with a QR code", description: "Create a reusable card link or download a QR. Save presets with different details for different audiences or events." },
  { icon: ContactRound, title: "Save people you meet", description: "Scan a card to save the contact and its meeting history. Add a private note so you remember what to follow up on." },
  { icon: CalendarDays, title: "Organize contacts by event", description: "Create an event, share its invitation, and keep the people you meet there together in your own workspace." },
];

export function PublicHome() {
  const { origin } = siteSettings();
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteName,
    url: origin.href,
    description: homeDescription,
  };

  return (
    <main className="min-h-screen bg-stone-50 text-stone-950">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <WarmmapBrand />
          <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-2 sm:gap-3">
            <a className="text-button hidden sm:inline-flex" href="#features">Features</a>
            <Link className="inline-flex min-h-10 items-center rounded-lg border border-violet-200 bg-violet-50 px-3 text-sm font-semibold text-violet-800 hover:bg-violet-100 focus-visible:outline-2 focus-visible:outline-violet-700" href="/demo">Demo</Link>
            <Link className="text-button" href="/blog">Blog</Link>
            <ThemeToggle />
            <WarmMapApps />
            <Link className="outline button" href="/signin">Sign in</Link>
          </nav>
        </div>
      </header>
      <section className="mx-auto grid max-w-6xl items-center gap-9 px-5 py-12 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:py-20">
        <div className="max-w-2xl">
          <h1 className="text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl">A free digital business card you can share with a QR code</h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-stone-600 sm:text-lg">Choose what to share, save the people you meet, and keep event contacts and private notes together.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link className="primary button" href="/signin">Create your card</Link>
            <Link className="outline button" href="/demo">Try the demo</Link>
          </div>
        </div>
        <div className="grid min-w-0 justify-items-center gap-3 rounded-3xl border border-violet-100 bg-violet-50 px-4 py-7 [&>article]:max-w-full">
          <p className="text-sm font-medium text-stone-600">Example card</p>
          <ContactCard profile={demoProfile} />
        </div>
      </section>
      <section id="features" className="border-y border-stone-200 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">From first scan to follow-up</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {features.map(({ icon: Icon, title, description }) => (
              <article key={title} className="rounded-2xl border border-stone-200 p-5">
                <Icon className="text-violet-700" size={23} aria-hidden="true" />
                <h3 className="mt-4 text-base font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-stone-600">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
