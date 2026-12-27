"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { InlineAlert } from "@/components/layout/data-table-primitives";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/features/auth/providers/auth-provider";
import { useRouter } from "@/i18n/navigation";
import type { ProductDetail } from "@/features/products/types/product";
import { listProducts } from "@/features/products/services/products-service";
import {
  listSupplierOptionsFromApi,
} from "@/features/suppliers/services/suppliers-service";
import type { SupplierListItem } from "@/features/suppliers/types/supplier";
import { ApiClientError } from "@/lib/api-client";
import {
  createInventoryStock,
  deleteInventoryStock,
  getInventoryItem,
  listInventory,
  searchInventoryBySerialNumber,
  updateInventoryStock,
} from "../services/inventory-api-service";
import {
  withStockProductDetails,
} from "../services/stock-service";
import type {
  AddStockDto,
  StockPage,
  StockRecord,
  StockStatus,
  UpdateStockDto,
} from "../types/stock";
import { DeleteStockSheet } from "./delete-stock-sheet";
import { InventoriesManagement } from "./inventories-management";
import { InventoryStockManagement } from "./inventory-stock-management";
import { StockDetailsSheet } from "./stock-details-sheet";
import { StockFormSheet } from "./stock-form-sheet";
import { StockTable } from "./stock-table";

const pageSizes = [5, 10, 20] as const;
const lookupPageSize = 100;

async function listAllCatalogueProducts(token: string): Promise<ProductDetail[]> {
  const firstPage = await listProducts(token, {
    page: 1,
    limit: lookupPageSize,
  });
  const products = [...firstPage.items];

  for (let page = 2; page <= firstPage.totalPages; page += 1) {
    const response = await listProducts(token, {
      page,
      limit: lookupPageSize,
    });
    products.push(...response.items);
  }

  return products;
}

type InventorySection = "stock" | "inventories" | "inventoryStocks";

