import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { env } from "@/server/env";
import "./style.css";

export const metadata: Metadata = {
  metadataBase: new URL(env.appUrl),
  title: { default: "aidletter: what is free, what is a loan, and the real price", template: "%s | aidletter" },
  description: "For college access advisers. Reads each student's college aid letters, marks what is free and what is a loan, and puts the real prices side by side.",
  openGraph: { type: "website", siteName: "aidletter", images: [{ url: "/share.png", width: 1200, height: 630, alt: "How much of this aid has to be paid back? A made-up aid letter with grants marked in green and loans in pink" }] },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#d9d4f0" };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><head><link rel="preload" as="font" type="font/woff2" crossOrigin="" href="/fonts/bricolage.woff2" /></head><body>{children}</body></html>;
}
