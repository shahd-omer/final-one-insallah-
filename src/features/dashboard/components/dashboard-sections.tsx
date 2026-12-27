import {
  ArrowDownLeft,
  ArrowLeftRight,
  CircleDollarSign,
  PackagePlus,
  ShoppingBag,
  UserRoundPlus,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import type { Locale } from "@/i18n/routing";
import type {
  ActivityEvent,
  BranchPerformance as BranchData,
  InventoryOverview,
  TopProduct,
} from "../types/dashboard";

const eventIcons = {
  sale: CircleDollarSign,
  product: PackagePlus,
  transfer: ArrowLeftRight,
  employee: UserRoundPlus,
  supplier: ArrowDownLeft,
} as const;

type BranchPerformanceProps = {
  branches: BranchData[];
  locale: Locale;
};

export function BranchPerformance({ branches, locale }: BranchPerformanceProps) {
  const t = useTranslations("dashboard");

  return (
    <Card className="h-full min-w-0">
      <CardHeader>
        <CardTitle>{t("branchPerformance.title")}</CardTitle>
        <CardDescription>{t("branchPerformance.description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {branches.map((branch) => (
          <div key={branch.id} className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {t(`branchNames.${branch.id}`)}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {t("branchPerformance.receipts", { count: branch.receipts })}
                </p>
              </div>
              <div className="shrink-0 text-end">
                <p className="font-mono text-sm font-semibold tabular-nums">
                  {formatCurrency(branch.sales, locale)}
                </p>
                <p className="font-mono text-xs text-muted-foreground tabular-nums">
                  {formatNumber(branch.share, locale, {
                    style: "percent",
                    maximumFractionDigits: 0,
                  })}
                </p>
              </div>
            </div>
            <div
              className="h-1.5 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-label={t("branchPerformance.contribution", {
                branch: t(`branchNames.${branch.id}`),
              })}
              aria-valuenow={Math.round(branch.share * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-primary transition-[width]"
                style={{ width: `${branch.share * 100}%` }}
              />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

type TopProductsProps = {
  products: TopProduct[];
  locale: Locale;
};

export function TopProducts({ products, locale }: TopProductsProps) {
  const t = useTranslations("dashboard");

  return (
    <Card className="h-full min-w-0">
      <CardHeader>
        <CardTitle>{t("topProducts.title")}</CardTitle>
        <CardDescription>{t("topProducts.description")}</CardDescription>
      </CardHeader>
      <CardContent className="-mx-5 overflow-x-auto px-0 pb-0">
        <table className="w-full min-w-[32rem] text-start text-sm">
          <thead>
            <tr className="border-y border-border bg-muted/40 text-xs font-medium text-muted-foreground">
              <th className="px-5 py-2.5 text-start font-medium">{t("topProducts.product")}</th>
              <th data-column-align="center" className="px-3.5 py-2.5 font-medium">{t("topProducts.sku")}</th>
              <th data-column-align="center" className="px-3.5 py-2.5 font-medium">{t("topProducts.quantity")}</th>
              <th data-column-align="center" className="px-5 py-2.5 font-medium">{t("topProducts.sales")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {products.map((product) => (
              <tr key={product.id} className="transition-colors hover:bg-muted/30">
                <th scope="row" className="px-5 py-2.5 text-start font-medium text-foreground">
                  {t(`productNames.${product.id}`)}
                </th>
                <td data-column-align="center" className="px-3.5 py-2.5 font-mono text-xs text-muted-foreground">
                  {product.sku}
                </td>
                <td data-column-align="center" className="px-3.5 py-2.5 font-mono tabular-nums">
                  {formatNumber(product.quantity, locale)}
                </td>
                <td data-column-align="center" className="px-5 py-2.5 font-mono font-medium tabular-nums">
                  {formatCurrency(product.sales, locale)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}

type RecentActivityProps = {
  activities: ActivityEvent[];
  locale: Locale;
};

export function RecentActivity({ activities, locale }: RecentActivityProps) {
  const t = useTranslations("dashboard");
  const dateOptions: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  };

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{t("activity.title")}</CardTitle>
        <CardDescription>{t("activity.description")}</CardDescription>
      </CardHeader>
      <CardContent className="divide-y divide-border/70 p-0">
        {activities.map((activity) => {
          const Icon = eventIcons[activity.kind];

          return (
            <div key={activity.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground">
                <Icon aria-hidden="true" className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-medium text-foreground">
                    {t(`activities.${activity.id}.title`)}
                  </p>
                  <time
                    dateTime={activity.date}
                    className="font-mono text-xs text-muted-foreground tabular-nums"
                  >
                    {formatDate(activity.date, locale, dateOptions)}
                  </time>
                </div>
                <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                  {t(`activities.${activity.id}.description`)}
                </p>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

type InventorySummaryProps = {
  inventory: InventoryOverview;
  locale: Locale;
};

export function InventorySummary({ inventory, locale }: InventorySummaryProps) {
  const t = useTranslations("dashboard");
  const statuses = [
    { key: "inStock" as const, count: inventory.inStock, color: "bg-success" },
    { key: "lowStock" as const, count: inventory.lowStock, color: "bg-warning" },
    { key: "outOfStock" as const, count: inventory.outOfStock, color: "bg-destructive" },
  ];

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{t("inventory.title")}</CardTitle>
        <CardDescription>{t("inventory.description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {formatNumber(inventory.totalItems, locale)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {t("inventory.totalItems")}
            </p>
          </div>
          <Badge variant="outline" className="font-mono tabular-nums">
            <ShoppingBag aria-hidden="true" />
            {formatNumber(inventory.totalProducts, locale)} {t("inventory.products")}
          </Badge>
        </div>
        <div
          className="flex h-2 overflow-hidden rounded-full bg-muted"
          role="img"
          aria-label={t("inventory.distribution")}
        >
          {statuses.map((status) => (
            <div
              key={status.key}
              className={status.color}
              style={{ width: `${(status.count / inventory.totalProducts) * 100}%` }}
            />
          ))}
        </div>
        <ul className="space-y-2.5">
          {statuses.map((status) => (
            <li key={status.key} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-xs text-muted-foreground sm:text-sm">
                <span className={`size-2 rounded-sm ${status.color}`} />
                {t(`inventory.${status.key}`)}
              </span>
              <span className="font-mono text-sm font-medium text-foreground tabular-nums">
                {formatNumber(status.count, locale)}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
