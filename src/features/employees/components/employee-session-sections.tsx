"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/features/auth/providers/auth-provider";
import {
  closeOwnEmployeeSession,
  getOwnEmployeeSession,
  openOwnEmployeeSession,
} from "../services/employees-api-service";
import type {
  EmployeeSessionHistoryRecord,
  EmployeeSessionRecord,
  OwnEmployeeSession,
} from "../types/employee-session";

function formatTimestamp(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return value;
  return date.toLocaleString();
}

export function EmployeeSessionsList({
  sessions,
}: {
  sessions: EmployeeSessionRecord[];
}) {
  const t = useTranslations("employees.sessions");

  if (sessions.length === 0) {
    return (
      <Card className="min-h-40 items-center justify-center p-6 text-center">
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      </Card>
    );
  }

  return (
    <Card className="gap-0 overflow-hidden p-0">
      <table className="w-full text-start text-sm">
        <thead className="bg-muted/40">
          <tr className="border-b border-border">
            <th className="px-5 py-3.5 text-start font-medium">{t("table.employee")}</th>
            <th className="px-5 py-3.5 text-start font-medium">{t("table.status")}</th>
            <th className="px-5 py-3.5 text-start font-medium">{t("table.timestamp")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {sessions.map((session) => (
            <tr key={session._id}>
              <td className="px-5 py-4">{session.employeeName.name}</td>
              <td className="px-5 py-4">{t(`status.${session.status}`)}</td>
              <td className="px-5 py-4">{formatTimestamp(session.timestamp)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

export function EmployeeSessionHistoryList({
  history,
  onEdit,
  onDelete,
}: {
  history: EmployeeSessionHistoryRecord[];
  onEdit: (record: EmployeeSessionHistoryRecord) => void;
  onDelete: (record: EmployeeSessionHistoryRecord) => void;
}) {
  const t = useTranslations("employees.sessionHistory");

  if (history.length === 0) {
    return (
      <Card className="min-h-40 items-center justify-center p-6 text-center">
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      </Card>
    );
  }

  return (
    <Card className="gap-0 overflow-hidden p-0">
      <table className="w-full text-start text-sm">
        <thead className="bg-muted/40">
          <tr className="border-b border-border">
            <th className="px-5 py-3.5 text-start font-medium">{t("table.employee")}</th>
            <th className="px-5 py-3.5 text-start font-medium">{t("table.start")}</th>
            <th className="px-5 py-3.5 text-start font-medium">{t("table.end")}</th>
            <th className="px-5 py-3.5 text-end font-medium" />
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {history.map((record) => (
            <tr key={record._id}>
              <td className="px-5 py-4 font-medium">{record.employeeName.name}</td>
              <td className="px-5 py-4">{formatTimestamp(record.start)}</td>
              <td className="px-5 py-4">{formatTimestamp(record.end)}</td>
              <td className="px-5 py-3 text-end">
                <div className="flex justify-end gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={t("actions.updateNamed", { name: record.employeeName.name })}
                    onClick={() => onEdit(record)}
                  >
                    <Pencil aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    aria-label={t("actions.deleteNamed", { name: record.employeeName.name })}
                    onClick={() => onDelete(record)}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

export function EmployeeOwnSessionPanel() {
  const t = useTranslations("employees.ownSession");
  const { token, user } = useAuth();
  const [session, setSession] = useState<OwnEmployeeSession | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(token));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const loadSession = useCallback(async () => {
    if (!token) {
      setIsLoading(false);
      return;
    }
    try {
      setIsLoading(true);
      setError("");
      setSession(await getOwnEmployeeSession(token));
    } catch {
      setError(t("loadError"));
    } finally {
      setIsLoading(false);
    }
  }, [t, token]);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  async function handleToggle(action: "open" | "close") {
    if (!token || !user?.id || isSubmitting) return;
    try {
      setIsSubmitting(true);
      setError("");
      if (action === "open") {
        await openOwnEmployeeSession(token, user.id);
      } else {
        await closeOwnEmployeeSession(token, user.id);
      }
      await loadSession();
    } catch {
      setError(t("operationError"));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!token) {
    return (
      <Card className="p-6">
        <p className="text-sm text-muted-foreground">{t("serverActionsUnavailable")}</p>
      </Card>
    );
  }

  const isOpen = Boolean(session?.start && !session?.end);

  return (
    <Card className="space-y-4 p-6">
      {isLoading ? (
        <p role="status" className="text-sm text-muted-foreground">{t("loading")}</p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {isOpen
              ? t("yourSessionStartedAt", { start: formatTimestamp(session?.start) })
              : t("noRunningSession")}
          </p>
          {error && (
            <p role="alert" className="text-sm text-destructive">{error}</p>
          )}
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              disabled={isSubmitting || isOpen}
              onClick={() => void handleToggle("open")}
            >
              {t("actions.open")}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting || !isOpen}
              onClick={() => void handleToggle("close")}
            >
              {t("actions.close")}
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}
