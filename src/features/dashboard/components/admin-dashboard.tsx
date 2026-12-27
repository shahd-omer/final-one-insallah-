"use client";

import {
  Banknote,
  Boxes,
  CalendarDays,
  ReceiptText,
  Store,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  formatCurrency,
  formatDate,
  formatDateKey,
  formatNumber,
} from "@/lib/format";
import type { Locale } from "@/i18n/routing";
import { getDashboardData } from "../services/dashboard-service";
import type { DashboardDateRange } from "../types/dashboard";
import { DashboardKpiCard } from "./dashboard-kpi-card";
import {
  BranchPerformance,
  InventorySummary,
  RecentActivity,
  TopProducts,
} from "./dashboard-sections";
import { SalesTrendChart } from "./sales-trend-chart";

type AdminDashboardProps = {
  locale: Locale;
};

const dateRanges: DashboardDateRange[] = [
  "today",
  "last7Days",
  "last30Days",
  "thisMonth",
];

function isDashboardDateRange(value: string): value is DashboardDateRange {
  return dateRanges.some((range) => range === value);
}

export function AdminDashboard({
  locale,
}: AdminDashboardProps) {
  const [range, setRange] = useState<DashboardDateRange>("last7Days");
  const [referenceDate, setReferenceDate] = useState("2026-11-13");
  const [currentDateLabel, setCurrentDateLabel] = useState<string | null>(null);
  const t = useTranslations("dashboard");
  const profile = useTranslations("profile");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const now = new Date();
      setReferenceDate(formatDateKey(now));
      setCurrentDateLabel(formatDate(now, locale, { dateStyle: "full" }));
    }, 0);

    return () => window.clearTimeout(timer);
  }, [locale]);

  const data = getDashboardData(
    range,
    new Date(`${referenceDate}T12:00:00.000Z`),
  );
  const salesChange =
    ((data.sales - data.previousSales) / data.previousSales) * 100;
  const receiptsChange =
    ((data.receipts - data.previousReceipts) / data.previousReceipts) * 100;
  const currencyLocale = locale;

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("welcome", { name: profile("name") })}
        description={t("overviewDescription")}
        meta={
          <span
            aria-label={t("todayLabel")}
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
          >
            <CalendarDays aria-hidden="true" className="size-3.5" />
            {currentDateLabel ?? (
              <span
                aria-hidden="true"
                className="inline-block h-3.5 w-36 animate-pulse rounded bg-muted"
              />
            )}
          </span>
        }
        actions={
          <label className="inline-flex h-9 items-center gap-2 rounded-md border border-input bg-card px-3 text-xs transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30">
            <span className="shrink-0 text-muted-foreground">
              {t("dateRange.label")}
            </span>
            <select
              value={range}
              onChange={(event) => {
                const nextRange = event.currentTarget.value;
                if (isDashboardDateRange(nextRange)) {
                  setRange(nextRange);
                }
              }}
              aria-label={t("dateRange.label")}
              className="h-full min-w-0 cursor-pointer bg-transparent text-xs font-medium text-foreground outline-none"
            >
              {dateRanges.map((dateRange) => (
                <option key={dateRange} value={dateRange}>
                  {t(`dateRange.options.${dateRange}`)}
                </option>
              ))}
            </select>
          </label>
        }
      />

      <section aria-label={t("kpis.sectionLabel")} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardKpiCard
          title={t("kpis.sales")}
          value={formatCurrency(data.sales, currencyLocale)}
          comparison={salesChange}
          comparisonLabel={t("kpis.vsPrevious")}
          icon={Banknote}
          locale={currencyLocale}
        />
        <DashboardKpiCard
          title={t("kpis.receipts")}
          value={formatNumber(data.receipts, currencyLocale)}
          comparison={receiptsChange}
          comparisonLabel={t("kpis.vsPrevious")}
          icon={ReceiptText}
          locale={currencyLocale}
        />
        <DashboardKpiCard
          title={t("kpis.branches")}
          value={formatNumber(data.branchCount, currencyLocale)}
          icon={Store}
          locale={currencyLocale}
        />
        <DashboardKpiCard
          title={t("kpis.products")}
          value={formatNumber(data.productCount, currencyLocale)}
          icon={Boxes}
          locale={currencyLocale}
        />
      </section>

      <section className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(20rem,1fr)]">
        <Card className="min-w-0">
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div className="space-y-1">
              <CardTitle>{t("chart.title")}</CardTitle>
              <CardDescription>{t("chart.description")}</CardDescription>
            </div>
            <span className="shrink-0 text-xs font-medium text-muted-foreground">
              {t(`dateRange.options.${range}`)}
            </span>
          </CardHeader>
          <CardContent className="min-w-0 p-0 pt-2">
            <SalesTrendChart data={data.trend} locale={currencyLocale} />
          </CardContent>
        </Card>
        <BranchPerformance branches={data.branches} locale={currencyLocale} />
      </section>

      <section className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(19rem,1fr)]">
        <TopProducts products={data.topProducts} locale={currencyLocale} />
        <InventorySummary inventory={data.inventory} locale={currencyLocale} />
      </section>

      <section aria-label={t("activity.title")}>
        <RecentActivity activities={data.activities} locale={currencyLocale} />
      </section>
    </div>
  );
}
