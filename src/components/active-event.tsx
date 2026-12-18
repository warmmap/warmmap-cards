"use client";
import { useState } from "react";
import { CalendarDays, LogOut } from "lucide-react";
import { useNetwork } from "./network-provider";
import { QrScanner } from "./qr-scanner";
export function ActiveEventBanner() {
  const { activeEvent, events, joinEvent, loading } = useNetwork();
  const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  if (!activeEvent) return null;
  async function change(eventId: string) { setBusy(true); setError(""); try { await joinEvent(eventId); } catch (err) { setError((err as Error).message); } finally { setBusy(false); } }
  return <section className="mb-6 rounded-2xl border border-orange-200 bg-orange-50 p-4" aria-label="Active event"><div className="flex flex-wrap items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-orange-100 text-orange-700"><CalendarDays size={20} /></span><div className="min-w-0 flex-1 basis-[calc(100%_-_4rem)] sm:basis-0"><p className="text-[10px] font-semibold uppercase tracking-wider text-orange-700">Event mode · Auto-save on</p><h2 className="mt-1 text-sm font-semibold text-stone-900">{activeEvent.name}</h2><p className="mt-1 text-xs leading-relaxed text-stone-600">Contact QRs you scan are saved to this event. Add notes after each scan.</p></div><QrScanner /><button className="text-button" disabled={busy || loading} onClick={() => change("")}><LogOut size={14} />{busy ? "Updating…" : "Leave event"}</button></div><label className="mt-3 flex flex-wrap items-center gap-2 text-xs text-stone-600">Switch event<select className="max-w-full rounded-lg border border-orange-200 bg-white px-3 py-2 text-xs text-stone-800" aria-label="Switch active event" value={activeEvent.id} disabled={busy || loading} onChange={e => change(e.target.value)}>{events.filter(event => !event.archived).map(event => <option key={event.id} value={event.id}>{event.name} · {event.date}</option>)}</select></label>{error && <p className="mt-2 text-xs text-red-700" role="alert">{error}</p>}</section>;
}
