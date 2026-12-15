"use client";
import { useEffect, useState } from "react";
import { CalendarDays, Check, LogIn, MapPin, Users } from "lucide-react";
import { invitePath } from "@/lib/event-invite";
import type { PublicEvent } from "@/lib/network";

export function EventJoin({ token, signedIn, initialEvent }: { token: string; signedIn: boolean; initialEvent?: PublicEvent }) {
  const [event, setEvent] = useState<PublicEvent | null>(initialEvent || null);
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (initialEvent) return; let active = true;
    fetch(`/api/events/${token}`).then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error); if (active) setEvent(data.event); }).catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [token, initialEvent]);
  async function join() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/network/events/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error);
      window.location.assign("/?view=events");
    } catch (err) { setError((err as Error).message); setBusy(false); }
  }
  return <section className="mt-5 rounded-2xl border border-orange-200 bg-orange-50 p-5"><span className="eyebrow">EVENT INVITATION</span>{event ? <><h2 className="mt-3 text-2xl font-semibold tracking-tight text-stone-900">{event.name}</h2><p className="mt-4 flex items-center gap-2 text-sm text-stone-600"><CalendarDays size={16} />{event.date}</p>{event.location && <p className="mt-2 flex items-center gap-2 text-sm text-stone-600"><MapPin size={16} />{event.location}</p>}<p className="my-5 text-xs leading-relaxed text-stone-600">Join to make this your active event. Contact cards you scan will be saved under this event in your own account.</p>{signedIn ? <button className="primary full-width" disabled={busy} onClick={join}><Users size={16} />{busy ? "Joining…" : "Join event & start scanning"}</button> : <a className="primary button full-width" href={`/signin?returnTo=${encodeURIComponent(invitePath(token))}`}><LogIn size={16} />Sign in with Google to join</a>}<p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-stone-500"><Check size={15} className="mt-0.5 shrink-0" />Your contacts and notes stay private. The organizer and other attendees cannot see them.</p></> : !error && <p className="mt-3 text-sm text-stone-500">Loading the invitation…</p>}{error && <p className="mt-3 text-xs leading-relaxed text-red-700" role="alert">{error}</p>}</section>;
}
