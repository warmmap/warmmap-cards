import { z } from "zod";
import { emptyProfile, profileSchema, type Profile } from "./contact";

export const shareFieldLabels = {
  title: "Job title",
  company: "Company",
  email: "Email",
  phone: "Phone number",
  website: "Website",
  linkedin: "LinkedIn",
  instagram: "Instagram",
  location: "Location",
  bio: "Bio",
} as const;

export const shareFields = Object.keys(shareFieldLabels) as (keyof typeof shareFieldLabels)[];
const shareFieldSchema = z.enum(shareFields);

export const qrPresetInput = z.object({
  name: z.string().trim().min(1, "Name your preset.").max(80),
  audience: z.string().trim().max(80),
  eventId: z.union([z.uuid(), z.literal("")]),
  fields: z.array(shareFieldSchema).max(shareFields.length),
  theme: profileSchema.shape.theme,
});

export type QrPresetInput = z.infer<typeof qrPresetInput>;
export type QrPreset = QrPresetInput & {
  id: string;
  profile: Profile;
};

export function presetProfile(profile: Profile, fields: QrPresetInput["fields"], theme: Profile["theme"]): Profile {
  const snapshot: Profile = { ...emptyProfile, name: profile.name, theme };
  for (const field of fields) snapshot[field] = profile[field];
  return snapshot;
}

export function presetPath(id: string) {
  return `/card/${id}`;
}
