"use client";

import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import type { Branch } from "../types/branch";
import type { BranchStockTransfer } from "../types/branch-inventory";

type BranchStockTransferHistoryProps = {
  token: string | null;
  sourceBranchId?: string;
  branches: Branch[];
  records: BranchStockTransfer[];
  canCreate: boolean;
  canManage: boolean;
  onRecordsChange: (records: BranchStockTransfer[]) => void;
};

export function BranchStockTransferHistory({
  records,
}: BranchStockTransferHistoryProps) {
  const t = useTranslations("branchInventory.transferHistory");

  if (records.length === 0) {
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

  return (
    <Card className="gap-0 overflow-hidden p-0">
      <table className="w-full text-start text-sm">
        <thead className="bg-muted/40">
          <tr className="border-b border-border">
            <th className="px-5 py-3.5 text-start font-medium">{t("table.source")}</th>
            <th className="px-5 py-3.5 text-start font-medium">{t("table.target")}</th>
            <th className="px-5 py-3.5 text-start font-medium">{t("table.targetType")}</th>
            <th className="px-5 py-3.5 text-start font-medium">{t("table.stock")}</th>
            <th className="px-5 py-3.5 text-start font-medium">{t("table.quantity")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {records.map((record) => (
            <tr key={record._id}>
              <td className="px-5 py-4">{record.source.name}</td>
              <td className="px-5 py-4">{record.target.name}</td>
              <td className="px-5 py-4">{t(`targetType.${record.targetType}`)}</td>
              <td className="px-5 py-4">{record.stockId.productName ?? record.stockId.serialNumber ?? record.stockId._id}</td>
              <td className="px-5 py-4 tabular-nums">{record.quantity}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
