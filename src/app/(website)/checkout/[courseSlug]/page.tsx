import LegacyCheckoutRedirect from "./LegacyCheckoutRedirect";

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  return <LegacyCheckoutRedirect courseSlug={courseSlug} />;
}
