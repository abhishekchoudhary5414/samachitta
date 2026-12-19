import type { Metadata } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./global.css";




const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-heading",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "SamaChitta | Online Meditation & Manifestation Courses USA",
    template: "%s | SamaChitta",
  },
  description:
    "Transform your inner world with online meditation courses, guided mindfulness programs, and 1-on-1 manifestation coaching for clients across the United States.",
  keywords: [
    "Online Meditation Courses",
    "Manifestation Courses",
    "Guided Meditation Online",
    "Meditation for Beginners",
    "Manifestation Coaching",
    "Mindfulness Classes Online",
    "Personal Growth Courses",
    "Online Meditation Teacher",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "SamaChitta",
    title: "SamaChitta | Online Meditation & Manifestation Courses USA",
    description:
      "Explore self-paced meditation courses, guided practices, and 1-on-1 coaching for daily calm and clarity.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "SamaChitta — Online Meditation & Manifestation Courses",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "SamaChitta | Meditation & Manifestation",
    description:
      "Online meditation courses, guided audio practices, and manifestation coaching across the United States.",
    images: ["/opengraph-image"],
  },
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
    <html lang="en-US" className={`${playfair.variable} ${jakarta.variable}`}>
      <body>{children}</body>
    </html>
  );
}
