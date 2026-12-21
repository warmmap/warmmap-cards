"use client";
import { SaveConnection } from "./save-connection";
import type { ContactDetails } from "@/lib/network";
export function PublicSave({ payload, slug, details, demoOnly = false }: { payload: string; slug: string; details?: ContactDetails; demoOnly?: boolean }) {
  return <section id="save-in-cards" className="public-network-save"><SaveConnection payload={payload} initialSourceSlug={slug} initialDetails={details} demoOnly={demoOnly} /></section>;
}
