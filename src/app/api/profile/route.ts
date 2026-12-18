import { auth } from "@/auth";
import { database } from "@/lib/mongodb";
import { profileSchema } from "@/lib/contact";
import { checkOrigin, apiFailure } from "@/lib/api";
import { collections } from "@/config/collections";
import { ownedProfile } from "@/models/profile";
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Please sign in first" }, { status: 401 });
  try {
    const db = await database();
    const profile = await db.collection(collections.profiles).findOne({ _id: session.user.id as never });
    return Response.json({ profile: profile ? ownedProfile(profile) : null }, { headers: { "Cache-Control": "private, no-store" } });
  } catch { return Response.json({ error: "We couldn’t load your profile. Check the database connection and try again." }, { status: 503 }); }
}
export async function PUT(request: Request) {
  try { checkOrigin(request); } catch (error) { return apiFailure(error); }
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Please sign in first" }, { status: 401 });
  let body;
  try { const raw = await request.text(); if (raw.length > 280_000) return Response.json({ error: "Profile is too large" }, { status: 413 }); body = JSON.parse(raw); } catch { return Response.json({ error: "Invalid profile data" }, { status: 400 }); }
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0].message }, { status: 400 });
  try {
    const db = await database();
    const profiles = db.collection(collections.profiles);
    await profiles.createIndex({ slug: 1 }, { unique: true });
    const searchVisible = parsed.data.published ? parsed.data.searchVisible : false;
    const profile = await profiles.findOneAndUpdate({ _id: session.user.id as never }, { $set: { ...parsed.data, ...(searchVisible !== undefined ? { searchVisible } : {}), updatedAt: new Date() }, $setOnInsert: { slug: crypto.randomUUID(), createdAt: new Date() } }, { upsert: true, returnDocument: "after" });
    return Response.json({ profile: ownedProfile(profile!) });
  } catch { return Response.json({ error: "We couldn’t save your profile. Please try again." }, { status: 503 }); }
}
