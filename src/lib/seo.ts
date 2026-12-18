import type { Metadata } from "next";

export const siteName = "WarmMap Cards";
export const homeTitle = "WarmMap Cards | Digital Business Cards & QR Contact Sharing";
export const homeDescription = "Create a free digital business card, share it with a QR code, and organize the contacts you meet at events with private notes.";
export const noIndex = { index: false, follow: false };

export function siteSettings() {
  const origin = parseOrigin(process.env.SITE_URL) ?? parseOrigin(process.env.AUTH_URL) ?? new URL("http://127.0.0.1:3000");
  const indexable = origin.protocol === "https:"
    && origin.hostname.includes(".")
    && !/^(?:\d+\.){3}\d+$/.test(origin.hostname)
    && !/\.(?:localhost|local|test|internal|invalid)$/.test(origin.hostname)
    && process.env.VERCEL_ENV !== "preview";
  return { origin, indexable };
}

function parseOrigin(value?: string) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return null;
    return new URL(url.origin);
  } catch {
    return null;
  }
}

export function publicPageMetadata(title: string, description: string, path: string): Metadata {
  const { origin, indexable } = siteSettings();
  const canonical = new URL(path, origin).href;
  const image = new URL("/social-card", origin).href;
  return {
    title,
    description,
    alternates: { canonical },
    robots: indexable ? { index: true, follow: true } : noIndex,
    openGraph: {
      type: "website",
      siteName,
      locale: "en_US",
      title,
      description,
      url: canonical,
      images: [{ url: image, width: 1200, height: 630, alt: "WarmMap Cards, digital business cards and QR sharing" }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
