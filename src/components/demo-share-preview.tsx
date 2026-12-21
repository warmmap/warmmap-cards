"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { contactDetailsSchema } from "@/lib/network";
import { readDemoPresets } from "@/lib/demo-cards";
import type { QrPreset } from "@/lib/qr-preset";
import { WarmmapBrand } from "./brand";
import { ContactCard } from "./contact-card";
import { PublicSave } from "./public-save";
import { useNetwork } from "./network-provider";

export function DemoSharePreview({ kind, id }: { kind: "card" | "event"; id: string }) {
  const network = useNetwork();
  const [preset, setPreset] = useState<QrPreset | null>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (kind !== "card") return;
    function load() {
      try { setPreset(readDemoPresets().find(item => item.id === id && !item.disabled) ?? null); }
      catch { setPreset(null); }
    }
    load();
    window.addEventListener("focus", load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener("focus", load);
      window.removeEventListener("storage", load);
    };
  }, [kind, id]);

  const event = network.events.find(item => item.id === id && !item.archived);
  const loading = kind === "card" ? preset === undefined : network.loading;
  async function join() {
    setBusy(true);
    setError("");
    try {
      await network.joinEvent(id);
      window.location.assign("/demo?view=events");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }
  return (
    <main className="public-page">
      <WarmmapBrand />
      {loading ? <p role="status">Loading demo preview…</p> : kind === "card" && preset ? (
        <>
          <ContactCard profile={{ ...preset.profile, slug: preset.id }} publicView />
          <PublicSave payload={`/demo/card/${id}`} slug={id} details={contactDetailsSchema.parse(preset.profile)} demoOnly />
        </>
      ) : kind === "event" && event ? (
        <section className="panel grid w-full max-w-sm gap-3 p-6">
          <p className="text-sm font-semibold text-violet-700">Demo invitation</p>
          <h1 className="text-2xl font-semibold">{event.name}</h1>
          <p className="text-sm text-stone-600">{[event.date, event.location].filter(Boolean).join(" · ")}</p>
          <button type="button" className="primary justify-self-start" disabled={busy} onClick={join}>
            {busy ? "Joining…" : "Join demo event"}
          </button>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        </section>
      ) : <p role="status" className="text-sm text-stone-700">This demo link is unavailable in this browser.</p>}
      <Link className="text-button" href={kind === "card" ? "/demo?view=share" : "/demo?view=events"}>Back to the Cards demo</Link>
    </main>
  );
}
