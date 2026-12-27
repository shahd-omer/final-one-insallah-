"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { ReceiptApiDocument } from "../services/sales-api-service";

type SalesReceiptDeleteDialogProps = {
  receipt: ReceiptApiDocument | null;
  isDeleting: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
};

export function SalesReceiptDeleteDialog({
  receipt,
  isDeleting,
  onOpenChange,
  onConfirm,
}: SalesReceiptDeleteDialogProps) {
  const t = useTranslations("salesManagement");
  const locale = useLocale();

  return (
    <Dialog.Root
      open={receipt !== null}
      onOpenChange={(open) => {
        if (!isDeleting) onOpenChange(open);
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[60] bg-black/35 backdrop-blur-[2px] transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup
          dir={locale === "ar" ? "rtl" : "ltr"}
          className="fixed left-1/2 top-1/2 z-[60] w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-[var(--shadow-popover)] outline-none"
        >
          <header className="px-5 py-5 sm:px-6">
            <Dialog.Title className="text-base font-semibold tracking-tight text-foreground">
              {t("deleteDialog.title")}
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
              {receipt &&
                t("deleteDialog.description", {
                  reference: receipt.receiptNumber,
                })}
            </Dialog.Description>
          </header>
          <footer className="flex flex-col-reverse gap-2 border-t border-border bg-muted/20 px-5 py-3.5 sm:flex-row sm:justify-end sm:px-6">
            <Button
              type="button"
              variant="outline"
              disabled={isDeleting}
              onClick={() => onOpenChange(false)}
            >
              {t("deleteDialog.cancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={!receipt || isDeleting}
              onClick={onConfirm}
            >
              {isDeleting ? t("states.saving") : t("deleteDialog.confirm")}
            </Button>
          </footer>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
