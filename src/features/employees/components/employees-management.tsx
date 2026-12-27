"use client";

import { Plus, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { InlineAlert } from "@/components/layout/data-table-primitives";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { listBranchesFromApi } from "@/features/branches/services/branches-api-service";
import type { Branch } from "@/features/branches/types/branch";
import { useAuth } from "@/features/auth/providers/auth-provider";
import { useRouter } from "@/i18n/navigation";
import { ApiClientError } from "@/lib/api-client";
import {
  createEmployeeOnApi,
  deleteEmployeeSessionHistory,
  deleteEmployeeFromApi,
  getEmployeeFromApi,
  listEmployeesFromApi,
  listEmployeeSessionHistory,
  regenerateEmployeePasswordOnApi,
  setEmployeeActiveOnApi,
  updateEmployeeSessionHistory,
  updateEmployeeOnApi,
} from "../services/employees-api-service";
import type {
  CreateEmployeeInput,
  EmployeeCredentials,
  EmployeeItem,
  EmployeeListFilters,
  EmployeePage,
  UpdateEmployeeInput,
} from "../types/employee";
import type {
  EmployeeSessionHistoryRecord,
  EmployeeSessionRecord,
} from "../types/employee-session";
import { DeleteEmployeeSheet } from "./delete-employee-sheet";
import { EmployeeCredentialsSheet } from "./employee-credentials-sheet";
import { EmployeeDetailsSheet } from "./employee-details-sheet";
import { EmployeeFormSheet } from "./employee-form-sheet";
import {
  EmployeeOwnSessionPanel,
  EmployeeSessionHistoryList,
  EmployeeSessionsList,
} from "./employee-session-sections";
import { EmployeesTable } from "./employees-table";
import { RegeneratePasswordSheet } from "./regenerate-password-sheet";

const initialLimit = 5;

type LoadState = "loading" | "ready" | "error";
type EmployeeManagementSection =
  | "employees"
  | "sessions"
  | "sessionHistory"
  | "ownSession";

const emptySessions: EmployeeSessionRecord[] = [];
const emptySessionHistory: EmployeeSessionHistoryRecord[] = [];

function toLocalDateTime(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function emptyPage(limit: number): EmployeePage {
  return {
    meta: { totalDoc: 0, currentPage: 1, totalPages: 0, limit },
    data: [],
  };
}

export function EmployeesManagement() {
  const t = useTranslations("employees");
  const router = useRouter();
  const { token, user, isLoading: authLoading, logout } = useAuth();
  const isAdmin = user?.role === "admin";
  const [section, setSection] =
    useState<EmployeeManagementSection>("employees");
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchesLoading, setBranchesLoading] = useState(true);
  const [branchesError, setBranchesError] = useState("");
  const [filters, setFilters] = useState<EmployeeListFilters>({
    page: 1,
    limit: initialLimit,
  });
  const [result, setResult] = useState(() => emptyPage(initialLimit));
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [retryCount, setRetryCount] = useState(0);
  const [branchRetryCount, setBranchRetryCount] = useState(0);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<EmployeeItem | null>(
    null,
  );
  const [viewingEmployee, setViewingEmployee] = useState<EmployeeItem | null>(
    null,
  );
  const [deletingEmployee, setDeletingEmployee] =
    useState<EmployeeItem | null>(null);
  const [regeneratingEmployee, setRegeneratingEmployee] =
    useState<EmployeeItem | null>(null);
  const [credentials, setCredentials] = useState<EmployeeCredentials | null>(
    null,
  );
  const [feedback, setFeedback] = useState("");
  const [sessionHistoryFeedback, setSessionHistoryFeedback] = useState("");
  const [sessionHistory, setSessionHistory] =
    useState<EmployeeSessionHistoryRecord[]>(emptySessionHistory);
  const [sessionHistoryState, setSessionHistoryState] =
    useState<LoadState>("loading");
  const [sessionHistoryError, setSessionHistoryError] = useState("");
  const [sessionHistoryRetry, setSessionHistoryRetry] = useState(0);
  const [editingSession, setEditingSession] =
    useState<EmployeeSessionHistoryRecord | null>(null);
  const [deletingSession, setDeletingSession] =
    useState<EmployeeSessionHistoryRecord | null>(null);
  const [sessionStart, setSessionStart] = useState("");
  const [sessionEnd, setSessionEnd] = useState("");
  const [isSessionSubmitting, setIsSessionSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const listRequestId = useRef(0);
  const activeSection = isAdmin ? section : "ownSession";

  const handleApiError = useCallback(
    (caught: unknown, fallback: string, preserveSession = false) => {
      const unauthorized =
        caught instanceof ApiClientError && caught.status === 401;
      setError(unauthorized && !preserveSession ? t("states.unauthorized") : fallback);
      if (unauthorized && !preserveSession) {
        logout();
        router.replace("/login");
      }
    },
    [logout, router, t],
  );

  const loadEmployees = useCallback(
    async (nextFilters: EmployeeListFilters) => {
      const requestId = ++listRequestId.current;
      if (authLoading || !token || !isAdmin) {
        setLoadState("error");
        setError(t("states.unauthorized"));
        return;
      }

      try {
        setLoadState("loading");
        setError("");
        const page = await listEmployeesFromApi(token, nextFilters);
        if (requestId !== listRequestId.current) return;
        setResult(page);
        if (nextFilters.page !== page.meta.currentPage) {
          setFilters((current) => ({
            ...current,
            page: page.meta.currentPage,
          }));
        }
        setLoadState("ready");
      } catch (caught) {
        if (requestId === listRequestId.current) {
          setLoadState("error");
          handleApiError(caught, t("states.loadError"), true);
        }
      }
    },
    [authLoading, handleApiError, isAdmin, t, token],
  );

  useEffect(() => {
    let active = true;
    if (authLoading || !token || !isAdmin) return;

    void listBranchesFromApi(token)
      .then((items) => {
        if (active) setBranches(items);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        const message =
          caught instanceof ApiClientError && caught.status === 401
            ? t("states.unauthorized")
            : t("states.branchesError");
        setBranchesError(message);
        handleApiError(caught, t("states.branchesError"));
      })
      .finally(() => {
        if (active) setBranchesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, branchRetryCount, handleApiError, isAdmin, t, token]);

  useEffect(() => {
    if (activeSection !== "employees" || authLoading || !isAdmin) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadEmployees(filters);
  }, [activeSection, authLoading, filters, isAdmin, loadEmployees, retryCount]);

  useEffect(() => {
    if (
      activeSection !== "sessionHistory" ||
      authLoading ||
      !token ||
      !isAdmin
    ) {
      return;
    }

    let active = true;
    const sessionToken = token;
    async function loadHistory() {
      setSessionHistoryState("loading");
      setSessionHistoryError("");
      try {
        const records = await listEmployeeSessionHistory(sessionToken);
        if (!active) return;
        setSessionHistory(records);
        setSessionHistoryState("ready");
      } catch (caught) {
        if (!active) return;
        setSessionHistoryState("error");
        setSessionHistoryError(t("sessionHistory.loadError"));
        handleApiError(caught, t("sessionHistory.loadError"));
      }
    }
    void loadHistory();
    return () => {
      active = false;
    };
  }, [
    activeSection,
    authLoading,
    handleApiError,
    isAdmin,
    sessionHistoryRetry,
    t,
    token,
  ]);

  function openSessionEditor(record: EmployeeSessionHistoryRecord) {
    setSessionHistoryFeedback("");
    setSessionHistoryError("");
    setSessionStart(toLocalDateTime(record.start));
    setSessionEnd(toLocalDateTime(record.end));
    setEditingSession(record);
  }

  async function saveSessionHistory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingSession || !token || !isAdmin || isSessionSubmitting) return;
    if (!sessionStart && !sessionEnd) {
      setSessionHistoryError(t("sessionHistory.validation.required"));
      return;
    }

    const startDate = sessionStart ? new Date(sessionStart) : null;
    const endDate = sessionEnd ? new Date(sessionEnd) : null;
    if (
      (startDate && !Number.isFinite(startDate.getTime())) ||
      (endDate && !Number.isFinite(endDate.getTime()))
    ) {
      setSessionHistoryError(t("sessionHistory.validation.invalid"));
      return;
    }

    setIsSessionSubmitting(true);
    setSessionHistoryError("");
    try {
      await updateEmployeeSessionHistory(token, editingSession._id, {
        ...(startDate ? { start: startDate.toISOString() } : {}),
        ...(endDate ? { end: endDate.toISOString() } : {}),
      });
      setEditingSession(null);
      setSessionHistoryFeedback(t("sessionHistory.updated"));
      setSessionHistoryRetry((count) => count + 1);
    } catch (caught) {
      setSessionHistoryError(t("sessionHistory.updateError"));
      handleApiError(caught, t("sessionHistory.updateError"));
    } finally {
      setIsSessionSubmitting(false);
    }
  }

  async function confirmDeleteSessionHistory() {
    if (!deletingSession || !token || !isAdmin || isSessionSubmitting) return;
    setIsSessionSubmitting(true);
    setSessionHistoryError("");
    try {
      await deleteEmployeeSessionHistory(token, deletingSession._id);
      setDeletingSession(null);
      setSessionHistoryFeedback(t("sessionHistory.deleted"));
      setSessionHistoryRetry((count) => count + 1);
    } catch (caught) {
      setSessionHistoryError(t("sessionHistory.deleteError"));
      handleApiError(caught, t("sessionHistory.deleteError"));
    } finally {
      setIsSessionSubmitting(false);
    }
  }

  function reload(nextFilters = filters) {
    setFilters(nextFilters);
    setRetryCount((count) => count + 1);
  }

  function clearFeedback() {
    setFeedback("");
    setError("");
  }

  function openCreateForm() {
    if (!isAdmin) return;
    setEditingEmployee(null);
    setEditorOpen(true);
    clearFeedback();
  }

  function openEditForm(employee: EmployeeItem) {
    if (!isAdmin) return;
    setViewingEmployee(null);
    setEditingEmployee(employee);
    setEditorOpen(true);
    clearFeedback();
  }

  function closeEditor(open: boolean) {
    setEditorOpen(open);
    if (!open) setEditingEmployee(null);
  }

  async function handleSave(values: CreateEmployeeInput) {
    if (!token || !isAdmin) return;

    try {
      setIsSubmitting(true);
      setError("");
      if (editingEmployee) {
        const updates: UpdateEmployeeInput = {};
        if (values.name !== editingEmployee.name) updates.name = values.name;
        if (values.role !== editingEmployee.role) updates.role = values.role;
        if (
          (values.role === "cashier" || values.role === "sales-man") &&
          values.branchId &&
          branches.some((branch) => branch._id === values.branchId) &&
          (values.role !== editingEmployee.role ||
            values.branchId !== editingEmployee.branchId)
        ) {
          updates.branchId = values.branchId;
        }

        if (Object.keys(updates).length > 0) {
          await updateEmployeeOnApi(token, editingEmployee._id, updates);
        }
        setFeedback(t("feedback.updated"));
      } else {
        const createdCredentials = await createEmployeeOnApi(token, values);
        setCredentials(createdCredentials);
        setFeedback(t("feedback.created"));
      }

      setEditorOpen(false);
      setEditingEmployee(null);
      reload({ ...filters, page: 1 });
    } catch (caught) {
      handleApiError(caught, t("states.operationError"));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!deletingEmployee || !token || !isAdmin) return;
    try {
      setIsDeleting(true);
      setError("");
      await deleteEmployeeFromApi(token, deletingEmployee._id);
      setFeedback(t("feedback.deleted"));
      setDeletingEmployee(null);
      setViewingEmployee(null);
      const nextPage =
        result.data.length === 1 && filters.page > 1
          ? filters.page - 1
          : filters.page;
      reload({ ...filters, page: nextPage });
    } catch (caught) {
      handleApiError(caught, t("states.operationError"));
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleSetActive(employee: EmployeeItem, active: boolean) {
    if (!token || !isAdmin) return;
    try {
      setError("");
      await setEmployeeActiveOnApi(token, employee._id, active);
      setFeedback(t(active ? "feedback.activated" : "feedback.deactivated"));
      setViewingEmployee(null);
      reload();
    } catch (caught) {
      handleApiError(caught, t("states.operationError"));
    }
  }

  async function handleRegeneratePassword() {
    if (!regeneratingEmployee || !token || !isAdmin) return;

    try {
      setIsRegenerating(true);
      setError("");
      const response = await regenerateEmployeePasswordOnApi(
        token,
        regeneratingEmployee._id,
      );
      setCredentials({
        email: regeneratingEmployee.email,
        password: response.password,
      });
      setFeedback(t("feedback.passwordRegenerated"));
      setRegeneratingEmployee(null);
      setViewingEmployee(null);
    } catch (caught) {
      handleApiError(caught, t("states.operationError"));
    } finally {
      setIsRegenerating(false);
    }
  }

  async function openDetails(employee: EmployeeItem) {
    if (!token || !isAdmin) return;
    try {
      setIsDetailLoading(true);
      setError("");
      setViewingEmployee(await getEmployeeFromApi(token, employee._id));
      clearFeedback();
    } catch (caught) {
      handleApiError(caught, t("states.detailsError"));
    } finally {
      setIsDetailLoading(false);
    }
  }

  function openDelete(employee: EmployeeItem) {
    if (!isAdmin) return;
    setViewingEmployee(null);
    setDeletingEmployee(employee);
    clearFeedback();
  }

  function openPasswordRegeneration(employee: EmployeeItem) {
    if (!isAdmin) return;
    setViewingEmployee(null);
    setRegeneratingEmployee(employee);
    clearFeedback();
  }

  function changeFilters(nextFilters: Partial<EmployeeListFilters>) {
    setFilters((current) => ({ ...current, ...nextFilters, page: 1 }));
    clearFeedback();
  }

  function clearFilters() {
    setFilters((current) => ({
      page: 1,
      limit: current.limit,
    }));
    clearFeedback();
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          isAdmin && activeSection === "employees" ? (
            <Button type="button" onClick={openCreateForm}>
              <Plus aria-hidden="true" />
              {t("actions.add")}
            </Button>
          ) : undefined
        }
      />

      <div
        role="tablist"
        aria-label={t("sections.label")}
        className="flex gap-1 overflow-x-auto border-b border-border"
      >
        {(isAdmin
          ? ([
              "employees",
              "sessions",
              "sessionHistory",
              "ownSession",
            ] as const)
          : (["ownSession"] as const)
        ).map((item) => (
          <button
            key={item}
            id={`employees-tab-${item}`}
            type="button"
            role="tab"
            aria-selected={activeSection === item}
            aria-controls={`employees-panel-${item}`}
            onClick={() => setSection(item)}
            className={`shrink-0 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              activeSection === item
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {t(`sections.${item}`)}
          </button>
        ))}
      </div>

      {isAdmin && activeSection === "employees" && (
        <section
          id="employees-panel-employees"
          role="tabpanel"
          aria-labelledby="employees-tab-employees"
          className="space-y-4"
        >
      {feedback && <InlineAlert tone="success">{feedback}</InlineAlert>}
      {error && loadState !== "error" && (
        <InlineAlert tone="error">{error}</InlineAlert>
      )}
      {branchesError && (
        <InlineAlert
          tone="error"
          action={
            !branchesLoading ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setBranchesLoading(true);
                  setBranchesError("");
                  setBranchRetryCount((count) => count + 1);
                }}
              >
                {t("actions.retry")}
              </Button>
            ) : undefined
          }
        >
          {branchesError}
        </InlineAlert>
      )}
      {isDetailLoading && (
        <p role="status" className="text-xs text-muted-foreground">
          {t("states.detailsLoading")}
        </p>
      )}

      {loadState === "loading" ? (
        <Card
          aria-label={t("states.loading")}
          className="min-h-48 items-center justify-center"
        >
          <p role="status" className="text-sm text-muted-foreground">
            {t("states.loading")}
          </p>
        </Card>
      ) : loadState === "error" ? (
        <Card className="min-h-48 items-center justify-center gap-3 text-center">
          <p role="alert" className="text-sm text-destructive">
            {error || t("states.loadError")}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setRetryCount((count) => count + 1)}
          >
            <RefreshCw aria-hidden="true" />
            {t("actions.retry")}
          </Button>
        </Card>
      ) : (
        <EmployeesTable
          employees={result}
          branches={branches}
          filters={filters}
          hasEmployees={
            result.meta.totalDoc > 0 ||
            Boolean(filters.branchId || filters.role || filters.active !== undefined)
          }
          onFilterChange={changeFilters}
          onClearFilters={clearFilters}
          onPageChange={(page) =>
            setFilters((current) => ({ ...current, page }))
          }
          onPageSizeChange={(limit) =>
            setFilters((current) => ({ ...current, limit, page: 1 }))
          }
          onAdd={openCreateForm}
          onView={(employee) => void openDetails(employee)}
          onEdit={openEditForm}
          onDelete={openDelete}
          onSetActive={(employee, active) =>
            void handleSetActive(employee, active)
          }
          onRegeneratePassword={openPasswordRegeneration}
        />
      )}

      <EmployeeFormSheet
        key={`${editorOpen}:${editingEmployee?._id ?? "new"}`}
        open={editorOpen}
        employee={editingEmployee}
        branches={branches}
        branchesLoading={branchesLoading}
        isSubmitting={isSubmitting}
        onOpenChange={closeEditor}
        onSubmit={handleSave}
      />
      <EmployeeDetailsSheet
        employee={viewingEmployee}
        branches={branches}
        onOpenChange={(open) => {
          if (!open) setViewingEmployee(null);
        }}
        onEdit={openEditForm}
        onDelete={openDelete}
        onSetActive={(employee, active) =>
          void handleSetActive(employee, active)
        }
        onRegeneratePassword={openPasswordRegeneration}
      />
      <DeleteEmployeeSheet
        employee={deletingEmployee}
        isDeleting={isDeleting}
        onOpenChange={(open) => {
          if (!open) setDeletingEmployee(null);
        }}
        onConfirm={() => void handleDelete()}
      />
      <RegeneratePasswordSheet
        employee={regeneratingEmployee}
        isRegenerating={isRegenerating}
        onOpenChange={(open) => {
          if (!open) setRegeneratingEmployee(null);
        }}
        onConfirm={() => void handleRegeneratePassword()}
      />
      <EmployeeCredentialsSheet
        credentials={credentials}
        onOpenChange={(open) => {
          if (!open) setCredentials(null);
        }}
      />
        </section>
      )}

      {isAdmin && activeSection === "sessions" && (
        <section
          id="employees-panel-sessions"
          role="tabpanel"
          aria-labelledby="employees-tab-sessions"
          className="space-y-4"
        >
          <header>
            <h2 className="type-section-title">{t("sessions.title")}</h2>
            <p className="type-secondary mt-2">{t("sessions.description")}</p>
          </header>
          <InlineAlert tone="info">{t("sessions.routeUnavailable")}</InlineAlert>
          <EmployeeSessionsList sessions={emptySessions} />
        </section>
      )}

      {isAdmin && activeSection === "sessionHistory" && (
        <section
          id="employees-panel-sessionHistory"
          role="tabpanel"
          aria-labelledby="employees-tab-sessionHistory"
          className="space-y-4"
        >
          <header>
            <h2 className="type-section-title">{t("sessionHistory.title")}</h2>
            <p className="type-secondary mt-1">
              {t("sessionHistory.description")}
            </p>
          </header>
            {sessionHistoryFeedback && (
              <InlineAlert tone="success">{sessionHistoryFeedback}</InlineAlert>
            )}
            {sessionHistoryError && (
              <InlineAlert
                tone="error"
                action={
                  sessionHistoryState === "error" ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSessionHistoryRetry((count) => count + 1)}
                    >
                      {t("actions.retry")}
                    </Button>
                  ) : undefined
                }
              >
                {sessionHistoryError}
              </InlineAlert>
            )}
            {sessionHistoryState === "loading" ? (
              <Card className="min-h-48 items-center justify-center">
                <p role="status" className="text-sm text-muted-foreground">
                  {t("states.loading")}
                </p>
              </Card>
            ) : sessionHistoryState === "error" ? null : (
              <EmployeeSessionHistoryList
                history={sessionHistory}
                onEdit={openSessionEditor}
                onDelete={setDeletingSession}
              />
            )}
            <Sheet
              open={editingSession !== null}
              onOpenChange={(open) => {
                if (!open && !isSessionSubmitting) setEditingSession(null);
              }}
            >
              <SheetContent side="right" className="w-full gap-0 sm:max-w-md">
                <form onSubmit={saveSessionHistory} className="flex min-h-full flex-col">
                  <SheetHeader>
                    <SheetTitle>{t("sessionHistory.editTitle")}</SheetTitle>
                    <SheetDescription>
                      {t("sessionHistory.editDescription", {
                        name: editingSession?.employeeName.name ?? "",
                      })}
                    </SheetDescription>
                  </SheetHeader>
                  <div className="flex-1 space-y-4 px-5 py-5">
                    <label className="block space-y-1.5">
                      <span className="block text-xs font-medium text-foreground">
                        {t("sessionHistory.table.start")}
                      </span>
                      <Input
                        type="datetime-local"
                        value={sessionStart}
                        onChange={(event) => setSessionStart(event.currentTarget.value)}
                        className="font-mono tabular-nums"
                      />
                    </label>
                    <label className="block space-y-1.5">
                      <span className="block text-xs font-medium text-foreground">
                        {t("sessionHistory.table.end")}
                      </span>
                      <Input
                        type="datetime-local"
                        value={sessionEnd}
                        onChange={(event) => setSessionEnd(event.currentTarget.value)}
                        className="font-mono tabular-nums"
                      />
                    </label>
                    {sessionHistoryError && (
                      <InlineAlert tone="error">{sessionHistoryError}</InlineAlert>
                    )}
                  </div>
                  <SheetFooter className="flex-row justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isSessionSubmitting}
                      onClick={() => setEditingSession(null)}
                    >
                      {t("actions.cancel")}
                    </Button>
                    <Button type="submit" disabled={isSessionSubmitting}>
                      {isSessionSubmitting ? t("actions.saving") : t("actions.save")}
                    </Button>
                  </SheetFooter>
                </form>
              </SheetContent>
            </Sheet>
            <Sheet
              open={deletingSession !== null}
              onOpenChange={(open) => {
                if (!open && !isSessionSubmitting) setDeletingSession(null);
              }}
            >
              <SheetContent side="right" className="w-full gap-0 sm:max-w-md">
                <SheetHeader>
                  <SheetTitle>{t("sessionHistory.deleteTitle")}</SheetTitle>
                  <SheetDescription>
                    {t("sessionHistory.deleteDescription", {
                      name: deletingSession?.employeeName.name ?? "",
                    })}
                  </SheetDescription>
                </SheetHeader>
                {sessionHistoryError && (
                  <div className="px-5 pt-4">
                    <InlineAlert tone="error">{sessionHistoryError}</InlineAlert>
                  </div>
                )}
                <SheetFooter className="flex-row justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isSessionSubmitting}
                    onClick={() => setDeletingSession(null)}
                  >
                    {t("actions.cancel")}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={isSessionSubmitting}
                    onClick={() => void confirmDeleteSessionHistory()}
                  >
                    {isSessionSubmitting ? t("actions.deleting") : t("actions.delete")}
                  </Button>
                </SheetFooter>
              </SheetContent>
            </Sheet>
        </section>
      )}

      {activeSection === "ownSession" && (
        <section
          id="employees-panel-ownSession"
          role="tabpanel"
          aria-labelledby="employees-tab-ownSession"
          className="space-y-4"
        >
          <header>
            <h2 className="type-section-title">{t("ownSession.title")}</h2>
            <p className="type-secondary mt-2">
              {t("ownSession.description")}
            </p>
          </header>
          <EmployeeOwnSessionPanel />
        </section>
      )}
    </div>
  );
}
