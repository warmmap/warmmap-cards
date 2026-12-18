"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import Link from "next/link";

const inputClass = "rounded-lg border border-stone-200 bg-white p-2";

export function AccountSettings({ email }: { email: string }) {
  const [recipient, setRecipient] = useState("");
  const [code, setCode] = useState("");
  const [issuedCode, setIssuedCode] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(action: "transfer" | "accept" | "cancel" | "delete") {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, email: recipient.trim(), code, confirm: confirmation }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (action === "transfer") {
        setIssuedCode(data.code);
        setMessage("Transfer code created. It expires in 30 minutes.");
      } else if (action === "cancel") {
        setIssuedCode("");
        setMessage("Transfer canceled.");
      } else if (action === "accept") {
        window.location.assign("/");
      } else {
        await signOut({ redirectTo: "/signin" });
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className="panel grid gap-3 p-5">
        <h2 className="text-lg font-semibold">Google sign-in</h2>
        <p className="break-words text-sm text-stone-700">{email}</p>
        <div className="flex flex-wrap gap-3">
          <Link className="outline button" href="/">Back to workspace</Link>
          <button className="outline" onClick={() => void signOut({ redirectTo: "/signin?returnTo=%2Faccount" })}>Sign in with a different Google account</button>
        </div>
      </section>
      <section className="panel grid gap-4 p-5">
        <h2 className="text-lg font-semibold">Move your workspace to another Google account</h2>
        <p className="text-sm text-stone-700">The receiving account needs an empty WarmMap workspace. When it accepts, it takes ownership of your cards, contacts, events, and notes.</p>
        <form className="grid gap-2" onSubmit={event => { event.preventDefault(); void submit("transfer"); }}>
          <label className="grid gap-2 text-sm">Receiving Google email
            <input className={inputClass} required type="email" value={recipient} onChange={event => setRecipient(event.target.value)} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button className="primary" disabled={busy}>Create transfer code</button>
            <button className="outline" disabled={busy} type="button" onClick={() => void submit("cancel")}>Cancel pending transfer</button>
          </div>
        </form>
        {issuedCode && <label className="grid gap-2 text-sm">Copy this code, then sign in with the receiving Google account
          <input className={inputClass} readOnly value={issuedCode} onFocus={event => event.target.select()} />
        </label>}
        <form className="grid gap-2 border-t border-stone-200 pt-4" onSubmit={event => { event.preventDefault(); void submit("accept"); }}>
          <label className="grid gap-2 text-sm">Accept a transfer code
            <input className={inputClass} required value={code} maxLength={40} onChange={event => setCode(event.target.value)} autoComplete="off" />
          </label>
          <button className="outline justify-self-start" disabled={busy}>Accept workspace transfer</button>
        </form>
      </section>
      <section className="panel grid gap-4 p-5">
        <h2 className="text-lg font-semibold">Delete workspace data</h2>
        <p className="text-sm text-stone-700">Permanently delete your WarmMap card, saved contacts, drafts, presets, and events. Copies already saved by other people stay with them.</p>
        <form className="grid gap-2" onSubmit={event => { event.preventDefault(); void submit("delete"); }}>
          <label className="grid gap-2 text-sm">Type DELETE to confirm
            <input className={inputClass} value={confirmation} onChange={event => setConfirmation(event.target.value)} autoComplete="off" />
          </label>
          <button className="outline justify-self-start" disabled={busy || confirmation !== "DELETE"}>Delete my workspace</button>
        </form>
      </section>
      {error && <p role="alert" className="error-banner">{error}</p>}
      {message && <p role="status" className="text-sm text-stone-700">{message}</p>}
    </>
  );
}
