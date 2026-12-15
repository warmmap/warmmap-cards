"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { activeNetworkEvent, matchesContact, meetingContext, type NetworkData, type NetworkEvent, type SaveContactInput, type SaveReceipt, type Meeting } from "@/lib/network";

type NetworkContext = NetworkData & { activeEvent: NetworkEvent | null; joinEvent: (eventId: string) => Promise<void>; demo: boolean; loading: boolean; error: string; refresh: () => Promise<void>; saveContact: (input: SaveContactInput) => Promise<SaveReceipt>; createEvent: (input: Omit<NetworkEvent, "id" | "createdAt">) => Promise<NetworkEvent>; editMeeting: (contactId: string, meetingId: string, input: Omit<Meeting, "id" | "createdAt">) => Promise<void> };
const Context = createContext<NetworkContext | null>(null);
export function useNetwork() { const value = useContext(Context); if (!value) throw new Error("Missing network provider"); return value; }
async function api(path: string, body?: unknown, method = "POST") { const response = await fetch(path, body ? { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : { cache: "no-store" }); const data = await response.json(); if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again."); return data; }
export function NetworkProvider({ signedIn, children }: { signedIn: boolean; children: React.ReactNode }) {
  const [data, setData] = useState<NetworkData>({ contacts: [], events: [], activeEventId: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const demo = !signedIn;
  async function refresh() {
    setLoading(true); setError("");
    try {
      if (demo) { const raw = localStorage.getItem("warmmap-demo-network"); const saved = raw ? JSON.parse(raw) : { contacts: [], events: [] }; if (!Array.isArray(saved.contacts) || !Array.isArray(saved.events)) throw new Error("Invalid saved demo data"); setData({ ...saved, activeEventId: saved.events.some((event: NetworkEvent) => event.id === saved.activeEventId) ? saved.activeEventId : "" }); }
      else setData(await api("/api/network"));
    } catch (err) { setError(err instanceof Error ? err.message : "Couldn’t load contacts."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void refresh(); }, [signedIn]); // Account changes always reload from its own storage.
  function persist(next: NetworkData) { localStorage.setItem("warmmap-demo-network", JSON.stringify(next)); setData(next); }
  async function joinEvent(eventId: string) {
    if (eventId && !data.events.some(event => event.id === eventId)) throw new Error("Choose an event from your workspace.");
    if (demo) persist({ ...data, activeEventId: eventId });
    else { await api("/api/network/active-event", { eventId }, "PUT"); setData(current => ({ ...current, activeEventId: eventId })); }
  }
  async function saveContact(input: SaveContactInput) {
    if (!demo) { const receipt: SaveReceipt = await api("/api/network/contacts", input); await refresh(); return receipt; }
    const now = new Date().toISOString();
    const existing = data.contacts.find(c => matchesContact(c, input.details, input.sourceSlug));
    const meeting = { ...input.meeting, ...meetingContext(data.events.find(event => event.id === input.meeting.eventId)), id: input.scanId || crypto.randomUUID(), createdAt: now };
    if (existing?.meetings.some(saved => saved.id === meeting.id)) return { contactId: existing.id, meetingId: meeting.id };
    const contact = { id: existing?.id || crypto.randomUUID(), details: input.details, sourceSlug: input.sourceSlug || existing?.sourceSlug || "", meetings: [...(existing?.meetings || []), meeting], createdAt: existing?.createdAt || now, updatedAt: now };
    persist({ ...data, contacts: [contact, ...data.contacts.filter(c => c.id !== contact.id)] });
    return { contactId: contact.id, meetingId: meeting.id };
  }
  async function createEvent(input: Omit<NetworkEvent, "id" | "createdAt">) {
    const event: NetworkEvent = demo ? { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString() } : (await api("/api/network/events", input)).event;
    const next = { ...data, events: [event, ...data.events] };
    if (demo) persist(next); else setData(next);
    return event;
  }
  async function editMeeting(contactId: string, meetingId: string, input: Omit<Meeting, "id" | "createdAt">) {
    if (!demo) { await api(`/api/network/contacts/${contactId}/meetings/${meetingId}`, input, "PATCH"); await refresh(); return; }
    persist({ ...data, contacts: data.contacts.map(c => c.id === contactId ? { ...c, updatedAt: new Date().toISOString(), meetings: c.meetings.map(m => m.id === meetingId ? { ...m, ...input, ...meetingContext(data.events.find(event => event.id === input.eventId)) } : m) } : c) });
  }
  return <Context.Provider value={{ ...data, activeEvent: activeNetworkEvent(data), joinEvent, demo, loading, error, refresh, saveContact, createEvent, editMeeting }}>{children}</Context.Provider>;
}
