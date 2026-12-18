"use client";

import { useState, type FormEvent } from "react";
import { contactDetailsSchema, eventInputSchema, localDate, meetingInputSchema, type NetworkEvent, type SavedContact } from "@/lib/network";
import type { NetworkEdit } from "@/lib/network-edit";
import { ContactFields } from "./contact-fields";
import { MeetingFields } from "./meeting-fields";
import { useNetwork } from "./network-provider";

function useNetworkOperation() {
  const { editNetwork } = useNetwork();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(input: NetworkEdit, finish?: () => void) {
    setBusy(true);
    setError("");
    try {
      await editNetwork(input);
      finish?.();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return { run, busy, error, setError };
}

export function ContactActions({ person, onDelete }: { person: SavedContact; onDelete: () => void }) {
  const { activeEventId, contacts } = useNetwork();
  const { run, busy, error, setError } = useNetworkOperation();
  const [mode, setMode] = useState<"edit" | "merge" | "meeting" | "">("");
  const [details, setDetails] = useState(person.details);
  const [sourceId, setSourceId] = useState("");
  const [meeting, setMeeting] = useState({ eventId: "", metOn: localDate(), notes: "" });
  const [meetingId, setMeetingId] = useState("");
  const otherContacts = contacts.filter(contact => contact.id !== person.id);
  const close = () => setMode("");

  function begin(next: typeof mode) {
    setError("");
    setDetails(person.details);
    setSourceId("");
    setMeeting({ eventId: activeEventId, metOn: localDate(), notes: "" });
    setMeetingId(crypto.randomUUID());
    setMode(next);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    const id = person.id;
    if (mode === "merge") {
      if (sourceId && window.confirm("Merge the selected contact into this one? Both meeting histories will be kept.")) {
        await run({ action: "merge-contact", id, sourceId }, close);
      }
    } else if (mode === "edit") {
      const parsed = contactDetailsSchema.safeParse(details);
      if (!parsed.success) return setError(parsed.error.issues[0].message);
      await run({ action: "edit-contact", id, details: parsed.data }, close);
    } else if (mode === "meeting") {
      const parsed = meetingInputSchema.safeParse(meeting);
      if (!parsed.success) return setError(parsed.error.issues[0].message);
      await run({ action: "add-meeting", id, meetingId, meeting: parsed.data }, close);
    }
  }

  return (
    <div className="my-4 grid gap-3">
      <div className="flex flex-wrap gap-3">
        <button className="outline" disabled={busy} onClick={() => begin("edit")}>Edit contact</button>
        <button className="outline" disabled={busy} onClick={() => begin("meeting")}>Add meeting</button>
        {otherContacts.length > 0 && <button className="text-button" disabled={busy} onClick={() => begin("merge")}>Merge contact</button>}
        <button className="text-button" disabled={busy} onClick={() => {
          if (window.confirm(`Delete ${person.details.name} and their meeting history from your contacts?`)) {
            void run({ action: "delete-contact", id: person.id }, onDelete);
          }
        }}>Delete contact</button>
      </div>
      {mode && (
        <form onSubmit={save} className="rounded-xl border border-stone-200 p-4">
          <fieldset disabled={busy} className="grid gap-3">
            {mode === "edit" && <ContactFields details={details} onChange={setDetails} />}
            {mode === "meeting" && <MeetingFields value={meeting} onChange={setMeeting} disabled={busy} />}
            {mode === "merge" && (
              <label className="grid gap-2 text-sm">Contact to merge into {person.details.name}
                <select className="rounded-lg border border-stone-200 p-2" required value={sourceId} onChange={event => setSourceId(event.target.value)}>
                  <option value="">Choose a contact</option>
                  {otherContacts.map(contact => <option key={contact.id} value={contact.id}>{contact.details.name}{contact.details.email && ` · ${contact.details.email}`}</option>)}
                </select>
              </label>
            )}
            <div className="flex flex-wrap gap-2">
              <button className="primary" type="submit">{busy ? "Saving…" : mode === "merge" ? "Merge contacts" : mode === "meeting" ? "Save meeting" : "Save contact"}</button>
              <button className="outline" type="button" onClick={close}>Cancel</button>
            </div>
          </fieldset>
        </form>
      )}
      {error && <p role="alert" className="inline-error">{error}</p>}
    </div>
  );
}

export function DeleteMeeting({ contactId, meetingId }: { contactId: string; meetingId: string }) {
  const { run, busy, error } = useNetworkOperation();
  return (
    <>
      <button className="text-button" disabled={busy} onClick={() => {
        if (window.confirm("Delete this meeting and its note?")) void run({ action: "delete-meeting", id: contactId, meetingId });
      }}>Delete meeting</button>
      {error && <small role="alert" className="inline-error">{error}</small>}
    </>
  );
}

export function EventActions({ event }: { event: NetworkEvent }) {
  const { run, busy, error, setError } = useNetworkOperation();
  const member = event.role === "member";
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(event);

  async function save(form: FormEvent) {
    form.preventDefault();
    if (member) {
      await run({ action: "member-notes", id: event.id, notes: draft.notes }, () => setEditing(false));
      return;
    }
    const input = eventInputSchema.safeParse(draft);
    if (!input.success) return setError(input.error.issues[0].message);
    await run({ action: "edit-event", id: event.id, event: input.data }, () => setEditing(false));
  }

  return (
    <div className="my-3 grid gap-2">
      <div className="flex flex-wrap gap-3">
        <button className="text-button" disabled={busy} onClick={() => { setDraft(event); setEditing(!editing); }}>
          {editing ? "Cancel" : member ? "Edit my event notes" : "Edit event"}
        </button>
        {member ? (
          <button className="text-button" disabled={busy} onClick={() => {
            if (window.confirm("Remove this event from your workspace? Your saved contacts and meetings will be kept.")) {
              void run({ action: "leave-membership", id: event.id });
            }
          }}>Remove membership</button>
        ) : (
          <>
            <button className="text-button" disabled={busy} onClick={() => void run({ action: "archive-event", id: event.id, archived: !event.archived })}>
              {event.archived ? "Restore event" : "Archive event"}
            </button>
            <button className="text-button" disabled={busy} onClick={() => {
              if (window.confirm(`Delete ${event.name} and close its invitation? Meeting history will be kept.`)) void run({ action: "delete-event", id: event.id });
            }}>Delete event</button>
          </>
        )}
      </div>
      {editing && (
        <form onSubmit={save} className="grid gap-3 rounded-xl border border-stone-200 p-3">
          <fieldset disabled={busy} className="form-fields">
            {!member && <>
              <label>Event name<input required maxLength={100} value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label>
              <label>Date<input type="date" required value={draft.date} onChange={e => setDraft({ ...draft, date: e.target.value })} /></label>
              <label className="wide">Location<input maxLength={100} value={draft.location} onChange={e => setDraft({ ...draft, location: e.target.value })} /></label>
            </>}
            <label className="wide">{member ? "My private event notes" : "Event notes"}
              <textarea rows={3} maxLength={2000} value={draft.notes} onChange={e => setDraft({ ...draft, notes: e.target.value })} />
            </label>
          </fieldset>
          <button type="submit" className="primary justify-self-start" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
        </form>
      )}
      {error && <p role="alert" className="inline-error">{error}</p>}
    </div>
  );
}
