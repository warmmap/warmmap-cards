"use client";

import { useState } from "react";
import type { StoredProfile } from "@/lib/contact";

export function CardSharing({ profile, onUpdate }: { profile: StoredProfile; onUpdate: (profile: StoredProfile) => void }) {
  const [addressDraft, setAddress] = useState<string>();
  const address = addressDraft ?? profile.publicAlias ?? "";
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function update(action: "address" | "rotate" | "revoke") {
    if (profile.unlistedId && action !== "address" && !window.confirm("Disable the current unlisted link and any QR that points to it?")) return;
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/profile/sharing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, address }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      onUpdate(data.profile);
      setAddress(undefined);
      setNotice(action === "address" ? "Address saved." : action === "rotate" ? "Unlisted link ready." : "Unlisted link revoked.");
    } catch (error) {
      setNotice((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const unlistedPath = profile.unlistedId ? "/p/u-" + profile.unlistedId : "";
  return (
    <section className="panel mb-6 grid gap-4 p-5 sm:p-7">
      <h2 className="text-xl font-semibold">Manage card links</h2>
      <form className="grid gap-2" onSubmit={event => { event.preventDefault(); void update("address"); }}>
        <label className="grid gap-2 text-sm">Custom address for your published card
          <input className="max-w-full rounded-lg border border-stone-200 p-2 sm:w-80" value={address} maxLength={48}
            onChange={event => setAddress(event.target.value)} placeholder="Leave blank to use your default address" />
        </label>
        <button type="submit" className="outline justify-self-start" disabled={busy}>Save card address</button>
      </form>
      <div className="grid gap-2 border-t border-stone-200 pt-4">
        <h3 className="text-sm font-semibold">Unlisted link</h3>
        <p className="text-sm text-stone-600">Anyone with this link can open the current version of your card. Rotate or revoke it anytime.</p>
        <div className="flex flex-wrap gap-2">
          <button className="primary" disabled={busy} onClick={() => void update("rotate")}>{unlistedPath ? "Rotate unlisted link" : "Enable unlisted sharing"}</button>
          {unlistedPath && <>
            <button className="outline" onClick={async () => {
              try { await navigator.clipboard.writeText(new URL(unlistedPath, window.location.origin).href); setNotice("Unlisted link copied."); }
              catch { setNotice("Open the unlisted card and copy its address."); }
            }}>Copy unlisted link</button>
            <a className="outline button" href={unlistedPath} target="_blank" rel="noreferrer">Open unlisted card</a>
            <button className="text-button" disabled={busy} onClick={() => void update("revoke")}>Revoke unlisted link</button>
          </>}
        </div>
      </div>
      {notice && <p role="status" className="text-sm text-stone-700">{notice}</p>}
    </section>
  );
}
