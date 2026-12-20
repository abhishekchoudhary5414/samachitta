import { pageMetadata } from "@/lib/seo/metadata";
import Breadcrumb from "@/components/common/Breadcrumb";
import ContactSection from "@/components/ContactSection/ContactSection";

export const metadata = pageMetadata("/contact");

export default function ContactPage() {
  return (
    <>
      <ContactSection />
    </>
  );
}
