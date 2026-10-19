import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { RegisterSW } from "@/components/RegisterSW";

// Inter 4.1 variable, bundled in the repo (SIL OFL, see fonts/Inter-LICENSE.txt):
// no build-time or runtime request to Google. The full file, not the Latin
// subset, so the naira sign and Yoruba letters (ẹ, ọ, ṣ) render in Inter too.
const inter = localFont({
  src: "./fonts/InterVariable.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-sans",
  display: "swap",
});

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
    <html lang="en-NG" className={inter.variable}>
      <body>
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
