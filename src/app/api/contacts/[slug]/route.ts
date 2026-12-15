import { publicProfile } from "@/models/profile";
import { toVCard } from "@/lib/contact";
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const profile = await publicProfile(slug);
    if (!profile) return new Response("Contact not found", { status: 404 });
    return new Response(toVCard(profile), { headers: { "Content-Type": "text/vcard; charset=utf-8", "Content-Disposition": 'attachment; filename="warmmap-contact.vcf"', "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  } catch { return new Response("Contact temporarily unavailable", { status: 503 }); }
}
