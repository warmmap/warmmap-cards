"use client";
import { useState } from "react";
import { Copy } from "lucide-react";
import { meetingEventName, type NetworkEvent, type SavedContact } from "@/lib/network";
import { useNetwork } from "./network-provider";
export function WarmIntro({ person, events }: { person: SavedContact; events: NetworkEvent[] }) {
  const { editNetwork } = useNetwork();
  const latest = person.meetings.at(-1);
  const eventName = meetingEventName(latest, events);
  const initial = `Hi ${person.details.name.split(" ")[0]}, it was lovely connecting${eventName === "Unknown" ? "" : ` at ${eventName}`}${latest?.metOn ? ` on ${latest.metOn}` : ""}.${latest?.notes ? `\n\nI remember our conversation: ${latest.notes}` : ""}\n\nI’d love to reconnect and explore how we can help each other.`;
  const [draft, setDraft] = useState(person.introDraft ?? initial);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  async function save() {
    setSaving(true);
    try {
      await editNetwork({ action: "save-intro", id: person.id, draft });
      setStatus("Draft saved");
    } catch (error) {
      setStatus((error as Error).message);
    } finally {
      setSaving(false);
    }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(draft); setStatus("Copied"); }
    catch { setStatus("Select the draft and copy it manually."); }
  }
  return <section className="my-6 rounded-xl border border-orange-100 bg-orange-50/50 p-4"><h3 className="text-sm font-semibold text-stone-900">Start a warm introduction</h3><p className="mt-1 text-xs leading-relaxed text-stone-600">A starting point from your latest meeting notes. Review and edit before sharing.</p><textarea aria-label="Warm introduction draft" className="my-3 min-h-40 w-full rounded-xl border border-stone-200 bg-white p-3 text-sm leading-relaxed" maxLength={4000} value={draft} onChange={e => { setDraft(e.target.value); setStatus(""); }} /><div className="flex flex-wrap items-center gap-2"><button className="primary" type="button" disabled={saving} onClick={save}>{saving ? "Saving…" : "Save draft"}</button><button className="outline" type="button" onClick={copy}><Copy size={14} />Copy draft</button><button className="text-button" type="button" onClick={() => { setDraft(initial); setStatus(""); }}>Use latest meeting</button><span role="status" className="text-xs text-stone-600">{status}</span></div></section>;
}
