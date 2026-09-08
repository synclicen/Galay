import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { GalayThemeProvider } from "@/components/galay/theme-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Galay — Gas sampai Overlay",
  description:
    "Sistem auto-edit video untuk tim kreatif. 15 cut, 30 detik, multi-platform siap upload.",
  keywords: [
    "Galay",
    "auto video editor",
    "social media video",
    "Reels",
    "TikTok",
    "Shorts",
  ],
  authors: [{ name: "Galay" }],
  icons: {
    icon: "/logo.svg",
  },
  openGraph: {
    title: "Galay — Gas sampai Overlay",
    description: "Auto-edit video dari raw footage ke branded multi-platform export.",
    siteName: "Galay",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Galay",
    description: "Auto-edit video pipeline untuk tim kreatif.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <GalayThemeProvider>
          {children}
          <Toaster />
          <SonnerToaster position="top-right" richColors />
        </GalayThemeProvider>
      </body>
    </html>
  );
}
