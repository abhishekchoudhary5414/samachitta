import type { Metadata } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo/config";
import { isValidGoogleSiteVerification } from "@/lib/analytics/analyticsConfig";
import siteContact from "@/data/site-contact.json";
import JsonLd from "@/components/seo/JsonLd";
import ConsentAwareTagManager from "@/components/analytics/ConsentAwareTagManager";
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

const googleSiteVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim();
const bingSiteVerification = process.env.BING_SITE_VERIFICATION?.trim();
const verification = {
  ...(isValidGoogleSiteVerification(googleSiteVerification)
    ? { google: googleSiteVerification }
    : {}),
  ...(bingSiteVerification && /^[A-Fa-f0-9]{32}$/.test(bingSiteVerification)
    ? { other: { "msvalidate.01": bingSiteVerification } }
    : {}),
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: "SamaChitta | Manage Stress with Meditation & Mindfulness",
    template: "%s | SamaChitta",
  },
  description: SITE_DESCRIPTION,
  icons: {
    apple: [
      {
        url: "/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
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
    url: `${SITE_URL}/`,
    siteName: SITE_NAME,
    title: "SamaChitta | Manage Stress with Calm Practices",
    description: SITE_DESCRIPTION,
    images: [
      {
        url: `${SITE_URL}/images/og-image.png`,
        width: 1200,
        height: 630,
        alt: "SamaChitta — Online Meditation & Manifestation Courses",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "SamaChitta | Meditation & Wellness",
    description: SITE_DESCRIPTION,
    images: [`${SITE_URL}/images/og-image.png`],
  },
  robots: {
    index: true,
    follow: true,
  },
  ...(Object.keys(verification).length ? { verification } : {}),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-US" className={`${playfair.variable} ${jakarta.variable}`}>
      <body>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "Organization",
                "@id": `${SITE_URL}/#organization`,
                name: SITE_NAME,
                url: `${SITE_URL}/`,
                description: SITE_DESCRIPTION,
                logo: {
                  "@type": "ImageObject",
                  url: `${SITE_URL}/logo/logo.png`,
                },
                sameAs: Object.values(siteContact.socialLinks),
                areaServed:
                  "Online services for learners in supported locations",
                knowsAbout: [
                  "Meditation",
                  "Mindfulness",
                  "Manifestation",
                  "Breathwork",
                  "Online wellness education",
                ],
              },
              {
                "@type": "WebSite",
                "@id": `${SITE_URL}/#website`,
                name: SITE_NAME,
                alternateName: "Sama Chitta",
                url: `${SITE_URL}/`,
                publisher: { "@id": `${SITE_URL}/#organization` },
                inLanguage: "en-US",
              },
            ],
          }}
        />
        <ConsentAwareTagManager />
        {children}
      </body>
    </html>
  );
}