export function InventoryManagement() {
  const t = useTranslations("inventory");
  const [section, setSection] = useState<InventorySection>("stock");
  const sections: InventorySection[] = [
    "stock",
    "inventories",
    "inventoryStocks",
  ];

  return (
    <div className="space-y-5">
      <nav
        role="tablist"
        aria-label={t("sections.navigationLabel")}
        className="flex gap-1 overflow-x-auto border-b border-border"
      >
        {sections.map((key) => (
          <button
            key={key}
            id={`inventory-tab-${key}`}
            type="button"
            role="tab"
            aria-selected={section === key}
            aria-controls={`inventory-panel-${key}`}
            onClick={() => setSection(key)}
            className={`shrink-0 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              section === key
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {t(`sections.tabs.${key}`)}
          </button>
        ))}
      </nav>

      <div
        id={`inventory-panel-${section}`}
        role="tabpanel"
        aria-labelledby={`inventory-tab-${section}`}
      >
        {section === "stock" ? (
          <MainStockManagement />
        ) : section === "inventories" ? (
          <InventoriesManagement />
        ) : (
          <InventoryStockManagement />
        )}
      </div>
    </div>
  );
}

function MainStockManagement() {
  const t = useTranslations("inventory");
  const router = useRouter();
  const { token, user, logout } = useAuth();
  const [products, setProducts] = useState<ProductDetail[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierListItem[]>([]);
  const [stocks, setStocks] = useState<StockPage>({
    items: [],
    page: 1,
    pageSize: 5,
    totalItems: 0,
    totalPages: 0,
  });
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StockStatus | "all">("all");
  const [searchResult, setSearchResult] = useState<StockRecord | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearchError, setHasSearchError] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<(typeof pageSizes)[number]>(5);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingStock, setEditingStock] = useState<StockRecord | null>(null);
  const [viewingStock, setViewingStock] = useState<StockRecord | null>(null);
  const [deletingStock, setDeletingStock] = useState<StockRecord | null>(null);
  const [feedback, setFeedback] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isLookupLoading, setIsLookupLoading] = useState(true);
  const [isLookupReady, setIsLookupReady] = useState(false);
  const [productsLookupError, setProductsLookupError] = useState("");
  const [suppliersLookupError, setSuppliersLookupError] = useState("");
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [hasLoadError, setHasLoadError] = useState(false);

  const canCreate = user?.role === "admin" || user?.role === "inventory-man";
  const canEdit = user?.role === "admin";
  const canDelete = user?.role === "admin";

  const handleApiError = useCallback(
    (error: unknown, fallback: string) => {
      setFeedback(
        error instanceof ApiClientError && error.status === 401
          ? t("feedback.unauthorized")
          : fallback,
      );

      if (error instanceof ApiClientError && error.status === 401) {
        logout();
        router.replace("/login");
      }
    },
    [logout, router, t],
  );

  const loadLookups = useCallback(async () => {
    if (!token) {
      setProducts([]);
      setSuppliers([]);
      setIsLookupReady(false);
      setIsLookupLoading(false);
      return;
    }

    try {
      setIsLookupLoading(true);
      setIsLookupReady(false);
      setProductsLookupError("");
      setSuppliersLookupError("");
      const [productsResult, suppliersResult] = await Promise.allSettled([
        listAllCatalogueProducts(token),
        listSupplierOptionsFromApi(token),
      ]);

      if (productsResult.status === "fulfilled") {
        setProducts(productsResult.value);
      } else {
        setProducts([]);
        setProductsLookupError(
          productsResult.reason instanceof ApiClientError &&
            productsResult.reason.status === 401
            ? t("feedback.unauthorized")
            : t("feedback.productsLoadError"),
        );
      }

      if (suppliersResult.status === "fulfilled") {
        setSuppliers(suppliersResult.value);
      } else {
        setSuppliers([]);
        setSuppliersLookupError(
          suppliersResult.reason instanceof ApiClientError &&
            suppliersResult.reason.status === 401
            ? t("feedback.unauthorized")
            : t("feedback.suppliersLoadError"),
        );
      }

      const rejectedResults = [productsResult, suppliersResult].filter(
        (result) => result.status === "rejected",
      );
      setIsLookupReady(rejectedResults.length === 0);

      if (rejectedResults.some((result) =>
        result.status === "rejected" &&
        result.reason instanceof ApiClientError &&
        result.reason.status === 401
      )) {
        logout();
        router.replace("/login");
      }
    } finally {
      setIsLookupLoading(false);
    }
  }, [logout, router, t, token]);

  const loadStockPage = useCallback(
    async (
      nextPage = page,
      nextPageSize = pageSize,
      nextStatus = status,
    ) => {
      if (!token) {
        setStocks({
          items: [],
          page: 1,
          pageSize: nextPageSize,
          totalItems: 0,
          totalPages: 0,
        });
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setHasLoadError(false);
        const nextStocks = await listInventory(token, {
          page: nextPage,
          limit: nextPageSize,
          ...(nextStatus !== "all" ? { status: nextStatus } : {}),
        });
        setStocks(nextStocks);
        const lastAvailablePage = Math.max(1, nextStocks.totalPages);
        if (nextPage > lastAvailablePage) {
          setPage(lastAvailablePage);
        }
      } catch (error) {
        setHasLoadError(true);
        handleApiError(error, t("feedback.loadError"));
      } finally {
        setIsLoading(false);
      }
    },
    [handleApiError, page, pageSize, status, t, token],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadStockPage(page, pageSize, status);
  }, [loadStockPage, page, pageSize, status]);

  useEffect(() => {
    const serialNumber = query.trim();
    let active = true;

    if (!serialNumber || !token) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSearchResult(null);
      setIsSearching(false);
      setHasSearchError(false);
      return () => {
        active = false;
      };
    }

    setSearchResult(null);
    setHasSearchError(false);
    const timeout = window.setTimeout(() => {
      setIsSearching(true);
      void searchInventoryBySerialNumber(token, serialNumber)
        .then((result) => {
          if (active) {
            const resolvedResult = withStockProductDetails(result, products);
            const returnedSerial =
              resolvedResult.product_id?.serialNumber?.trim().toLocaleLowerCase();
            if (returnedSerial === serialNumber.toLocaleLowerCase()) {
              setSearchResult(resolvedResult);
            } else {
              setHasSearchError(true);
            }
          }
        })
        .catch((error: unknown) => {
          if (!active) return;
          if (error instanceof ApiClientError && error.status === 404) {
            setSearchResult(null);
            return;
          }
          setHasSearchError(true);
          if (error instanceof ApiClientError && error.status === 401) {
            handleApiError(error, t("feedback.loadError"));
          }
        })
        .finally(() => {
          if (active) setIsSearching(false);
        });
    }, 300);

    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [handleApiError, products, query, t, token]);

  const visibleStocks = useMemo(
    () => {
      const sourceItems = query.trim()
        ? searchResult
          ? [searchResult]
          : []
        : stocks.items;
      const items = sourceItems.filter(
        (stock) =>
          status === "all" ||
          (Boolean(query.trim()) && !stock.status) ||
          stock.status === status,
      );

      return query.trim()
        ? {
            ...stocks,
            items,
            page: 1,
            totalItems: items.length,
            totalPages: items.length > 0 ? 1 : 0,
          }
        : { ...stocks, items };
    },
    [query, searchResult, status, stocks],
  );
  const isSuccessFeedback = [
    t("feedback.created"),
    t("feedback.updated"),
    t("feedback.deleted"),
  ].includes(feedback);

  function openCreateForm() {
    if (!canCreate || !isLookupReady) return;
    setEditingStock(null);
    setEditorOpen(true);
    setFeedback("");
  }

  function openEditForm(stock: StockRecord) {
    if (!canEdit) return;
    setViewingStock(null);
    setEditingStock(stock);
    setEditorOpen(true);
    setFeedback("");
  }

  function closeEditor(open: boolean) {
    setEditorOpen(open);
    if (!open) setEditingStock(null);
  }

  async function handleCreate(dto: AddStockDto) {
    if (!token || !canCreate) return;

    try {
      await createInventoryStock(token, dto);
      setFeedback(t("feedback.created"));
      setPage(1);
      setStatus("all");
      await loadStockPage(1, pageSize, "all");
      closeEditor(false);
    } catch (error) {
      handleApiError(error, t("feedback.saveError"));
    }
  }

  async function handleUpdate(dto: UpdateStockDto) {
    if (!editingStock || !token || !canEdit) return;

    try {
      await updateInventoryStock(token, editingStock._id, dto);
      setFeedback(t("feedback.updated"));
      closeEditor(false);
      await loadStockPage(page, pageSize, status);
    } catch (error) {
      handleApiError(error, t("feedback.saveError"));
    }
  }

  async function handleDelete() {
    if (!deletingStock || !token || !canDelete) return;

    try {
      await deleteInventoryStock(token, deletingStock._id);
      setFeedback(t("feedback.deleted"));
      setDeletingStock(null);
      setViewingStock(null);
      await loadStockPage(page, pageSize, status);
    } catch (error) {
      handleApiError(error, t("feedback.deleteError"));
    }
  }

  async function handleView(stock: StockRecord) {
    if (!token) return;

    try {
      setIsDetailLoading(true);
      setFeedback("");
      const details = await getInventoryItem(token, stock._id);
      setViewingStock(withStockProductDetails(details, products));
    } catch (error) {
      handleApiError(error, t("feedback.detailsError"));
    } finally {
      setIsDetailLoading(false);
    }
  }

  function clearFilters() {
    setQuery("");
    setStatus("all");
    setPage(1);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          canCreate ? (
            <Button
              type="button"
              onClick={openCreateForm}
              className="w-full sm:w-auto"
              disabled={isLookupLoading || !isLookupReady}
            >
              <Plus aria-hidden="true" />
              {t("actions.add")}
            </Button>
          ) : undefined
        }
      />

      {isLookupLoading && (
        <p role="status" className="text-xs text-muted-foreground">
          {t("feedback.loadingLookups")}
        </p>
      )}
      {!isLookupLoading && (productsLookupError || suppliersLookupError) && (
        <InlineAlert
          tone="error"
          action={
            !isLookupReady ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void loadLookups()}
              >
                {t("actions.retry")}
              </Button>
            ) : undefined
          }
        >
          {[productsLookupError, suppliersLookupError].filter(Boolean).join(" ")}
        </InlineAlert>
      )}
      {feedback && (
        <InlineAlert tone={isSuccessFeedback ? "success" : "error"}>
          {feedback}
        </InlineAlert>
      )}

      {isLoading ? (
        <Card className="min-h-48 items-center justify-center">
          <p role="status" className="text-sm text-muted-foreground">
            {t("feedback.loading")}
          </p>
        </Card>
      ) : hasLoadError ? (
        <Card className="min-h-48 items-center justify-center gap-3 text-center">
          <p role="alert" className="text-sm text-destructive">
            {t("feedback.loadError")}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadStockPage(page, pageSize, status)}
          >
            {t("actions.retry")}
          </Button>
        </Card>
      ) : (
        <StockTable
          stocks={visibleStocks}
          products={products}
          query={query}
          status={status}
          isSearching={isSearching}
          hasSearchError={hasSearchError}
          hasStock={
            stocks.totalItems > 0 ||
            Boolean(query.trim()) ||
            status !== "all"
          }
          canCreate={Boolean(canCreate && isLookupReady)}
          canEdit={Boolean(canEdit)}
          canDelete={Boolean(canDelete)}
          onQueryChange={(value) => {
            setQuery(value);
            setPage(1);
            setFeedback("");
          }}
          onStatusChange={(value) => {
            setStatus(value);
            setPage(1);
            setFeedback("");
          }}
          onClearFilters={clearFilters}
          onPageChange={setPage}
          onPageSizeChange={(value) => {
            const nextPageSize = pageSizes.find((size) => size === value);
            if (nextPageSize !== undefined) {
              setPageSize(nextPageSize);
              setPage(1);
            }
          }}
          onAdd={openCreateForm}
          onView={handleView}
          onEdit={openEditForm}
          onDelete={(stock) => {
            if (!canDelete) return;
            setDeletingStock(stock);
            setFeedback("");
          }}
        />
      )}

      {isDetailLoading && (
        <p role="status" className="text-sm text-muted-foreground">
          {t("feedback.loadingDetails")}
        </p>
      )}

      <StockFormSheet
        key={`${editorOpen}:${editingStock?._id ?? "new"}`}
        open={editorOpen}
        stock={editingStock}
        products={products}
        suppliers={suppliers}
        onOpenChange={closeEditor}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
      />
      <StockDetailsSheet
        stock={viewingStock}
        canEdit={Boolean(canEdit)}
        canDelete={Boolean(canDelete)}
        onOpenChange={(open) => {
          if (!open) setViewingStock(null);
        }}
        onEdit={openEditForm}
        onDelete={(stock) => {
          if (!canDelete) return;
          setViewingStock(null);
          setDeletingStock(stock);
        }}
      />
      <DeleteStockSheet
        stock={deletingStock}
        onOpenChange={(open) => {
          if (!open) setDeletingStock(null);
        }}
        onConfirm={handleDelete}
      />
    </div>
  );
}
