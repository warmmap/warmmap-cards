import type { MetadataRoute } from "next";
import { siteSettings } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const { origin, indexable } = siteSettings();
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    ...(indexable ? { sitemap: new URL("/sitemap.xml", origin).href } : {}),
  };
}
