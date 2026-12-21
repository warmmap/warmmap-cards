"use client";
import { useEffect, useState } from "react";
import { unwrapContactQr } from "@/lib/qr";
import { contactFromPayload } from "@/lib/network";
import { emptyProfile } from "@/lib/contact";
import { WarmmapBrand } from "./brand";
import { ContactCard } from "./contact-card";
import { PublicSave } from "./public-save";
export function CollectedCard({ demoOnly = false }: { demoOnly?: boolean }) {
  const [payload, setPayload] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    try {
      const content = unwrapContactQr(window.location.href, window.location.origin);
      if (content === window.location.href) throw new Error("Open the complete contact QR link to save this person.");
      contactFromPayload(content); setPayload(content);
    } catch (err) { setError((err as Error).message); }
  }, []);
  return <main className="public-page"><WarmmapBrand />{error ? <p role="alert" className="error-banner">{error}</p> : payload ? <><ContactCard profile={{ ...emptyProfile, ...contactFromPayload(payload), slug: "" }} publicView /><PublicSave payload={payload} slug="" demoOnly={demoOnly} /><p className="public-foot">Shared contact snapshot · your notes stay private.</p></> : <p role="status">Loading contact…</p>}</main>;
}
