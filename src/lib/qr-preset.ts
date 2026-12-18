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
  photo: "Profile photo",
  logo: "Logo",
  customFields: "Custom fields",
} as const;

export const shareFields = Object.keys(shareFieldLabels) as (keyof typeof shareFieldLabels)[];
const shareFieldSchema = z.enum(shareFields);

export const qrPresetInput = z.object({
  name: z.string().trim().min(1, "Name your preset.").max(80),
  audience: z.string().trim().max(80),
  eventId: z.union([z.uuid(), z.literal("")]),
  fields: z.array(shareFieldSchema).max(shareFields.length),
  theme: profileSchema.shape.theme,
  showName: z.boolean().optional(),
  refresh: z.boolean().optional(),
});

export type QrPresetInput = z.infer<typeof qrPresetInput>;
export type QrPreset = QrPresetInput & {
  id: string;
  profile: Profile;
  disabled?: boolean;
};

export function hasShareField(profile: Profile, field: QrPresetInput["fields"][number]) {
  return Boolean(profile[field]?.length);
}

export function presetProfile(profile: Profile, fields: QrPresetInput["fields"], theme: Profile["theme"], showName = true): Profile {
  const snapshot: Profile = { ...emptyProfile, name: showName ? profile.name : "Shared contact", theme };
  if (profile.layout) snapshot.layout = profile.layout;
  if (profile.qrColor) snapshot.qrColor = profile.qrColor;
  for (const field of fields) Object.assign(snapshot, { [field]: profile[field] });
  return snapshot;
}

export function presetSnapshot(profile: Profile, input: QrPresetInput, previous?: QrPreset) {
  const basis = { ...profile };
  if (previous && !input.refresh) {
    if (previous.showName !== false) basis.name = previous.profile.name;
    basis.layout = previous.profile.layout;
    basis.qrColor = previous.profile.qrColor;
    for (const field of previous.fields) Object.assign(basis, { [field]: previous.profile[field] });
  }
  const fields = [...new Set(input.fields)].filter(field => hasShareField(basis, field));
  return { fields, profile: presetProfile(basis, fields, input.theme, input.showName !== false) };
}

export function presetPath(id: string) {
  return `/card/${id}`;
}
