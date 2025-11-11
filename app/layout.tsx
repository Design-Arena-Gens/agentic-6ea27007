import "./globals.css";
import type { Metadata, Viewport } from "next";
import { ReactNode } from "react";

const APP_NAME = "Pitch Prophet";
const APP_DESCRIPTION =
  "Predict soccer match outcomes, scorelines, and goal metrics with an intelligent Poisson-based engine.";

export const metadata: Metadata = {
  title: APP_NAME,
  description: APP_DESCRIPTION,
  openGraph: {
    title: APP_NAME,
    description: APP_DESCRIPTION,
    url: "https://agentic-6ea27007.vercel.app",
    siteName: APP_NAME,
    locale: "en_US",
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: APP_NAME,
    description: APP_DESCRIPTION
  }
};

export const viewport: Viewport = {
  themeColor: "#131b37",
  width: "device-width",
  initialScale: 1,
  colorScheme: "dark"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
