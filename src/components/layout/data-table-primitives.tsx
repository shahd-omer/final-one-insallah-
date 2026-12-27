import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type StatusTone =
  | "neutral"
  | "success"
  | "warning"
  | "destructive"
  | "info";

const statusToneClasses: Record<StatusTone, string> = {
  neutral:
    "border-border bg-muted/60 text-foreground dark:bg-muted/40 dark:text-foreground",
  success:
    "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  warning:
    "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  destructive:
    "border-destructive/25 bg-destructive/10 text-destructive dark:text-red-300",
  info:
    "border-info/25 bg-info/10 text-info dark:text-sky-300",
};

type StatusLabelProps = {
  tone?: StatusTone;
  children: ReactNode;
  className?: string;
};

/**
 * Crisp rectangular bordered status tag (no rounded-full pill clutter).
 */
export function StatusLabel({
  tone = "neutral",
  children,
  className,
}: StatusLabelProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium leading-4",
        statusToneClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export type InlineAlertTone = "success" | "error" | "warning" | "info";

const inlineAlertToneClasses: Record<InlineAlertTone, string> = {
  success:
    "border-emerald-500/25 bg-emerald-500/8 text-emerald-800 dark:text-emerald-300",
  error:
    "border-destructive/30 bg-destructive/8 text-destructive dark:text-red-300",
  warning:
    "border-amber-500/30 bg-amber-500/8 text-amber-800 dark:text-amber-300",
  info:
    "border-info/25 bg-info/8 text-info dark:text-sky-300",
};

type InlineAlertProps = {
  tone?: InlineAlertTone;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
};

/**
 * Consistent hairline-bordered inline feedback banner for module pages.
 */
export function InlineAlert({
  tone = "info",
  children,
  action,
  className,
}: InlineAlertProps) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 rounded-md border px-3.5 py-2.5 text-xs font-medium leading-5 sm:text-[13px]",
        inlineAlertToneClasses[tone],
        className,
      )}
    >
      <div className="min-w-0 flex-1">{children}</div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

type TableToolbarProps = {
  children: ReactNode;
  className?: string;
};

export function TableToolbar({ children, className }: TableToolbarProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-b border-border px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between",
        className,
      )}
    >
      {children}
    </div>
  );
}

type TableEmptyStateProps = {
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
};

export function TableEmptyState({
  icon,
  title,
  description,
  action,
  className,
}: TableEmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center px-6 py-12 text-center",
        className,
      )}
    >
      {icon && (
        <div className="mb-3 flex size-10 items-center justify-center rounded-lg border border-border bg-muted/50 text-muted-foreground [&_svg]:size-5">
          {icon}
        </div>
      )}
      <p className="text-sm font-medium text-foreground">{title}</p>
      {description && (
        <p className="mt-1 max-w-md text-xs text-muted-foreground">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

type TablePaginationProps = {
  summary: ReactNode;
  pageLabel: ReactNode;
  previousLabel: string;
  nextLabel: string;
  canPrevious: boolean;
  canNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
  className?: string;
};

export function TablePagination({
  summary,
  pageLabel,
  previousLabel,
  nextLabel,
  canPrevious,
  canNext,
  onPrevious,
  onNext,
  className,
}: TablePaginationProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2.5 border-t border-border px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <p className="text-xs text-muted-foreground tabular-nums">{summary}</p>
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-foreground tabular-nums">
          {pageLabel}
        </span>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onPrevious}
            disabled={!canPrevious}
            className="h-8 gap-1 px-2.5 text-xs"
          >
            <ChevronLeft aria-hidden="true" className="size-3.5 rtl:rotate-180" />
            {previousLabel}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onNext}
            disabled={!canNext}
            className="h-8 gap-1 px-2.5 text-xs"
          >
            {nextLabel}
            <ChevronRight aria-hidden="true" className="size-3.5 rtl:rotate-180" />
          </Button>
        </div>
      </div>
    </div>
  );
}
