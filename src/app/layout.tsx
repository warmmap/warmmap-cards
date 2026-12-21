import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { homeDescription, noIndex, siteName, siteSettings } from "@/lib/seo";
import { ThemeToggle } from "@/components/theme-toggle";
import "./globals.css";
export const metadata: Metadata = {
  metadataBase: siteSettings().origin,
  title: siteName,
  description: homeDescription,
  robots: noIndex,
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en" className={GeistSans.variable} suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('warmmap-theme');if(t!=='dark'&&t!=='light')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t}catch(e){}` }} /></head><body><div className="theme-global"><ThemeToggle /></div>{children}</body></html>; }
