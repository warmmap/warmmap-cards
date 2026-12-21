import { toVCard, type StoredProfile } from "./contact";
import { parseQrPayload } from "./scan";

export function qrPayload(profile: StoredProfile, origin: string, demo = false) {
  const path = standardQrPath(profile);
  if (!demo && path) return new URL(path, origin).href;
  const bytes = new TextEncoder().encode(toVCard(profile));
  const encoded = btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return new URL(`${demo ? "/demo/collect" : "/collect"}#card=${encoded}`, origin).href;
}

export function standardQrPath(profile: StoredProfile) {
  if (profile.published && profile.slug) return `/p/${profile.publicAlias || profile.slug}`;
  if (profile.unlistedId) return `/p/u-${profile.unlistedId}`;
  return "";
}

// The fragment stays in the browser; private profile snapshots are never published.
export function unwrapContactQr(payload: string, origin: string) {
  let url: URL;
  try { url = new URL(payload); } catch { return payload; }
  if (url.origin !== new URL(origin).origin || !["/collect", "/demo/collect"].includes(url.pathname) || url.username || url.password) return payload;
  const encoded = new URLSearchParams(url.hash.slice(1)).get("card");
  if (!encoded || encoded.length > 12000 || !/^[\w-]+$/.test(encoded)) throw new Error("This contact QR is incomplete. Ask for a new QR code.");
  try {
    const content = new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(encoded.replace(/-/g, "+").replace(/_/g, "/")), char => char.charCodeAt(0)));
    if (parseQrPayload(content).type !== "vcard") throw new Error("Invalid contact");
    return content;
  } catch { throw new Error("This contact QR could not be read. Ask for a new QR code."); }
}
