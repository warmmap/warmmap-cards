import { randomUUID } from "node:crypto";
import { collections } from "@/config/collections";
import { ApiError } from "@/lib/api";
import { profileSchema } from "@/lib/contact";
import { database } from "@/lib/mongodb";
import { presetSnapshot, type QrPreset, type QrPresetInput } from "@/lib/qr-preset";
import { canAccessEvent } from "./network";

type PresetDocument = Omit<QrPreset, "id"> & { _id: string; ownerId: string; createdAt: Date };

function ownerView({ _id, name, audience, eventId, fields, theme, profile, showName, disabled }: PresetDocument): QrPreset {
  return { id: _id, name, audience, eventId, fields, theme, profile, showName, disabled };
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
  const { name, audience, eventId, theme, showName } = input;
  const preset: PresetDocument = {
    name, audience, eventId, theme, showName: showName !== false,
    ...presetSnapshot(profileSchema.parse(saved), input),
    _id: randomUUID(),
    ownerId,
    createdAt: new Date(),
  };
  await db.collection<PresetDocument>(collections.qrPresets).insertOne(preset);
  return ownerView(preset);
}

export async function publicQrPreset(id: string) {
  const db = await database();
  const preset = await db.collection<PresetDocument>(collections.qrPresets)
    .findOne({ _id: id, disabled: { $ne: true } }, { projection: { profile: 1 } });
  return preset ? profileSchema.parse(preset.profile) : null;
}

export async function removeQrPreset(ownerId: string, id: string) {
  const db = await database();
  const result = await db.collection<PresetDocument>(collections.qrPresets).updateOne({ _id: id, ownerId }, { $set: { disabled: true } });
  return result.matchedCount === 1;
}

export async function updateQrPreset(ownerId: string, id: string, input: QrPresetInput | { restore: true }) {
  const db = await database();
  const presets = db.collection<PresetDocument>(collections.qrPresets);
  const filter = { _id: id, ownerId };
  const current = await presets.findOne(filter);
  if (!current) return null;
  let changes: Partial<PresetDocument> = { disabled: false };
  if (!("restore" in input)) {
    if (input.eventId && input.eventId !== current.eventId && !await canAccessEvent(ownerId, input.eventId)) {
      throw new ApiError("Choose an event from your workspace.", 404);
    }
    const saved = await db.collection(collections.profiles).findOne({ _id: ownerId as never });
    if (!saved) throw new ApiError("Save your contact card before editing this preset.");
    const { name, audience, eventId, theme, showName } = input;
    changes = { name, audience, eventId, theme, showName: showName !== false, ...presetSnapshot(profileSchema.parse(saved), input, ownerView(current)) };
  }
  const updated = await presets.findOneAndUpdate(filter, { $set: changes }, { returnDocument: "after" });
  return updated ? ownerView(updated) : null;
}
