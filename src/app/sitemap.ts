import type { MetadataRoute } from "next";
import { siteSettings } from "@/lib/seo";
import { listIndexableProfiles, publishedProfilePath } from "@/models/profile";
import { articles } from "@/lib/blog";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { origin, indexable } = siteSettings();
  if (!indexable) return [];
  const profiles = await listIndexableProfiles();
  return [
    { url: origin.href },
    { url: new URL("/blog", origin).href },
    ...articles.map(article => ({ url: new URL(`/blog/${article.slug}`, origin).href })),
    ...profiles.map(profile => ({
      url: new URL(publishedProfilePath(profile), origin).href,
      ...(profile.updatedAt ? { lastModified: profile.updatedAt } : {}),
    })),
  ];
}
