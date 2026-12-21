"use client";
import { useEffect, useRef, useState } from "react";
import { Copy, Download, Share2, X } from "lucide-react";
import QRCode from "qrcode";
import type { NetworkEvent } from "@/lib/network";
import type { InviteSettings } from "@/lib/event-invite";
import { useNetwork } from "./network-provider";

type Invitation = { token: string; joinUrl: string; expires: string; emails: string[] };

export function EventShare({ event }: { event: NetworkEvent }) {
  const { demo } = useNetwork();
  const [open, setOpen] = useState(false);
  if (event.role === "member") return <span className="text-xs text-stone-500">Joined from an invitation</span>;
  if (demo) return <DemoEventShare event={event} />;
  return <><button className="outline" onClick={() => setOpen(true)}><Share2 size={15} />Share event</button>{open && <EventShareDialog event={event} onClose={() => setOpen(false)} />}</>;
}

function DemoEventShare({ event }: { event: NetworkEvent }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [qr, setQr] = useState("");
  const [failed, setFailed] = useState(false);
  const path = `/demo/event/${event.id}`;

  async function open() {
    dialog.current?.showModal();
    if (qr) return;
    setFailed(false);
    try { setQr(await QRCode.toDataURL(new URL(path, window.location.origin).href, { width: 480 })); }
    catch { setFailed(true); }
  }

  return <>
    <button type="button" className="outline" onClick={open}><Share2 size={15} /> Share demo event</button>
    <dialog ref={dialog} className="scanner-dialog" aria-label="Demo event invitation">
      <h2 className="pr-8">Share {event.name}</h2>
      <p className="mt-3 text-sm text-stone-600">Open the invitation in this browser to try joining. Sign in to send real invitations.</p>
      {qr && <img src={qr} alt="Demo event invitation QR code" className="mx-auto my-4 size-44 rounded-xl border border-stone-200" />}
      {failed && <p role="alert" className="my-3 text-sm text-red-700">Couldn’t generate a QR code. You can still open the invitation.</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <a href={path} className="primary button">Open invitation</a>
        {qr && <a href={qr} download="warmmap-demo-event.png" className="outline button"><Download size={15} /> Download QR</a>}
        <button type="button" className="outline" onClick={() => dialog.current?.close()}>Close</button>
      </div>
    </dialog>
  </>;
}

function EventShareDialog({ event, onClose }: { event: NetworkEvent; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [invite, setInvite] = useState<Invitation | null>(null);
  const [expires, setExpires] = useState("");
  const [emails, setEmails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const endpoint = "/api/network/events/" + event.id + "/share";

  function apply(data: Invitation) {
    setInvite(data);
    setExpires(data.expires);
    setEmails(data.emails.join("\n"));
  }

  async function load() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      apply(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    dialog.current?.showModal();
    void load();
  }, [endpoint]);

  async function update(action: InviteSettings["action"]) {
    if (invite?.token && action !== "settings" && !window.confirm("Stop the current link and QR from accepting new joins?")) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, expires, emails: emails.split(/[\s,;]+/).filter(Boolean) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      apply(data);
      setNotice(action === "revoke" ? "Invitation revoked." : action === "regenerate" ? "New invitation created." : "Invitation settings saved.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!invite?.joinUrl) return;
    try {
      await navigator.clipboard.writeText(invite.joinUrl);
      setNotice("Join link copied.");
    } catch {
      setError("Select and copy the join link from the field.");
    }
  }

  const activeInvite = invite?.token && (!invite.expires || invite.expires >= new Date().toISOString().slice(0, 10)) ? invite : null;
  return (
    <dialog ref={dialog} onCancel={onClose} className="scanner-dialog" aria-label="Event invitation">
      <div className="scanner-heading">
        <span className="small-icon"><Share2 size={21} /></span>
        <button className="icon-button" onClick={onClose} aria-label="Close event invitation"><X size={20} /></button>
      </div>
      <h2>Share {event.name}</h2>
      {activeInvite ? (
        <div className="mt-4 grid gap-3">
          <img className="mx-auto max-w-full rounded-xl border border-stone-200" src={"/api/events/" + activeInvite.token + "/qr"} alt="Event join QR" width={176} height={176} />
          <label className="grid gap-1 text-sm">Join link
            <input className="w-full rounded-lg border border-stone-200 p-2 text-xs" readOnly value={activeInvite.joinUrl} onFocus={e => e.target.select()} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button className="outline" onClick={copy}><Copy size={15} />Copy link</button>
            <a className="outline button" href={"/api/events/" + activeInvite.token + "/qr?download=1"}><Download size={15} />Download event QR</a>
          </div>
        </div>
      ) : invite && <p className="mt-3 text-sm text-stone-600">{invite.token ? "This invitation has expired." : "This invitation is disabled."}</p>}
      {invite ? (
        <form className="mt-5 grid gap-3 border-t border-stone-200 pt-4" onSubmit={e => { e.preventDefault(); void update("settings"); }}>
          <fieldset className="form-fields" disabled={busy}>
            <label>Expires after (UTC)<input type="date" value={expires} onChange={e => setExpires(e.target.value)} /></label>
            <label className="wide">Allowed Google email addresses
              <textarea rows={3} value={emails} onChange={e => setEmails(e.target.value)} placeholder="Leave empty to allow anyone with the link to join" />
            </label>
          </fieldset>
          <div className="flex flex-wrap gap-2">
            <button className="primary" disabled={busy} type="submit">Save invitation settings</button>
            <button className="outline" disabled={busy} type="button" onClick={() => void update("regenerate")}>{invite.token ? "Regenerate link" : "Create new link"}</button>
            {invite.token && <button className="text-button" disabled={busy} type="button" onClick={() => void update("revoke")}>Revoke invitation</button>}
          </div>
        </form>
      ) : busy ? <p className="mt-4 text-sm" role="status">Preparing invitation…</p> : <button className="outline mt-4" onClick={load}>Retry</button>}
      {error && <p className="inline-error" role="alert">{error}</p>}
      {notice && <p className="mt-2 text-sm" role="status">{notice}</p>}
    </dialog>
  );
}
