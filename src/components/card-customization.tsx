"use client";

import { useState } from "react";
import type { Profile, StoredProfile } from "@/lib/contact";

export function CustomFields({ fields = [], onChange }: {
  fields?: Profile["customFields"];
  onChange: (fields: NonNullable<Profile["customFields"]>) => void;
}) {
  return (
    <div className="grid gap-2">
      <span className="text-sm font-semibold">Custom fields</span>
      {fields.map((field, index) => (
        <div key={index} className="form-fields">
          <label>Field label<input required maxLength={40} value={field.label}
            onChange={event => onChange(fields.map((item, i) => i === index ? { ...item, label: event.target.value } : item))} /></label>
          <label>Value<input required maxLength={160} value={field.value}
            onChange={event => onChange(fields.map((item, i) => i === index ? { ...item, value: event.target.value } : item))} /></label>
          <button type="button" className="text-button" onClick={() => onChange(fields.filter((_, i) => i !== index))}>Remove field</button>
        </div>
      ))}
      {fields.length < 5 && <button type="button" className="outline justify-self-start" onClick={() => onChange([...fields, { label: "", value: "" }])}>Add custom field</button>}
    </div>
  );
}

async function resizeImage(file: File) {
  if (file.size > 12_000_000 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose a JPG, PNG, or WebP image under 12 MB.");
  }
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 320 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Couldn’t prepare that image.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const image = canvas.toDataURL("image/webp", 0.8);
    if (!image.startsWith("data:image/webp") || image.length > 130_000) throw new Error("Couldn’t prepare that image. Try a smaller one.");
    return image;
  } finally {
    bitmap.close();
  }
}

export function CardCustomization({ profile, onChange }: {
  profile: StoredProfile;
  onChange: (values: Partial<StoredProfile>) => void;
}) {
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  async function upload(key: "photo" | "logo", file: File) {
    setUploading(true);
    setError("");
    try { onChange({ [key]: await resizeImage(file) }); }
    catch (err) { setError((err as Error).message); }
    finally { setUploading(false); }
  }

  return (
    <fieldset className="my-5 grid gap-4 rounded-xl border border-stone-200 p-4" disabled={uploading}>
      <legend className="px-2 text-sm font-semibold">Card customization</legend>
      <div className="form-fields">
        {(["photo", "logo"] as const).map((key) => (
          <div key={key} className="grid gap-2">
            <label>{key === "photo" ? "Profile photo" : "Logo"}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void upload(key, file);
              }} />
            </label>
            {profile[key] && <button type="button" className="text-button" onClick={() => onChange({ [key]: "" })}>Remove {key}</button>}
          </div>
        ))}
        <label>Card layout
          <select value={profile.layout || "classic"} onChange={e => onChange({ layout: e.target.value === "compact" ? "compact" : "classic" })}>
            <option value="classic">Classic</option><option value="compact">Compact</option>
          </select>
        </label>
        <label>QR color
          <select value={profile.qrColor || "#34382f"} onChange={e => onChange({ qrColor: e.target.value as Profile["qrColor"] })}>
            <option value="#34382f">Charcoal</option><option value="#7c2d12">Rust</option><option value="#14532d">Forest</option><option value="#1e3a8a">Navy</option>
          </select>
        </label>
      </div>
      <CustomFields fields={profile.customFields} onChange={customFields => onChange({ customFields })} />
      {uploading && <p role="status" className="text-xs text-stone-600">Preparing image…</p>}
      {error && <p role="alert" className="inline-error">{error}</p>}
    </fieldset>
  );
}
