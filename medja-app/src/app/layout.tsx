import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { RegisterSW } from "@/components/RegisterSW";

// Self-hosted at build time (no runtime request to Google).
const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  title: "Medja — Run your cleaning company from your phone",
  description:
    "Scheduling, staff, quotes, naira invoices and Paystack payments for Nigerian cleaning companies.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#2563EB",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-NG" className={sans.variable}>
      <body>
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
