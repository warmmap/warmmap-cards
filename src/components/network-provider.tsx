"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { activeNetworkEvent, matchesContact, meetingContext, type NetworkData, type NetworkEvent, type SaveContactInput, type SaveReceipt, type Meeting } from "@/lib/network";
import { fillContactDetails, type NetworkEdit } from "@/lib/network-edit";
import { sampleNetwork } from "@/lib/demo-cards";

type NetworkContext = NetworkData & { activeEvent: NetworkEvent | null; joinEvent: (eventId: string) => Promise<void>; demo: boolean; loading: boolean; error: string; refresh: () => Promise<void>; saveContact: (input: SaveContactInput) => Promise<SaveReceipt>; createEvent: (input: Omit<NetworkEvent, "id" | "createdAt">) => Promise<NetworkEvent>; editMeeting: (contactId: string, meetingId: string, input: Omit<Meeting, "id" | "createdAt">) => Promise<void>; editNetwork: (input: NetworkEdit) => Promise<void> };
const Context = createContext<NetworkContext | null>(null);
export function useNetwork() { const value = useContext(Context); if (!value) throw new Error("Missing network provider"); return value; }
async function api(path: string, body?: unknown, method = "POST", signal?: AbortSignal) { const response = await fetch(path, body ? { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal } : { cache: "no-store", signal }); const data = await response.json(); if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again."); return data; }
export function NetworkProvider({ signedIn, sampleWorkspace = false, children }: { signedIn: boolean; sampleWorkspace?: boolean; children: React.ReactNode }) {
  const [data, setData] = useState<NetworkData>({ contacts: [], events: [], activeEventId: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const demo = !signedIn;
  const pendingRead = useRef<AbortController | null>(null);
  const refresh = useCallback(async (background = false) => {
    pendingRead.current?.abort();
    const request = new AbortController();
    pendingRead.current = request;
    if (!background) { setLoading(true); setError(""); }
    try {
      let next: NetworkData;
      if (demo) {
        const raw = localStorage.getItem("warmmap-demo-network");
        const saved = raw ? JSON.parse(raw) : sampleWorkspace ? sampleNetwork() : { contacts: [], events: [], activeEventId: "" };
        if (!Array.isArray(saved.contacts) || !Array.isArray(saved.events)) throw new Error("Invalid saved demo data");
        next = { ...saved, activeEventId: activeNetworkEvent(saved)?.id ?? "" };
      } else {
        next = await api("/api/network", undefined, "GET", request.signal);
      }
      if (!request.signal.aborted) { setData(next); setError(""); }
    } catch (err) {
      if (!request.signal.aborted) setError(err instanceof Error ? err.message : "Couldn’t load contacts.");
    } finally {
      if (!request.signal.aborted) { pendingRead.current = null; setLoading(false); }
    }
  }, [demo, sampleWorkspace]);
  useEffect(() => {
    void refresh();
    function resume() { if (!pendingRead.current) void refresh(true); }
    function restored(event: PageTransitionEvent) { if (event.persisted) resume(); }
    function syncDemo(event: StorageEvent) {
      if (demo && (event.key === "warmmap-demo-network" || event.key === null)) resume();
    }
    window.addEventListener("focus", resume);
    window.addEventListener("pageshow", restored);
    window.addEventListener("storage", syncDemo);
    return () => {
      pendingRead.current?.abort();
      pendingRead.current = null;
      window.removeEventListener("focus", resume);
      window.removeEventListener("pageshow", restored);
      window.removeEventListener("storage", syncDemo);
    };
  }, [demo, refresh]);
  function persist(next: NetworkData) { localStorage.setItem("warmmap-demo-network", JSON.stringify(next)); setData(next); }
  async function joinEvent(eventId: string) {
    if (eventId && !data.events.some(event => event.id === eventId && !event.archived)) throw new Error("Choose an active event from your workspace.");
    if (demo) persist({ ...data, activeEventId: eventId });
    else { await api("/api/network/active-event", { eventId }, "PUT"); await refresh(); }
  }
  async function saveContact(input: SaveContactInput) {
    if (!demo) { const receipt: SaveReceipt = await api("/api/network/contacts", input); await refresh(); return receipt; }
    const now = new Date().toISOString();
    const existing = data.contacts.find(c => matchesContact(c, input.details, input.sourceSlug));
    const meeting = { ...input.meeting, ...meetingContext(data.events.find(event => event.id === input.meeting.eventId)), id: input.scanId || crypto.randomUUID(), createdAt: now };
    if (existing?.meetings.some(saved => saved.id === meeting.id)) return { contactId: existing.id, meetingId: meeting.id };
    const contact = { ...existing, id: existing?.id || crypto.randomUUID(), details: existing ? fillContactDetails(existing.details, input.details) : input.details, sourceSlug: input.sourceSlug || existing?.sourceSlug || "", meetings: [...(existing?.meetings || []), meeting], createdAt: existing?.createdAt || now, updatedAt: now };
    persist({ ...data, contacts: [contact, ...data.contacts.filter(c => c.id !== contact.id)] });
    return { contactId: contact.id, meetingId: meeting.id };
  }
  async function createEvent(input: Omit<NetworkEvent, "id" | "createdAt">) {
    const event: NetworkEvent = demo ? { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString() } : (await api("/api/network/events", input)).event;
    if (demo) persist({ ...data, events: [event, ...data.events] });
    else await refresh();
    return event;
  }
  async function editMeeting(contactId: string, meetingId: string, input: Omit<Meeting, "id" | "createdAt">) {
    if (!demo) { await api(`/api/network/contacts/${contactId}/meetings/${meetingId}`, input, "PATCH"); await refresh(); return; }
    persist({ ...data, contacts: data.contacts.map(c => c.id === contactId ? { ...c, updatedAt: new Date().toISOString(), meetings: c.meetings.map(m => m.id === meetingId ? { ...m, ...input, ...meetingContext(data.events.find(event => event.id === input.eventId)) } : m) } : c) });
  }
  async function editNetwork(input: NetworkEdit) {
    if (!demo) {
      await api("/api/network/manage", input);
      await refresh();
      return;
    }
    const now = new Date().toISOString();
    const next = { ...data };
    if (input.action === "delete-contact") next.contacts = data.contacts.filter(c => c.id !== input.id);
    if (input.action === "delete-event" || input.action === "leave-membership") {
      next.events = data.events.filter(event => event.id !== input.id);
      if (data.activeEventId === input.id) next.activeEventId = "";
    }
    if (input.action === "archive-event" || input.action === "edit-event" || input.action === "member-notes") {
      next.events = data.events.map(event => {
        if (event.id !== input.id) return event;
        if (input.action === "edit-event") return { ...event, ...input.event };
        if (input.action === "member-notes") return { ...event, notes: input.notes };
        return { ...event, archived: input.archived };
      });
      if (input.action === "archive-event" && input.archived && data.activeEventId === input.id) next.activeEventId = "";
    }
    if (input.action === "merge-contact") {
      const source = data.contacts.find(c => c.id === input.sourceId);
      if (!source || input.sourceId === input.id) throw new Error("Choose another contact to merge.");
      next.contacts = data.contacts.filter(c => c.id !== source.id).map(c => c.id !== input.id ? c : {
        ...c,
        details: fillContactDetails(c.details, source.details),
        meetings: [...c.meetings, ...source.meetings].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
        introDraft: c.introDraft ?? source.introDraft,
        updatedAt: now,
      });
    }
    next.contacts = next.contacts.map(c => {
      if (c.id !== input.id) return c;
      switch (input.action) {
        case "edit-contact": return { ...c, details: input.details, updatedAt: now };
        case "save-intro": return { ...c, introDraft: input.draft, updatedAt: now };
        case "delete-meeting": return { ...c, meetings: c.meetings.filter(m => m.id !== input.meetingId), updatedAt: now };
        case "add-meeting": {
          const event = data.events.find(item => item.id === input.meeting.eventId);
          const meeting = { ...input.meeting, ...meetingContext(event), id: input.meetingId, createdAt: now };
          return { ...c, meetings: [...c.meetings, meeting], updatedAt: now };
        }
        default: return c;
      }
    });
    persist(next);
  }
  return <Context.Provider value={{ ...data, activeEvent: activeNetworkEvent(data), joinEvent, demo, loading, error, refresh: () => refresh(), saveContact, createEvent, editMeeting, editNetwork }}>{children}</Context.Provider>;
}
