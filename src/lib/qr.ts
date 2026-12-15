import { toVCard, type StoredProfile } from "./contact";

export function qrPayload(profile: StoredProfile, origin: string, demo = false) {
  if (!demo && profile.published && profile.slug) return new URL(`/p/${profile.slug}`, origin).href;
  return toVCard(profile);
}
