import { z } from "zod";

export const inviteSettingsSchema = z.object({
  action: z.enum(["settings", "regenerate", "revoke"]),
  expires: z.union([z.iso.date(), z.literal("")]),
  emails: z.array(z.email().max(254)).max(100),
});
export type InviteSettings = z.infer<typeof inviteSettingsSchema>;

export const inviteTokenPattern = /^[A-Za-z0-9_-]{32}$/;
export function invitePath(token: string) {
  if (!inviteTokenPattern.test(token)) throw new Error("Invalid event invitation");
  return `/join/${token}`;
}
export function eventInviteToken(value: string, origin: string) {
  try {
    const url = new URL(value);
    if (url.origin !== new URL(origin).origin || url.username || url.password) return null;
    const match = url.pathname.match(/^\/join\/([A-Za-z0-9_-]{32})\/?$/);
    return match?.[1] || null;
  } catch { return null; }
}
export function safeSignInReturn(value?: string) {
  if (value === "/account" || value === "/?view=contacts") return value;
  if (value && /^\/join\/[A-Za-z0-9_-]{32}$/.test(value)) return value;
  return "/";
}
