"use client";
import { useEffect, useRef, useState } from "react";
import { Check, LoaderCircle, UserPlus } from "lucide-react";
import { contactFromPayload, matchesContact, localDate, saveContactSchema, type ContactDetails, type NetworkEvent, type SaveReceipt } from "@/lib/network";
import { MeetingFields } from "./meeting-fields";
import { useNetwork } from "./network-provider";

export function SaveConnection({ payload, initialSourceSlug = "", initialDetails, autoSaveScan = false }: {
  payload: string;
  initialSourceSlug?: string;
  initialDetails?: ContactDetails;
  autoSaveScan?: boolean;
}) {
  const network = useNetwork();
  const [details, setDetails] = useState<ContactDetails>(() => initialDetails ?? contactFromPayload(payload));
  const [sourceSlug, setSourceSlug] = useState(initialSourceSlug);
  const [resolved, setResolved] = useState(Boolean(initialDetails) || !/^https?:/i.test(payload.trim()));
  const [meeting, setMeeting] = useState({ eventId: "", metOn: localDate(), notes: "" });
  const [eventContext, setEventContext] = useState<NetworkEvent | null>();
  const [scanId] = useState(() => crypto.randomUUID());
  const autoStarted = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<SaveReceipt | null>(null);
  const [savedExisting, setSavedExisting] = useState(false);
  const [notesSaved, setNotesSaved] = useState(false);
  const existing = network.contacts.some(c => matchesContact(c, details, sourceSlug));

  function rememberPendingScan() {
    const pending = initialDetails ? new URL(payload, window.location.origin).href : payload;
    sessionStorage.setItem("warmmap-pending-scan", pending);
  }

  // Freeze the event for this scan so later switches cannot move the meeting.
  useEffect(() => {
    if (network.loading || network.error || eventContext !== undefined) return;
    setEventContext(network.activeEvent);
    if (network.activeEvent) setMeeting(value => ({ ...value, eventId: network.activeEvent!.id }));
  }, [network.loading, network.error, network.activeEvent, eventContext]);

  async function resolveDetails() {
    if (resolved) return { details, sourceSlug };
    const response = await fetch("/api/network/resolve", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ payload }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    setDetails(data.details); setSourceSlug(data.sourceSlug); setResolved(true);
    return data as { details: ContactDetails; sourceSlug: string };
  }
  async function persist(contact: { details: ContactDetails; sourceSlug: string }, targetMeeting = meeting) {
    const parsed = saveContactSchema.parse({ ...contact, meeting: targetMeeting, scanId });
    setSavedExisting(network.contacts.some(c => matchesContact(c, contact.details, contact.sourceSlug)));
    const saved = await network.saveContact(parsed);
    sessionStorage.removeItem("warmmap-pending-scan"); setReceipt(saved);
  }
  useEffect(() => {
    if (!autoSaveScan || network.demo || eventContext === undefined || network.loading || network.error || autoStarted.current) return;
    autoStarted.current = true; setBusy(true); setError("");
    void (async () => {
      try {
        const contact = await resolveDetails();
        // A website QR is not necessarily a person; review those manually.
        if (/^https?:/i.test(payload.trim()) && !contact.sourceSlug) {
          setError("This is a website link. Review the details and save it manually if you want it in your contacts."); return;
        }
        const target = { ...meeting, eventId: eventContext?.id || "" }; setMeeting(target);
        await persist(contact, target);
      } catch (err) { setError(err instanceof Error ? err.message : "Couldn’t save this scan. Try saving again below."); }
      finally { setBusy(false); }
    })();
  }, [autoSaveScan, eventContext, network.loading, network.error]);

  async function resolve() { setBusy(true); setError(""); try { await resolveDetails(); } catch (err) { setError((err as Error).message); } finally { setBusy(false); } }
  async function save(event: React.FormEvent) {
    event.preventDefault(); setError("");
    const parsed = saveContactSchema.safeParse({ details, sourceSlug, meeting, scanId });
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    setBusy(true);
    try { await persist({ details, sourceSlug }); } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }
  async function saveNotes(event: React.FormEvent) {
    event.preventDefault(); if (!receipt) return; setBusy(true); setError("");
    try { await network.editMeeting(receipt.contactId, receipt.meetingId, meeting); setNotesSaved(true); }
    catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }
  const savedEvent = network.events.find(event => event.id === meeting.eventId);
  if (receipt) return <div className="saved-connection"><div role="status"><Check size={23} /><h3>{savedExisting ? "Meeting saved" : "Contact saved"}{` under ${savedEvent?.name || "Unknown"}`}</h3><p>{network.demo ? "Saved on this device in your demo contacts." : "Saved to your account."} {savedEvent ? "This person is now included in the event’s contacts." : "Find them under Unknown with your meeting history."}</p></div><form className="mt-4" onSubmit={saveNotes}><label className="flex flex-col gap-2 text-xs font-medium text-stone-700">Private notes<textarea className="rounded-xl border border-stone-200 bg-white p-3 text-xs leading-relaxed text-stone-800" rows={3} maxLength={2000} placeholder="What did you discuss? Shared interests, how you could help each other, and a reason to reconnect." value={meeting.notes} onChange={e => { setMeeting({ ...meeting, notes: e.target.value }); setNotesSaved(false); }} /></label><button className="outline mt-3" disabled={busy}>{busy ? "Saving…" : "Save notes"}</button>{notesSaved && <span className="ml-3 text-xs text-emerald-700" role="status">Notes saved</span>}</form>{error && <p className="inline-error" role="alert">{error}</p>}<a className="text-button mt-4 inline-flex" href={network.demo ? "/demo?view=contacts" : "/?view=contacts"}>View my contacts →</a></div>;
  if (busy && autoSaveScan) return <div className="mt-5 flex items-center gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-800" role="status"><LoaderCircle size={18} className="spin" /><span>Saving contact to <strong>{eventContext?.name || "Unknown"}</strong>…</span></div>;
  if (!resolved) return <div className="resolve-connection"><p>Load this card’s details to save the person to your contacts. Other website links can be saved as a contact after you add a name.</p><button className="primary" disabled={busy} onClick={resolve}>{busy ? <LoaderCircle className="spin" size={15} /> : <UserPlus size={16} />}Load contact details</button>{error && <p className="inline-error" role="alert">{error}</p>}</div>;
  return <form className="save-connection" onSubmit={save}><h3>{existing ? "You’ve met before — add this meeting" : "Save this contact"}</h3>{eventContext && <p className="rounded-lg bg-orange-50 p-3 text-xs text-orange-800">Event: <strong>{eventContext.name}</strong>. This scan belongs to this event.</p>}<p>{network.demo ? "Try saving on this device, or sign in to keep contacts in your account." : "Choose an event and add private notes before saving."}</p>{network.demo && <a className="text-button signin-save" href="/signin" onClick={rememberPendingScan}>Sign in with Google to save to my account ↗</a>}<div className="connection-details">{([['name', 'Name'], ['email', 'Email'], ['phone', 'Phone'], ['company', 'Company'], ['title', 'Job title']] as const).map(([key, label]) => <label key={key}>{label}<input required={key === "name"} type={key === "email" ? "email" : "text"} maxLength={key === "name" ? 80 : key === "phone" ? 30 : key === "email" ? 254 : 100} value={details[key]} onChange={e => setDetails({ ...details, [key]: e.target.value })} /></label>)}</div><MeetingFields value={meeting} onChange={setMeeting} disabled={busy} />{error && <p className="inline-error" role="alert">{error}</p>}<button className="primary full-width" disabled={busy || network.loading || Boolean(network.error) || eventContext === undefined}>{busy ? <LoaderCircle className="spin" size={16} /> : <UserPlus size={16} />}{busy ? "Saving…" : network.demo ? "Save on this device" : existing ? "Save another meeting" : "Save to my account"}</button>{network.error && <p className="inline-error" role="alert">{network.error}<button type="button" onClick={network.refresh}>Retry loading contacts</button></p>}</form>;
}
