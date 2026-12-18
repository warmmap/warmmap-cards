import { z } from "zod";
import { emptyProfile, profileSchema } from "./contact";
import { parseQrPayload } from "./scan";

export const contactDetailsSchema = profileSchema.omit({ theme: true, published: true, searchVisible: true, photo: true, logo: true, layout: true, qrColor: true }).extend({ name: z.string().trim().min(1, "Add a contact name").max(80) });
export type ContactDetails = z.infer<typeof contactDetailsSchema>;
export const eventInputSchema = z.object({ name: z.string().trim().min(1, "Add an event name").max(100), date: z.iso.date(), location: z.string().trim().max(100), notes: z.string().trim().max(2000) });
export type NetworkEvent = z.infer<typeof eventInputSchema> & { id: string; createdAt: string; role?: "organizer" | "member"; shareToken?: string; archived?: boolean };
export type PublicEvent = Pick<NetworkEvent, "id" | "name" | "date" | "location">;
export const meetingInputSchema = z.object({ eventId: z.union([z.uuid(), z.literal("")]), metOn: z.iso.date(), notes: z.string().trim().max(2000) });
export type Meeting = z.infer<typeof meetingInputSchema> & { id: string; createdAt: string; event?: PublicEvent | null; eventLabel?: string };
export function meetingContext(event?: PublicEvent | null) {
  return { event: event ? { id: event.id, name: event.name, date: event.date, location: event.location } : null, eventLabel: event?.name || "Unknown" };
}
export function meetingEventName(meeting: Meeting | undefined, events: NetworkEvent[]) {
  return events.find(event => event.id === meeting?.eventId)?.name || meeting?.event?.name || meeting?.eventLabel || "Unknown";
}
export const saveContactSchema = z.object({ details: contactDetailsSchema, sourceSlug: z.union([z.uuid(), z.literal("")]).default(""), meeting: meetingInputSchema, scanId: z.uuid().optional() });
export type SaveContactInput = z.infer<typeof saveContactSchema>;
export type SavedContact = { id: string; details: ContactDetails; sourceSlug: string; meetings: Meeting[]; createdAt: string; updatedAt: string; introDraft?: string };
export type NetworkData = { contacts: SavedContact[]; events: NetworkEvent[]; activeEventId: string };
export type SaveReceipt = { contactId: string; meetingId: string };
export function activeNetworkEvent(data: NetworkData) { return data.events.find(event => event.id === data.activeEventId && !event.archived) || null; }
export function localDate() { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`; }
export function contactIdentity(details: ContactDetails, sourceSlug = "") {
  if (details.email) return `email:${details.email.toLowerCase()}`;
  if (sourceSlug) return `profile:${sourceSlug}`;
  if (details.phone.replace(/\D/g, "")) return `phone:${details.phone.replace(/\D/g, "")}`;
  return `person:${details.name.toLowerCase()}|${details.company.toLowerCase()}|${details.website.toLowerCase()}`;
}
export function matchesContact(contact: Pick<SavedContact, "details" | "sourceSlug">, details: ContactDetails, sourceSlug = "") { return Boolean(sourceSlug && contact.sourceSlug === sourceSlug) || contactIdentity(contact.details, contact.sourceSlug) === contactIdentity(details, sourceSlug); }
export function blankContact(): ContactDetails { const { theme, published, ...details } = emptyProfile; return details; }

// Parse only contact fields; vCard notes are the person's bio, never our private meeting notes.
export function contactFromPayload(payload: string): ContactDetails {
  const result = parseQrPayload(payload);
  if (result.type === "url") return { ...blankContact(), name: new URL(result.url).hostname, website: result.url };
  const lines = result.content.replace(/\r?\n[ \t]/g, "").split(/\r?\n/);
  const text = (value: string) => value.replace(/\\(n|N|\\|,|;)/g, (_match, char: string) => /n/i.test(char) ? "\n" : char);
  const values = (field: string) => lines.filter(line => line.slice(0, line.indexOf(":")).split(";")[0].toUpperCase().replace(/^item\d+\./i, "") === field).map(line => text(line.slice(line.indexOf(":") + 1)));
  const first = (field: string, max: number) => (values(field)[0] || "").slice(0, max);
  const email = first("EMAIL", 254);
  const urls = values("URL").filter(url => { try { return ["https:", "http:"].includes(new URL(url).protocol) && url.length <= 300; } catch { return false; } });
  return contactDetailsSchema.parse({ ...blankContact(), name: result.name.slice(0, 80), title: first("TITLE", 100), company: first("ORG", 100), bio: first("NOTE", 400), email: z.email().safeParse(email).success ? email : "", phone: first("TEL", 30).replace(/[^+\d\s().-]/g, ""), location: first("ADR", 200).split(";").filter(Boolean).join(", ").slice(0, 100), website: urls[0] || "", linkedin: urls.find(url => /(^|\.)linkedin\.com$/i.test(new URL(url).hostname)) || "", instagram: urls.find(url => /(^|\.)instagram\.com$/i.test(new URL(url).hostname)) || "" });
}
