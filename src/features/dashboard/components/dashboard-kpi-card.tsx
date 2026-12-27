import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatPercentage } from "@/lib/format";
import type { Locale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

type DashboardKpiCardProps = {
  title: string;
  value: string;
  comparison?: number;
  comparisonLabel?: string;
  icon: LucideIcon;
  locale: Locale;
};

export function DashboardKpiCard({
  title,
  value,
  comparison,
  comparisonLabel,
  icon: Icon,
  locale,
}: DashboardKpiCardProps) {
  const isPositive = (comparison ?? 0) >= 0;

  return (
    <Card className="gap-3 p-4">
      <CardContent className="p-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-muted-foreground">
              {title}
            </p>
            <p className="mt-2 font-mono text-xl font-semibold tracking-tight text-foreground tabular-nums sm:text-2xl">
              {value}
            </p>
          </div>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground">
            <Icon aria-hidden="true" className="size-4" />
          </span>
        </div>
        {comparison !== undefined && comparisonLabel && (
          <div className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs">
            <span
              className={cn(
                "inline-flex items-center gap-0.5 font-mono font-semibold tabular-nums",
                isPositive ? "text-success" : "text-destructive",
              )}
            >
              {isPositive ? (
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              ) : (
                <ArrowDownRight aria-hidden="true" className="size-3.5" />
              )}
              {formatPercentage(Math.abs(comparison), locale)}
            </span>
            <span className="text-muted-foreground">{comparisonLabel}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
