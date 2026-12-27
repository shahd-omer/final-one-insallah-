"use client";

import { Eye, Printer, ReceiptText } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusLabel, TableEmptyState } from "@/components/layout/data-table-primitives";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Locale } from "@/i18n/routing";
import type { CashierReceipt } from "../types/cashier-dashboard";
import {
  getReceiptPaymentTranslationKey,
  getReceiptStatusTranslationKey,
} from "../utils/receipt-labels";

type CashierReceiptsTableProps = {
  receipts: CashierReceipt[];
  total: number;
  page: number;
  totalPages: number;
  loadState: "loading" | "ready" | "error";
  error: string;
  printingReceiptId: string | null;
  locale: Locale;
  onView: (receipt: CashierReceipt) => void;
  onPrint: (receipt: CashierReceipt) => void;
  onRetry: () => void;
  onPageChange: (page: number) => void;
};

export function CashierReceiptsTable({
  receipts,
  total,
  page,
  totalPages,
  loadState,
  error,
  printingReceiptId,
  locale,
  onView,
  onPrint,
  onRetry,
  onPageChange,
}: CashierReceiptsTableProps) {
  const t = useTranslations("cashierDashboard");
  const unavailable = t("receipts.notAvailable");

  return (
    <Card className="gap-0 overflow-hidden p-0">
      <CardHeader className="border-b border-border px-4 py-3.5">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <CardTitle className="text-sm font-semibold">{t("receipts.title")}</CardTitle>
            <CardDescription className="text-xs">{t("receipts.description")}</CardDescription>
          </div>
          <span className="text-xs font-medium text-muted-foreground tabular-nums">
            {t("receipts.count", { count: total })}
          </span>
        </div>
      </CardHeader>

      {loadState === "loading" ? (
        <div className="flex min-h-48 items-center justify-center px-6 py-10">
          <p role="status" className="text-sm text-muted-foreground">
            {t("receipts.loading")}
          </p>
        </div>
      ) : loadState === "error" ? (
        <div className="flex min-h-48 flex-col items-center justify-center gap-3 px-6 py-10 text-center">
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            {t("actions.retry")}
          </Button>
        </div>
      ) : receipts.length > 0 ? (
        <CardContent className="p-0">
          <div className="overflow-x-auto">
          <table className="min-w-[820px] w-full table-fixed text-start text-sm">
            <thead className="bg-muted/40">
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th scope="col" data-column-align="center" className="w-[18%] px-4 py-2.5 font-medium">
                  {t("receipts.reference")}
                </th>
                <th scope="col" data-column-align="center" className="w-[12%] px-4 py-2.5 font-medium">
                  {t("receipts.time")}
                </th>
                <th scope="col" data-column-align="center" className="w-[16%] px-4 py-2.5 font-medium">
                  {t("receipts.amount")}
                </th>
                <th scope="col" className="w-[14%] px-4 py-2.5 text-start font-medium">
                  {t("receipts.paymentMethod")}
                </th>
                <th scope="col" className="w-[14%] px-4 py-2.5 text-start font-medium">
                  {t("receipts.status")}
                </th>
                <th scope="col" className="w-[16%] px-4 py-2.5 text-start font-medium">
                  {t("receipts.employee")}
                </th>
                <th scope="col" data-column-align="actions" className="w-[10%] px-3 py-2.5 font-medium">
                  {t("receipts.actions")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {receipts.map((receipt) => (
                <tr
                  key={receipt._id}
                  className="transition-colors hover:bg-muted/35"
                >
                  <th scope="row" dir="ltr" data-column-align="center" className="px-4 py-2.5 font-mono text-xs font-medium text-foreground">
                    {receipt.referenceNumber}
                  </th>
                  <td dir="ltr" data-column-align="center" className="px-4 py-2.5 text-xs text-muted-foreground tabular-nums">
                    {formatDate(receipt.timestamp, locale, {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                  <td dir="ltr" data-column-align="center" className="px-4 py-2.5 font-mono text-xs font-medium tabular-nums">
                    {formatCurrency(receipt.totalAmount, locale)}
                  </td>
                  <td className="px-4 py-2.5 text-xs">
                    {(() => {
                      const key = getReceiptPaymentTranslationKey(
                        receipt.paymentMethod,
                      );
                      return key ? t(key) : receipt.paymentMethod;
                    })()}
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusLabel
                      tone={receipt.status === "completed" ? "success" : "neutral"}
                    >
                      {(() => {
                        const key = getReceiptStatusTranslationKey(
                          receipt.status,
                        );
                        return key ? t(key) : receipt.status;
                      })()}
                    </StatusLabel>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">
                    {receipt.employeeId ?? receipt.salesmanName ?? unavailable}
                  </td>
                  <td data-column-align="actions" className="px-2 py-2">
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        aria-label={t("receipts.viewNamed", {
                          reference: receipt.referenceNumber,
                        })}
                        title={t("receipts.view")}
                        onClick={() => onView(receipt)}
                      >
                        <Eye aria-hidden="true" className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        aria-label={t("receipts.printNamed", {
                          reference: receipt.referenceNumber,
                        })}
                        title={t("receipts.print")}
                        disabled={printingReceiptId !== null}
                        onClick={() => onPrint(receipt)}
                      >
                        <Printer aria-hidden="true" className="size-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          <footer className="flex items-center justify-between border-t border-border px-4 py-2.5">
            <span className="text-xs text-muted-foreground tabular-nums">
              {t("receipts.page", { current: page, total: totalPages })}
            </span>
            <div className="flex gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-2.5 text-xs"
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
              >
                {t("receipts.previous")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-2.5 text-xs"
                disabled={page >= totalPages}
                onClick={() => onPageChange(page + 1)}
              >
                {t("receipts.next")}
              </Button>
            </div>
          </footer>
        </CardContent>
      ) : (
        <TableEmptyState
          icon={<ReceiptText aria-hidden="true" />}
          title={t("receipts.emptyTitle")}
          description={t("receipts.emptyDescription")}
        />
      )}
    </Card>
  );
}
