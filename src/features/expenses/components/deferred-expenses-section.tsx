"use client";

import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";

type DeferredExpensesSectionProps = {
  canManage: boolean;
};

export function DeferredExpensesSection({
  canManage: _canManage,
}: DeferredExpensesSectionProps) {
  const t = useTranslations("expenses.deferred");

  return (
    <Card className="gap-3 p-6 text-center">
      <p role="status" className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
        {t("localOnlyNotice")}
      </p>
      <div className="flex min-h-48 flex-col items-center justify-center px-4 py-8">
        <h2 className="text-base font-semibold">{t("empty.title")}</h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          {t("empty.description")}
        </p>
      </div>
    </Card>
  );
}
