import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { homeDescription, noIndex, siteName, siteSettings } from "@/lib/seo";
import "./globals.css";
export const metadata: Metadata = {
  metadataBase: siteSettings().origin,
  title: siteName,
  description: homeDescription,
  robots: noIndex,
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en" className={GeistSans.variable}><body>{children}</body></html>; }
