import type { Metadata, Viewport } from "next";
import { DM_Sans, Space_Grotesk } from "next/font/google";

import { InstallPrompt } from "@/components/pwa/install-prompt";
import { NetworkStatus } from "@/components/pwa/network-status";
import { PwaProvider } from "@/components/pwa/pwa-provider";
import { siteConfig } from "@/config/site";
import { ThemeHydrator } from "@/features/settings/store/theme-store";

import "./globals.css";

const dmSans = DM_Sans({
  display: "swap",
  subsets: ["latin"],
  variable: "--font-dm-sans",
  weight: "variable",
});

const spaceGrotesk = Space_Grotesk({
  display: "swap",
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  weight: "variable",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  applicationName: siteConfig.name,
  title: {
    default: siteConfig.title,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [
    "voice diary",
    "AI journal",
    "voice journal app",
    "speech to text diary",
    "private digital diary",
    "progressive web app",
  ],
  authors: [{ name: siteConfig.name, url: siteConfig.url }],
  creator: siteConfig.name,
  publisher: siteConfig.name,
  category: "lifestyle",
  formatDetection: {
    address: false,
    email: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    siteName: siteConfig.name,
    title: siteConfig.title,
    description: siteConfig.description,
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.title,
    description: siteConfig.description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: siteConfig.shortName,
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light dark",
  themeColor: [
    {
      media: "(prefers-color-scheme: light)",
      color: siteConfig.themeColor.light,
    },
    {
      media: "(prefers-color-scheme: dark)",
      color: siteConfig.themeColor.dark,
    },
  ],
};

/**
 * ==> applies the persisted theme before first paint so the page never flashes the wrong scheme
 * ==> kept tiny and inline on purpose; the Zustand store takes over after hydration
 */
const themeInitializationScript = `
try {
  var stored = JSON.parse(localStorage.getItem("memoravoice-theme") || "null");
  var preference = (stored && stored.state && stored.state.theme) || "system";
  var resolved = preference === "system"
    ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
    : preference;
  document.documentElement.dataset.theme = resolved;
  document.documentElement.classList.toggle("dark", resolved === "dark");
  document.documentElement.style.colorScheme = resolved;
} catch (error) {}
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      className={`${dmSans.variable} ${spaceGrotesk.variable} h-full`}
      lang="en"
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: themeInitializationScript }}
          id="theme-initializer"
        />
      </head>
      <body className="min-h-dvh antialiased">
        <ThemeHydrator />
        <PwaProvider>
          <NetworkStatus />
          {children}
          <InstallPrompt />
        </PwaProvider>
      </body>
    </html>
  );
}
