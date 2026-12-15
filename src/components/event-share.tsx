"use client";
import { useEffect, useRef, useState } from "react";
import { Copy, Download, Link2, LoaderCircle, Share2, X } from "lucide-react";
import type { NetworkEvent } from "@/lib/network";
import { useNetwork } from "./network-provider";

export function EventShare({ event }: { event: NetworkEvent }) {
  const { demo } = useNetwork(); const [open, setOpen] = useState(false);
  if (demo) return <span className="text-[10px] text-stone-500">Sign in to share an event.</span>;
  if (event.role === "member") return <span className="text-[10px] font-medium text-stone-500">Joined from an invitation</span>;
  return <><button className="outline" onClick={() => setOpen(true)}><Share2 size={15} />Share event</button>{open && <EventShareDialog event={event} onClose={() => setOpen(false)} />}</>;
}

function EventShareDialog({ event, onClose }: { event: NetworkEvent; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [invite, setInvite] = useState<{ token: string; joinUrl: string } | null>(null);
  const [error, setError] = useState(""); const [notice, setNotice] = useState(""); const [downloading, setDownloading] = useState(false); const [attempt, setAttempt] = useState(0);
  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => {
    let active = true; setError("");
    fetch(`/api/network/events/${event.id}/share`, { method: "POST" }).then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error); if (active) setInvite(data); }).catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [event.id, attempt]);
  async function copy() { if (!invite) return; try { await navigator.clipboard.writeText(invite.joinUrl); setNotice("Join link copied"); } catch { setError("Couldn’t copy the link. Select and copy it from the field below."); } }
  async function download() {
    if (!invite) return; setDownloading(true); setError("");
    try {
      const response = await fetch(`/api/events/${invite.token}/qr?download=1`);
      if (!response.ok) throw new Error("Couldn’t download the event QR. Please try again.");
      const url = URL.createObjectURL(await response.blob()); const link = document.createElement("a"); link.href = url; link.download = "warmmap-event-qr.png"; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000); setNotice("Event QR download started");
    } catch (err) { setError((err as Error).message); } finally { setDownloading(false); }
  }
  return <dialog ref={dialog} className="scanner-dialog" onCancel={onClose} aria-labelledby="event-share-title"><div className="flex items-center justify-between gap-4"><span className="eyebrow">INVITE PEOPLE TO THIS EVENT</span><button className="icon-button" aria-label="Close event sharing" onClick={onClose}><X size={20} /></button></div><h2 id="event-share-title">Share {event.name}</h2><p className="mt-3 text-xs leading-relaxed text-stone-600">Anyone with this link or QR can join the same event. Each person’s scanned contacts and notes stay in their own account.</p>{invite ? <><div className="mx-auto my-5 w-56 max-w-full rounded-2xl border border-stone-200 bg-white p-3"><img src={`/api/events/${invite.token}/qr`} alt={`Join ${event.name} QR code`} width={200} height={200} className="h-auto w-full" /></div><label className="flex flex-col gap-2 text-xs font-medium text-stone-700">Event join link<div className="flex overflow-hidden rounded-xl border border-stone-200"><input aria-label="Event join link" readOnly value={invite.joinUrl} className="min-w-0 flex-1 bg-stone-50 p-3 text-[11px] text-stone-700" /><button type="button" aria-label="Copy event join link" className="icon-button m-1" onClick={copy}><Copy size={17} /></button></div></label><div className="mt-4 flex flex-wrap gap-2"><button className="primary" onClick={copy}><Link2 size={15} />Copy join link</button><button className="outline" disabled={downloading} onClick={download}><Download size={15} />{downloading ? "Preparing…" : "Download event QR"}</button></div><p className="mt-4 text-[10px] leading-relaxed text-stone-500">The invitation shows the event name, date, and location. Your event notes and contacts are never included.</p></> : !error && <p className="my-8 flex items-center justify-center gap-2 text-sm text-stone-500"><LoaderCircle className="spin" size={18} />Preparing the invitation…</p>}{error && <div className="mt-4 text-xs leading-relaxed text-red-700" role="alert">{error}{!invite && <button className="text-button ml-2" onClick={() => setAttempt(value => value + 1)}>Retry</button>}</div>}{notice && <p className="mt-3 text-xs text-emerald-700" role="status">{notice}</p>}</dialog>;
}
