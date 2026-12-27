"use client";

import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import type { Branch } from "../types/branch";

type BranchSuppliesHistoryProps = {
  branches: Branch[];
  canManage: boolean;
  token: string | null;
  refreshKey: number;
};

export function BranchSuppliesHistory({
  branches: _branches,
  canManage: _canManage,
  token: _token,
  refreshKey: _refreshKey,
}: BranchSuppliesHistoryProps) {
  const t = useTranslations("branchManagement.supplies");

  return (
    <Card className="flex min-h-64 flex-col items-center justify-center px-6 py-10 text-center">
      <h2 className="text-base font-semibold">{t("empty.title")}</h2>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        {t("empty.description")}
      </p>
    </Card>
  );
}
