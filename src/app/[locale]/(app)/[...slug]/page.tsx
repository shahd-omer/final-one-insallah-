import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { getNavigationItem } from "@/config/navigation";
import { isLocale, type Locale } from "@/i18n/routing";

export const instant = false;

type PlaceholderPageProps = {
  params: Promise<{ locale: string; slug: string[] }>;
};

export default async function PlaceholderPage({
  params,
}: PlaceholderPageProps) {
  const { locale: routeLocale, slug } = await params;

  if (!isLocale(routeLocale)) {
    notFound();
  }

  const locale: Locale = routeLocale;
  const item = getNavigationItem(`/${slug.join("/")}`);

  if (!item) {
    notFound();
  }

  setRequestLocale(locale);
  const t = await getTranslations("navigation");

  return (
    <PagePlaceholder
      title={t(`items.${item.id}.label`)}
      description={t(`items.${item.id}.description`)}
      statusLabel={t("placeholder.title")}
      statusDescription={t("placeholder.description")}
    />
  );
}
