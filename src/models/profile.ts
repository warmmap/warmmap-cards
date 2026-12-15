import { database } from "@/lib/mongodb";
import { profileSchema, type StoredProfile } from "@/lib/contact";
import { collections } from "@/config/collections";
export async function publicProfile(slug: string): Promise<StoredProfile | null> {
  if (!/^[a-f0-9-]{36}$/.test(slug)) return null;
  const db = await database();
  const doc = await db.collection(collections.profiles).findOne({ slug, published: true });
  return doc ? { ...profileSchema.parse(doc), slug: doc.slug } : null;
}
