import { randomUUID } from "node:crypto";
import { collections } from "@/config/collections";
import { ApiError } from "@/lib/api";
import { profileSchema } from "@/lib/contact";
import { database } from "@/lib/mongodb";
import { presetProfile, type QrPreset, type QrPresetInput } from "@/lib/qr-preset";
import { canAccessEvent } from "./network";

type PresetDocument = Omit<QrPreset, "id"> & { _id: string; ownerId: string; createdAt: Date };

function ownerView({ _id, name, audience, eventId, fields, theme, profile }: PresetDocument): QrPreset {
  return { id: _id, name, audience, eventId, fields, theme, profile };
}

export async function listQrPresets(ownerId: string) {
  const db = await database();
  const presets = await db.collection<PresetDocument>(collections.qrPresets)
    .find({ ownerId }).sort({ createdAt: -1 }).toArray();
  return presets.map(ownerView);
}

export async function createQrPreset(ownerId: string, input: QrPresetInput) {
  if (input.eventId && !await canAccessEvent(ownerId, input.eventId)) {
    throw new ApiError("Choose an event from your workspace.", 404);
  }
  const db = await database();
  const saved = await db.collection(collections.profiles).findOne({ _id: ownerId as never });
  if (!saved) throw new ApiError("Save your contact card before creating a preset.");
  const profile = profileSchema.parse(saved);
  const fields = [...new Set(input.fields)].filter(field => Boolean(profile[field]));
  const preset: PresetDocument = {
    ...input,
    fields,
    _id: randomUUID(),
    ownerId,
    createdAt: new Date(),
    profile: presetProfile(profile, fields, input.theme),
  };
  await db.collection<PresetDocument>(collections.qrPresets).insertOne(preset);
  return ownerView(preset);
}

export async function publicQrPreset(id: string) {
  const db = await database();
  const preset = await db.collection<PresetDocument>(collections.qrPresets)
    .findOne({ _id: id }, { projection: { profile: 1 } });
  return preset ? profileSchema.parse(preset.profile) : null;
}

export async function removeQrPreset(ownerId: string, id: string) {
  const db = await database();
  const result = await db.collection<PresetDocument>(collections.qrPresets).deleteOne({ _id: id, ownerId });
  return result.deletedCount === 1;
}
