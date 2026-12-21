import { z } from "zod";
import { demoProfile, profileSchema } from "./contact";
import { blankContact, localDate, meetingContext, type NetworkData } from "./network";
import { presetSnapshot, qrPresetInput, type QrPreset } from "./qr-preset";

export const demoEventId = "79c986ab-b0cc-45cb-89a9-efeba65872df";
export const sampleScanProfile = {
  ...demoProfile, name: "Jordan Rivera", title: "Founder", company: "Fieldnote Studio",
  email: "jordan@example.com", phone: "", website: "", bio: "", location: "",
};

export function sampleNetwork(): NetworkData {
  const now = new Date().toISOString();
  const date = localDate();
  const event = { id: demoEventId, name: "Founders Meetup", date, location: "Community Studio", notes: "Meet founders working on small teams.", createdAt: now, role: "organizer" as const };
  return {
    events: [event],
    activeEventId: "",
    contacts: [{
      id: "f962a640-1093-4b11-8ed6-124e7a53c3cd",
      details: { ...blankContact(), name: "Maya Chen", title: "Product designer", company: "Studio North", email: "maya@example.com" },
      sourceSlug: "",
      createdAt: now,
      updatedAt: now,
      meetings: [{
        id: "5ba51c75-9dc2-4141-b212-edd06079a59d",
        eventId: event.id, metOn: date, createdAt: now,
        notes: "Discussed a portfolio review. Follow up with the workshop link.",
        ...meetingContext(event),
      }],
    }],
  };
}

export const demoPresetsKey = "warmmap-demo-presets";

export function readDemoPresets(): QrPreset[] {
  const raw = localStorage.getItem(demoPresetsKey);
  if (!raw) {
    const input = { name: "Meetup card", audience: "New connections", eventId: demoEventId, fields: ["email", "company"], theme: "violet" } as const;
    const seeded = qrPresetInput.parse(input);
    return [{ ...seeded, ...presetSnapshot(demoProfile, seeded), id: "ec3842f7-fe85-45fc-aa29-780c753ae101" }];
  }
  const stored: unknown = JSON.parse(raw);
  const schema = qrPresetInput.extend({
    id: z.uuid(),
    profile: profileSchema,
    disabled: z.boolean().optional(),
  });
  if (!Array.isArray(stored)) return [];
  return stored.flatMap(item => {
    const parsed = schema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}
