"use client";

import { useEffect, useState, type FormEvent } from "react";
import QRCode from "qrcode";
import { ArrowDownToLine, Copy, ExternalLink, Plus } from "lucide-react";
import type { StoredProfile } from "@/lib/contact";
import { presetPath, presetProfile, shareFieldLabels, shareFields, type QrPreset, type QrPresetInput } from "@/lib/qr-preset";
import { ContactCard } from "./contact-card";
import { useNetwork } from "./network-provider";

const themes = { terracotta: "Terracotta", sage: "Sage", midnight: "Midnight" } as const;
const inputClass = "rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900";

export function QrPresets({ profile }: { profile: StoredProfile }) {
  const { demo, events, activeEventId } = useNetwork();
  const [presets, setPresets] = useState<QrPreset[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [filter, setFilter] = useState("all");
  const [draft, setDraft] = useState<QrPresetInput | null>(null);
  const [loading, setLoading] = useState(!demo);
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmRemove, setConfirmRemove] = useState(false);

  useEffect(() => {
    if (demo) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    fetch("/api/qr-presets", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        if (!controller.signal.aborted) setPresets(data.presets);
      })
      .catch(err => { if (!controller.signal.aborted) setError((err as Error).message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [demo, retry]);

  const filtered = presets.filter(preset => filter === "all" || preset.eventId === filter);
  const selected = filtered.find(preset => preset.id === selectedId) || filtered[0];
  const eventOptions = events.map(event => <option key={event.id} value={event.id}>{event.name} · {event.date}</option>);

  function startDraft(source?: QrPreset) {
    setConfirmRemove(false);
    setError("");
    setDraft({
      name: source ? `${source.name.slice(0, 73)} (copy)` : "",
      audience: source?.audience ?? "",
      eventId: source?.eventId ?? (filter === "all" ? activeEventId : filter),
      fields: source?.fields.filter(field => Boolean(profile[field])) ?? [],
      theme: source?.theme ?? profile.theme,
    });
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!draft || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/qr-presets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setPresets(current => [data.preset, ...current]);
      setSelectedId(data.preset.id);
      setFilter("all");
      setDraft(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(preset: QrPreset) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/qr-presets/${preset.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error((await response.json()).error);
      setPresets(current => current.filter(item => item.id !== preset.id));
      setSelectedId("");
      setConfirmRemove(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel mb-6 p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-stone-950">QR presets</h2>
          <p className="mt-1 text-sm text-stone-600">Save a different set of contact details for each event or audience.</p>
        </div>
        {!demo && profile.slug && !draft && (
          <button className="primary" disabled={loading || busy} onClick={() => startDraft()}><Plus size={16} /> New QR preset</button>
        )}
      </div>
      {demo ? (
        <a className="text-button mt-4 inline-flex" href="/signin">Sign in to save QR presets</a>
      ) : !profile.slug ? (
        <p className="mt-4 text-sm text-stone-600">Save your profile in My card to create a QR preset.</p>
      ) : null}
      {error && (
        <div className="error-banner mt-4" role="alert">
          {error}
          {!draft && !confirmRemove && <button onClick={() => setRetry(value => value + 1)}>Retry</button>}
        </div>
      )}
      {draft && (
        <div className="mt-6 grid items-start gap-6 border-t border-stone-200 pt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
          <form onSubmit={save}>
            <fieldset disabled={busy} className="grid gap-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-sm font-medium">Preset name
                  <input autoFocus required maxLength={80} className={inputClass} placeholder="Design meetup" value={draft.name}
                    onChange={event => setDraft({ ...draft, name: event.target.value })} />
                </label>
                <label className="grid gap-1 text-sm font-medium">Audience (optional)
                  <input maxLength={80} className={inputClass} placeholder="Speakers, recruiters, or friends" value={draft.audience}
                    onChange={event => setDraft({ ...draft, audience: event.target.value })} />
                </label>
                <label className="grid gap-1 text-sm font-medium">Event
                  <select className={inputClass} value={draft.eventId} onChange={event => setDraft({ ...draft, eventId: event.target.value })}>
                    <option value="">No event</option>{eventOptions}
                  </select>
                </label>
                <label className="grid gap-1 text-sm font-medium">Card theme
                  <select className={inputClass} value={draft.theme} onChange={event => setDraft({ ...draft, theme: event.target.value as QrPresetInput["theme"] })}>
                    {Object.entries(themes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
              </div>
              <fieldset className="rounded-xl border border-stone-200 p-4">
                <legend className="px-2 text-sm font-semibold">Details to share</legend>
                <p className="mb-3 text-xs text-stone-600">Your name is always included. Add missing details in My card.</p>
                <div className="grid grid-cols-2 gap-2">
                  {shareFields.map(field => (
                    <label key={field} className="flex items-center gap-2 text-sm has-disabled:text-stone-400">
                      <input type="checkbox" disabled={!profile[field]} checked={draft.fields.includes(field)}
                        onChange={event => setDraft({
                          ...draft,
                          fields: event.target.checked ? [...draft.fields, field] : draft.fields.filter(value => value !== field),
                        })} />
                      {shareFieldLabels[field]}
                    </label>
                  ))}
                </div>
              </fieldset>
              <p className="text-xs text-stone-600">Anyone with the QR or link can see the previewed details. The preset name, audience, and event are private labels.</p>
              <div className="flex flex-wrap gap-2">
                <button className="primary" type="submit">{busy ? "Saving…" : "Save preset and generate QR"}</button>
                <button className="outline" type="button" onClick={() => { setDraft(null); setError(""); }}>Cancel</button>
              </div>
            </fieldset>
          </form>
          <div className="grid justify-items-center gap-2 [&>.contact-card]:max-w-full">
            <h3 className="text-sm font-semibold text-stone-800">Recipient preview</h3>
            <ContactCard profile={{ ...presetProfile(profile, draft.fields, draft.theme), slug: "" }} />
          </div>
        </div>
      )}
      {loading && <p role="status" className="mt-4 text-sm text-stone-600">Loading your presets…</p>}
      {!loading && !demo && profile.slug && !presets.length && !draft && !error && (
        <p className="mt-4 text-sm text-stone-600">Create your first preset to keep a reusable QR here.</p>
      )}
      {presets.length > 0 && !draft && (
        <div className="mt-6 grid items-start gap-6 border-t border-stone-200 pt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div className="grid gap-3">
            <label className="grid gap-1 text-sm font-medium">Filter presets by event
              <select className={inputClass} value={filter} disabled={busy} onChange={event => { setFilter(event.target.value); setConfirmRemove(false); setError(""); }}>
                <option value="all">All presets</option>
                <option value="">No event</option>{eventOptions}
              </select>
            </label>
            {filtered.map(preset => (
              <button key={preset.id} type="button" aria-pressed={preset.id === selected?.id} disabled={busy}
                className="grid gap-1 rounded-xl border border-stone-200 px-3 py-2 text-left text-sm aria-pressed:border-orange-400 aria-pressed:bg-orange-50"
                onClick={() => { setSelectedId(preset.id); setConfirmRemove(false); setError(""); }}>
                <strong className="break-words">{preset.name}</strong>
                <span className="break-words text-xs text-stone-600">
                  {events.find(event => event.id === preset.eventId)?.name ?? (preset.eventId ? "Saved event" : "No event")}
                  {preset.audience && ` · ${preset.audience}`}
                </span>
              </button>
            ))}
            {!filtered.length && <p className="text-sm text-stone-600">No presets for this event.</p>}
          </div>
          {selected && (
            <PresetShare key={selected.id} preset={selected} busy={busy} confirmRemove={confirmRemove}
              onDuplicate={() => startDraft(selected)} onAskRemove={setConfirmRemove} onRemove={() => void remove(selected)} />
          )}
        </div>
      )}
    </section>
  );
}

function PresetShare({ preset, busy, confirmRemove, onDuplicate, onAskRemove, onRemove }: {
  preset: QrPreset;
  busy: boolean;
  confirmRemove: boolean;
  onDuplicate: () => void;
  onAskRemove: (confirm: boolean) => void;
  onRemove: () => void;
}) {
  const [qr, setQr] = useState("");
  const [link, setLink] = useState("");
  const [status, setStatus] = useState("");
  const path = presetPath(preset.id);
  useEffect(() => {
    let active = true;
    const url = new URL(path, window.location.origin).href;
    setLink(url);
    QRCode.toDataURL(url, { width: 800, margin: 4, errorCorrectionLevel: "M" })
      .then(image => { if (active) setQr(image); })
      .catch(() => { if (active) setStatus("Couldn’t generate the image. You can still share the link."); });
    return () => { active = false; };
  }, [path]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setStatus("Link copied.");
    } catch {
      setStatus("Select the link below to copy it.");
    }
  }

  return (
    <div className="min-w-0 rounded-xl border border-stone-200 p-4 sm:p-5">
      <h3 className="break-words text-base font-semibold">{preset.name}</h3>
      <p className="mt-1 text-xs text-stone-600">
        Shares {["name", ...preset.fields.map(field => shareFieldLabels[field].toLowerCase())].join(", ")} · {themes[preset.theme]}
      </p>
      {qr && <img className="mx-auto my-3 max-w-full rounded-lg border border-stone-100" src={qr} alt={`QR code for ${preset.name}`} width={192} height={192} />}
      <div className="mt-3 flex flex-wrap gap-2">
        {qr && <a className="primary button" href={qr} download={`warmmap-${preset.name.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "preset"}.png`}><ArrowDownToLine size={15} /> Download QR</a>}
        <button className="outline" disabled={!link} onClick={copy}><Copy size={15} /> Copy link</button>
        <a className="outline button" href={path} target="_blank" rel="noopener noreferrer">Open card <ExternalLink size={14} /></a>
      </div>
      <input className={`${inputClass} mt-3 w-full`} readOnly aria-label="Preset share link" value={link} onFocus={event => event.target.select()} />
      <p className="mt-2 text-xs text-stone-600" role="status">{status}</p>
      <div className="mt-3 flex flex-wrap gap-4">
        <button className="text-button" disabled={busy} onClick={onDuplicate}>Duplicate settings</button>
        <button className="text-button" disabled={busy} onClick={() => onAskRemove(!confirmRemove)}>{confirmRemove ? "Cancel disable" : "Disable QR"}</button>
      </div>
      {confirmRemove && (
        <div className="mt-3 grid justify-items-start gap-2 rounded-lg bg-orange-50 p-3">
          <p className="text-xs text-stone-700">The QR and link will stop opening this card. Contacts people already saved stay in their accounts.</p>
          <button className="primary" disabled={busy} onClick={onRemove}>{busy ? "Disabling…" : "Disable this QR"}</button>
        </div>
      )}
    </div>
  );
}
