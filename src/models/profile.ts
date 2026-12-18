import { database } from "@/lib/mongodb";
import { profileSchema, type StoredProfile } from "@/lib/contact";
import { collections } from "@/config/collections";
import { z } from "zod";
import type { Document } from "mongodb";
import { publicAliasSchema } from "@/lib/contact";

export function ownedProfile(doc: Document): StoredProfile {
  return {
    ...profileSchema.parse(doc),
    slug: doc.slug as string,
    ...(doc.publicAlias ? { publicAlias: doc.publicAlias as string } : {}),
    ...(doc.unlistedId ? { unlistedId: doc.unlistedId as string } : {}),
  };
}

export async function publicProfile(slug: string): Promise<StoredProfile | null> {
  const unlisted = slug.startsWith("u-") && z.uuid().safeParse(slug.slice(2)).success;
  const legacy = z.uuid().safeParse(slug).success;
  if (!unlisted && !legacy && (!slug || !publicAliasSchema.safeParse(slug).success)) return null;
  const db = await database();
  const doc = await db.collection(collections.profiles).findOne(unlisted
    ? { unlistedId: slug.slice(2) }
    : { published: true, ...(legacy ? { slug } : { publicAlias: slug }) });
  if (!doc) return null;
  const profile = profileSchema.parse(doc);
  if (unlisted) return { ...profile, published: false, searchVisible: false, slug: slug.slice(2) };
  return { ...profile, slug: doc.slug as string, ...(doc.publicAlias ? { publicAlias: doc.publicAlias as string } : {}) };
}

export function publishedProfilePath(profile: Pick<StoredProfile, "slug" | "publicAlias">) {
  return `/p/${profile.publicAlias || profile.slug}`;
}

export async function listIndexableProfiles() {
  if (!process.env.MONGODB_URI) return [];
  const db = await database();
  return db.collection<{ slug: string; publicAlias?: string; updatedAt?: Date; published: boolean; searchVisible?: boolean }>(collections.profiles)
    .find({ published: true, searchVisible: true }, { projection: { _id: 0, slug: 1, publicAlias: 1, updatedAt: 1 } })
    .sort({ _id: 1 }).limit(49_999).toArray();
}
