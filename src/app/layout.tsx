import type { Metadata } from "next";
import "./globals.css";
import { SiteLayout } from "@/components/site-layout";
import { storeConfig } from "@/config/store";

export const metadata: Metadata = {
  title: {
    default: "Family Shopping Centre | Fashion & Lifestyle",
    template: "%s | Family Shopping Centre",
  },

  description:
    `Discover men's clothing, women's fashion, accessories, kids' clothing, watches and more at ${storeConfig.location.streetAddress}.`,

  applicationName: "Family Shopping Centre",

  keywords: [
    "Family Shopping Centre",
    "Fashion Nepal",
    "Clothing Jeetpur Simara",
    "Men's Fashion",
    "Women's Fashion",
    "Fashion Accessories",
  ],

  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body><SiteLayout>{children}</SiteLayout></body>
    </html>
  );
}
