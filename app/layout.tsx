import type { Metadata, Viewport } from "next";
import "@fontsource-variable/geist/wght.css";
import "@fontsource-variable/geist-mono/wght.css";
import "./globals.css";
import "./viewer.css";

export const metadata: Metadata = {
  title: "CODEEX Studio",
  description: "Teach, present, annotate, and share from any device.",
  applicationName: "CODEEX Studio",
  manifest: "/manifest.json",
  icons: { icon: [{ url: "/favicon.png", type: "image/png" }], apple: [{ url: "/apple-touch-icon.png", type: "image/png" }] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#111214",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
