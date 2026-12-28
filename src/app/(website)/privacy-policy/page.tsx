import { pageMetadata } from "@/lib/seo/metadata";
import { GOOGLE_OAUTH_SCOPE_REQUIREMENTS } from "@/lib/google/scopes";
import siteContact from "@/data/site-contact.json";
import LegalPageLayout, { type LegalSection } from "./LegalPageLayout";

export const metadata = pageMetadata("/privacy-policy");

const SECTIONS: LegalSection[] = [
  {
    title: "Introduction and scope",
    icon: "data",
    paragraphs: [
      "This Privacy Policy explains how SamaChitta handles information when you visit samachitta.com, create an account, use courses and free resources, complete a wellness self-reflection, book a session, or contact us. It covers the website and related online services.",
      "SamaChitta provides wellness education and coaching services. The mental wellness assessment is for self-reflection and is not a clinical diagnosis or a substitute for professional healthcare.",
    ],
  },
  {
    title: "Personal information we collect",
    icon: "data",
    paragraphs: ["Depending on the feature you use, information may include:"],
    items: [
      "Account and profile details: name, email address, password hash, phone number, date of birth, gender, country, timezone, currency, and account/service status.",
      "Service activity: course enrollments and lesson progress; bookings, scheduling details and notes; coach assignments and session notes; messages with a coach or administrator; assessment answers, scores and result categories.",
      "Transactions: order amount, currency, payment status, and payment-provider transaction identifiers. The application database does not contain full payment-card numbers.",
      "Forms and communications: contact-form messages, newsletter or lead-magnet details such as name, email, phone, country and service interest, plus any information you include in a message.",
      "Website activity: resource views, downloads and likes; pages and clicks; browser/device category, operating system, referrer and campaign parameters. The WhatsApp/email click logger also records the request IP address, browser user-agent and page URL.",
    ],
  },
  {
    title: "Google OAuth and Google user data",
    icon: "security",
    paragraphs: [
      "Customers do not sign in to SamaChitta with Google, and the website does not request access to a visitor’s personal Google account. Google OAuth is used server-side by the site operator to connect Google services used by the website and its administration tools.",
      "Depending on the enabled integration, the connected Google account may provide Drive file content and metadata, storage-quota and account display-name/email details; Calendar event details needed to create or manage session invitations; and read-only Search Console, Analytics and Tag Manager reporting/configuration data. Calendar invitations include the attendee email address and appointment details.",
      "Google API credentials are configured on the server. The refresh token is supplied through deployment environment configuration rather than stored in the application database; access tokens are obtained at runtime. The application does not expose these credentials to website visitors.",
    ],
  },
  {
    title: "How we use information",
    icon: "usage",
    paragraphs: ["We use information to:"],
    items: [
      "Create and manage accounts, authenticate users, provide courses and resources, and save learning progress.",
      "Arrange coaching or other booked sessions, create or update calendar/Google Meet invitations, and send service-related communications.",
      "Provide self-reflection assessment results, manage coach relationships and messaging, and maintain resource interaction records.",
      "Process payments through the configured payment provider, maintain order records, respond to inquiries, and administer newsletter or lead requests.",
      "Understand site performance and improve the service using first-party analytics and, only after analytics consent, configured Google Analytics/Tag Manager integrations.",
      "Operate Google integrations and display service reports to authorized administrators. Google API data is not used to serve advertising.",
    ],
  },
  {
    title: "Google API scopes and permissions",
    icon: "security",
    paragraphs: [
      "The server application currently has no Google OAuth consent screen or callback flow that requests scopes in code. Its refresh token is provisioned separately. The scopes below describe the access required by the current API calls; they are not confirmation of the scopes actually granted to the configured token. The actual grant must be checked in Google’s OAuth tools and kept no broader than the features in use.",
    ],
    items: GOOGLE_OAUTH_SCOPE_REQUIREMENTS.map(
      ({ service, scope, purpose }) => `${service}: ${scope} — ${purpose}`,
    ),
    links: [
      {
        label: "Google API Services User Data Policy",
        href: "https://developers.google.com/terms/api-services-user-data-policy",
      },
    ],
  },
  {
    title: "Google Drive integration",
    icon: "data",
    paragraphs: [
      "Google Drive stores website media such as blog/course images and free-resource files. The server reads these files to render or stream media and administrators can upload or remove managed files. Published free-resource media is delivered through the website according to its publication/download settings.",
      "The blog-image upload integration grants public reader access to those uploaded image files so they can render publicly. Other Drive content is served through application routes; access to a resource follows its publication status. Do not upload private or confidential material as public website media.",
      "The current Drive API operations use a broad Drive scope for searching, reading, uploading, deleting and managing permissions, including configured/existing Drive file IDs. A narrower drive.file grant should be adopted only after confirming it can access every managed asset without breaking existing media.",
    ],
  },
  {
    title: "Storage, protection and encryption",
    icon: "security",
    paragraphs: [
      "Account and service records are stored in the PostgreSQL database configured for the deployment. Passwords are stored as bcrypt hashes, not as plain-text passwords. The application uses signed, seven-day authentication cookies marked HttpOnly and SameSite=Lax; cookies are marked Secure in production. Application routes apply account-role checks to restricted features.",
      "The live site uses HTTPS, and connections to Google APIs use HTTPS. The database, email and hosting providers are selected through deployment configuration. Their data-center locations and encryption-at-rest controls depend on those providers; this policy does not make an unverified encryption-at-rest or certification claim.",
    ],
  },
  {
    title: "Cookies, analytics and tracking",
    icon: "usage",
    paragraphs: [
      "Essential cookies support sign-in, guest assessment/resource activity and remembering resource interactions. The authentication cookie lasts seven days; the anonymous resource-visitor cookie may last up to one year. Analytics consent and first-party visitor/session identifiers are stored in browser local storage, not in an analytics-consent cookie.",
      "The analytics banner lets you accept or decline analytics. First-party activity tracking and Google Analytics/Tag Manager scripts run only after consent; configured tags may use their own cookies or similar technologies. The first-party tracker records page and click events with the browser/device and campaign details described above. Analytics scripts are suppressed on admin, dashboard and coach pages, while first-party activity tracking excludes admin pages.",
      "You can decline analytics in the banner. To change a saved choice, clear SamaChitta site data in your browser; the website currently does not provide a separate analytics-preferences screen.",
    ],
  },
  {
    title: "Third-party service providers",
    icon: "usage",
    paragraphs: [
      "SamaChitta uses providers to operate requested features. Depending on your use of the site, relevant information may be processed by Google (Drive, Calendar/Meet, Search Console, Analytics and Tag Manager), Razorpay for payment processing, Ably for real-time delivery of coach messages/notifications, and the SMTP email provider configured for transactional or requested email.",
      "Embedded or linked third-party media, including YouTube and social-network content, may send technical information to those services when loaded or opened. The hosting and PostgreSQL providers are selected by the site operator through deployment configuration.",
    ],
  },
  {
    title: "Data sharing and disclosure",
    icon: "usage",
    paragraphs: [
      "We share information with service providers only as needed to run the requested feature, with assigned coaches/admins when needed to deliver a service, with calendar invite attendees as part of a booking, or when disclosure is required by law or needed to protect rights and safety. Coach notes and messages are not public website content.",
      "SamaChitta does not sell or rent personal information. Providers process information under their own terms and privacy notices; they may receive only the information needed for the service they provide.",
    ],
  },
  {
    title: "Data retention and deletion",
    icon: "data",
    paragraphs: [
      "We keep information while it is needed to provide an account or service, respond to requests, maintain security and resolve disputes. Transaction and accounting records may need to be retained for legal, tax or bookkeeping requirements. Contact, newsletter, analytics and activity records are retained only as needed for their stated purposes; actual deletion timing can depend on operational backups and provider retention settings.",
      "The application does not currently offer a self-service account-deletion control or publish fixed retention periods for each record type. Contact us to request deletion; we will review the request and delete or de-identify information where appropriate, subject to legal and operational obligations.",
    ],
  },
  {
    title: "Your privacy rights",
    icon: "security",
    paragraphs: [
      "Depending on where you live, you may have rights to request access to, correction of, deletion of, or a copy of your personal information, or to object to/restrict certain processing. You may also withdraw analytics consent or ask us to stop optional communications. Contact us at the address below; we may need to verify your identity before acting.",
    ],
  },
  {
    title: "Account deletion and Google access revocation",
    icon: "security",
    paragraphs: [
      "To close your SamaChitta account or request deletion, email us from the account address and identify the account. We will confirm the request and explain any information that must be retained.",
      "Customer accounts are not connected to Google, so customers have no Google access grant to revoke for this website. The site operator can revoke the connected Google application from the Google account’s third-party access settings and remove/replace the server-side refresh token. Revoking that token may stop Drive, Calendar and reporting features until an authorized administrator reconnects them.",
    ],
  },
  {
    title: "International data transfers",
    icon: "data",
    paragraphs: [
      "SamaChitta serves clients worldwide. Information may be processed in countries where the site operator, hosting/database provider, email provider or other service providers operate. Those locations and applicable transfer safeguards depend on deployment settings, provider terms and local law. Contact us for information about a specific transfer.",
    ],
  },
  {
    title: "Children’s privacy",
    icon: "security",
    paragraphs: [
      "The registration form asks for date of birth, but the application does not implement an age-verification or parental-consent workflow. The service is not designed as a child-directed service. If you believe a child has provided personal information, contact us so we can review the account and take appropriate steps.",
    ],
  },
  {
    title: "Google API Services User Data Policy and Limited Use",
    icon: "security",
    paragraphs: [
      "Our use and transfer of information received from Google APIs follows the Google API Services User Data Policy, including its Limited Use requirements. Google API data is used only to provide or administer the relevant integration and is not sold, used for advertising, or shared except as necessary to provide the feature, with your consent, for security/legal reasons, or as otherwise permitted by that policy.",
    ],
    links: [
      {
        label: "Read Google’s Limited Use requirements",
        href: "https://developers.google.com/terms/api-services-user-data-policy#limited-use",
      },
    ],
  },
  {
    title: "Policy updates and official contact",
    icon: "security",
    paragraphs: [
      "We may update this policy when our services or data practices change. The effective date below identifies the latest version; material changes will be communicated through the website or other appropriate means.",
      `Effective date: December 28, 2026. Contact SamaChitta at ${siteContact.email} or ${siteContact.phone}.`,
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPageLayout
      eyebrow="Legal & Privacy"
      title="Privacy Policy"
      subtitle="A clear explanation of the information SamaChitta uses to provide wellness education, coaching and website features."
      lastUpdated="December 28, 2026"
      contactEmail={siteContact.email}
      sections={SECTIONS}
    />
  );
}
