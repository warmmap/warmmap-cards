import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import "./globals.css";
export const metadata: Metadata = { title: "WarmMap Cards | Contact cards, events, and meeting notes", description: "Create a digital contact card, share it with a QR code, and save people with the events and conversations you want to remember." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en" className={GeistSans.variable}><body>{children}</body></html>; }
