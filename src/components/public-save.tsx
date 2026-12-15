"use client";
import { useState } from "react";
import { UserPlus } from "lucide-react";
import { SaveConnection } from "./save-connection";
export function PublicSave({ payload, slug }: { payload: string; slug: string }) {
  const [open, setOpen] = useState(false);
  return <section className="public-network-save"><button className="outline full-width" onClick={() => setOpen(!open)}><UserPlus size={16} />{open ? "Close account save" : "Save to Warmmap contacts"}</button>{open && <SaveConnection payload={payload} initialSourceSlug={slug} />}</section>;
}
