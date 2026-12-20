import { z } from "zod";

export function normalizeWebLink(raw: string): string | null {
  const value = raw.trim();
  if (!value) return "";
  if (/[\s\\]/.test(value)) return null;

  const hasProtocol = /^https?:\/\//i.test(value);
  const bareDomain = /^[^:/?#@]+\.[^:/?#@]+(?::\d+)?(?:[/?#]|$)/u.test(value);
  if (!hasProtocol && !bareDomain) return null;
  const candidate = hasProtocol ? value : `https://${value}`;
  if (candidate.length > 300) return null;

  try {
    const url = new URL(candidate);
    return url.hostname && !url.username && !url.password ? candidate : null;
  } catch {
    return null;
  }
}

const safeUrl = z.string().transform((value, ctx) => {
  const link = normalizeWebLink(value);
  if (link !== null) return link;
  ctx.addIssue({ code: "custom", message: "Enter a website address like warmmap.com or https://warmmap.com." });
  return z.NEVER;
});
const cardImage = z.string().max(130_000).regex(/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/, "Choose a valid card image");
export const customFieldsSchema = z.array(z.object({
  label: z.string().trim().min(1).max(40),
  value: z.string().trim().min(1).max(160),
})).max(5);
export const cardLayoutSchema = z.enum(["classic", "compact"]);
const qrColorSchema = z.enum(["#34382f", "#7c2d12", "#14532d", "#1e3a8a"]);
export const publicAliasSchema = z.union([
  z.literal(""),
  z.string().trim().toLowerCase().regex(/^(?!u-)[a-z0-9]+(?:-[a-z0-9]+)*$/).min(3).max(48)
    .refine(value => !z.uuid().safeParse(value).success, "Choose a custom address."),
]);
export const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter at least 2 characters for your name").max(80),
  title: z.string().trim().max(100), company: z.string().trim().max(100),
  bio: z.string().trim().max(400), email: z.union([z.email(), z.literal("")]),
  phone: z.string().trim().max(30).regex(/^[+\d\s().-]*$/, "Enter a valid phone number"),
  location: z.string().trim().max(100), website: safeUrl, linkedin: safeUrl, instagram: safeUrl,
  theme: z.enum(["violet", "terracotta", "sage", "midnight"]), published: z.boolean(),
  searchVisible: z.boolean().optional(),
  photo: z.union([cardImage, z.literal("")]).optional(),
  logo: z.union([cardImage, z.literal("")]).optional(),
  layout: cardLayoutSchema.optional(),
  qrColor: qrColorSchema.optional(),
  customFields: customFieldsSchema.optional(),
});
export type Profile = z.infer<typeof profileSchema>;
export type StoredProfile = Profile & { slug: string; publicAlias?: string; unlistedId?: string };
export const emptyProfile: Profile = { name: "", title: "", company: "", bio: "", email: "", phone: "", location: "", website: "", linkedin: "", instagram: "", theme: "violet", published: false };
export const demoProfile: StoredProfile = { name: "Alex Morgan", title: "Product designer", company: "Studio North", bio: "Building thoughtful digital experiences. Always up for good design, big ideas, and a great cup of coffee.", email: "alex@example.com", phone: "+1 (415) 555-0123", location: "San Francisco, CA", website: "https://example.com", linkedin: "", instagram: "", theme: "violet", published: false, slug: "demo" };
const escapeVCard = (value: string) => value.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
export function toVCard(profile: Profile) {
  const fields = ["BEGIN:VCARD", "VERSION:3.0", `FN:${escapeVCard(profile.name)}`, `N:;${escapeVCard(profile.name)};;;`,
    profile.title && `TITLE:${escapeVCard(profile.title)}`, profile.company && `ORG:${escapeVCard(profile.company)}`,
    profile.email && `EMAIL;TYPE=INTERNET:${escapeVCard(profile.email)}`, profile.phone && `TEL;TYPE=CELL:${escapeVCard(profile.phone)}`,
    profile.website && `URL:${escapeVCard(profile.website)}`, profile.linkedin && `URL:${escapeVCard(profile.linkedin)}`, profile.instagram && `URL:${escapeVCard(profile.instagram)}`, profile.location && `ADR;TYPE=WORK:;;${escapeVCard(profile.location)};;;;`,
    profile.bio && `NOTE:${escapeVCard(profile.bio)}`, "END:VCARD"].filter(Boolean) as string[];
  // vCard lines fold at 75 UTF-8 bytes without splitting a code point.
  return fields.map(line => { let result = "", bytes = 0; for (const char of line) { const size = new TextEncoder().encode(char).length; if (bytes + size > 75) { result += "\r\n "; bytes = 1; } result += char; bytes += size; } return result; }).join("\r\n") + "\r\n";
}
