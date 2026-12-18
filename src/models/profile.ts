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
  return doc ? { ...profileSchema.parse(doc), slug: unlisted ? slug.slice(2) : doc.slug as string } : null;
}
