"use client";
import { SaveConnection } from "./save-connection";
export function PublicSave({ payload, slug }: { payload: string; slug: string }) {
  return <section id="save-in-cards" className="public-network-save"><SaveConnection payload={payload} initialSourceSlug={slug} /></section>;
}
