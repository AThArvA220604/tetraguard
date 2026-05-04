import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { AppProviders } from "@/providers";
import "./globals.css";

const sans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Tetraguard — AI-powered AML platform",
    template: "%s · Tetraguard",
  },
  description:
    "Enterprise-grade Anti-Money Laundering platform. KYC, transaction monitoring, sanctions screening, network analysis, and AI-driven investigations.",
  applicationName: "Tetraguard",
  authors: [{ name: "Tetraguard" }],
  formatDetection: { email: false, address: false, telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafc" },
    { media: "(prefers-color-scheme: dark)", color: "#08080c" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${sans.variable} ${mono.variable}`}>
      <body className="font-sans antialiased min-h-screen bg-canvas text-fg">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
