import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SiteProvider } from "@/components/SiteProvider";

const inter = localFont({
  src: "./fonts/inter-latin.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-sans",
  display: "swap",
});

const caveat = localFont({
  src: "./fonts/caveat-latin.woff2",
  weight: "400 700",
  style: "normal",
  variable: "--font-handwriting",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Krish | Developer",
  description:
    "Where logic codes with imagination — this is my playground. Frontend, backend, cloud, automation - if it runs, I'll probably build it.",
  metadataBase: new URL("https://krish.is-cool.dev"),
  alternates: {
    canonical: "https://krish.is-cool.dev",
  },
  authors: [{ name: "Krishna Prasath", url: "https://github.com/krreeshhh" }],
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/avatar.webp", type: "image/webp" }],
    apple: "/avatar.webp",
  },
  openGraph: {
    title: "Krishna Prasath | Developer",
    description:
      "Developer portfolio of Krishna Prasath — building fast, accessible, beautiful web apps.",
    url: "https://krish.is-cool.dev",
    siteName: "Krish",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Krishna Prasath | Developer",
    description:
      "Developer portfolio of Krishna Prasath — building fast, accessible, beautiful web apps.",
    creator: "@krreeshhh",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-layout="classic"
      className={`dark ${inter.variable} ${caveat.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-svh antialiased selection:bg-neutral-500/20">
        <SiteProvider>{children}</SiteProvider>
      </body>
    </html>
  );
}
