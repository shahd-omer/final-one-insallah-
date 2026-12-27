"use client";

import {
  ChevronDown,
  CircleUserRound,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { getNavigationItem } from "@/config/navigation";
import { LanguageSwitcher } from "@/components/theme/language-switcher";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/providers/auth-provider";
import { useRouter } from "@/i18n/navigation";
import { Breadcrumbs } from "./breadcrumbs";

type AppHeaderProps = {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onOpenMobileNavigation: () => void;
};

export function AppHeader({
  collapsed,
  onToggleCollapsed,
  onOpenMobileNavigation,
}: AppHeaderProps) {
  const app = useTranslations("application");
  const common = useTranslations("common");
  const navigation = useTranslations("navigation");
  const profile = useTranslations("profile");
  const employees = useTranslations("employees");
  const { user, logout, isDevelopmentAdmin } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const currentPage = getNavigationItem(pathname);
  const title = currentPage
    ? navigation(`items.${currentPage.id}.label`)
    : app("name");
  const profileName = user?.name ?? profile("name");
  const profileEmail = user?.email ?? profile("email");
  const profileRole = user
    ? employees(`roles.${user.role}`)
    : profile("role");
  const initials = profileName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border bg-background/95 px-4 backdrop-blur sm:px-5 lg:px-7">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={app("openNavigation")}
          onClick={onOpenMobileNavigation}
          className="size-8 shrink-0 lg:hidden"
        >
          <Menu aria-hidden="true" className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={app(collapsed ? "expandSidebar" : "collapseSidebar")}
          title={app(collapsed ? "expandSidebar" : "collapseSidebar")}
          onClick={onToggleCollapsed}
          className="hidden size-8 shrink-0 lg:inline-flex"
        >
          {collapsed ? (
            <PanelLeftOpen aria-hidden="true" className="size-4 rtl:scale-x-[-1]" />
          ) : (
            <PanelLeftClose aria-hidden="true" className="size-4 rtl:scale-x-[-1]" />
          )}
        </Button>
        <div className="min-w-0 flex-1">
          <div className="hidden min-w-0 sm:block">
            <Breadcrumbs />
          </div>
          <p className="truncate text-sm font-semibold text-foreground sm:hidden">
            {title}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <LanguageSwitcher
          label={common("language")}
          englishLabel={common("english")}
          arabicLabel={common("arabic")}
        />
        <ThemeToggle
          label={common("toggleTheme")}
          title={common("toggleThemeTitle")}
        />
        <div className="mx-1 hidden h-5 w-px bg-border sm:block" />
        <details className="group/profile relative">
          <summary
            aria-label={profile("openMenu")}
            title={profile("openMenu")}
            className="flex h-9 cursor-pointer list-none items-center gap-2 rounded-md px-1.5 outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden sm:px-2"
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-xs font-semibold text-foreground">
              {initials ? initials : <CircleUserRound aria-hidden="true" className="size-4" />}
            </span>
            <span className="hidden min-w-0 text-start sm:block">
              <span className="block max-w-32 truncate text-xs font-medium leading-tight text-foreground">
                {profileName}
              </span>
              <span className="block text-[11px] leading-tight text-muted-foreground">
                {profileRole}
              </span>
            </span>
            <ChevronDown
              aria-hidden="true"
              className="hidden size-3.5 text-muted-foreground sm:block"
            />
          </summary>
          <div className="absolute end-0 top-full z-50 mt-1.5 w-64 rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-md">
            <div className="px-2.5 py-2">
              <p className="truncate text-sm font-semibold text-foreground">
                {profileName}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {profileEmail}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center rounded-md border border-border bg-muted/60 px-2 py-0.5 text-xs font-medium text-foreground">
                  {profileRole}
                </span>
                {user?.branch && (
                  <span className="inline-flex items-center rounded-md border border-border bg-background px-2 py-0.5 text-xs text-muted-foreground">
                    {user.branch.name}
                  </span>
                )}
              </div>
            </div>
            {!isDevelopmentAdmin && (
              <div className="mt-1 border-t border-border pt-1">
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    router.replace("/login");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-start text-sm text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4"
                >
                  <LogOut aria-hidden="true" />
                  {profile("signOutAction")}
                </button>
              </div>
            )}
          </div>
        </details>
      </div>
    </header>
  );
}
