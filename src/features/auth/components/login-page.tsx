"use client";

import { Eye, EyeOff, LogIn } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { LanguageSwitcher } from "@/components/theme/language-switcher";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { useRouter } from "@/i18n/navigation";
import {
  getRoleHomePath,
  InvalidCredentialsError,
} from "../services/mock-auth-service";
import { useAuth } from "../providers/auth-provider";

type FormErrors = {
  email?: string;
  password?: string;
  credentials?: string;
};

export function LoginPage() {
  const t = useTranslations("auth");
  const common = useTranslations("common");
  const { user, isLoading, login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (!isLoading && user) router.replace(getRoleHomePath(user.role));
  }, [isLoading, router, user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const passwordValue = formData.get("password");
    const password = typeof passwordValue === "string" ? passwordValue : "";
    const nextErrors: FormErrors = {};
    const normalizedEmail = email.trim();
    if (!normalizedEmail) {
      nextErrors.email = t("validation.emailRequired");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      nextErrors.email = t("validation.emailInvalid");
    }
    if (!password) nextErrors.password = t("validation.passwordRequired");
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    try {
      const session = await login({ email: normalizedEmail, password });
      form.reset();
      router.replace(getRoleHomePath(session.user.role));
    } catch (error) {
      setErrors({
        credentials:
          error instanceof InvalidCredentialsError
            ? t("validation.invalidCredentials")
            : t("validation.loginFailed"),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-muted/35 px-5 py-10">
      <div className="absolute end-5 top-5 flex items-center gap-1.5">
        <LanguageSwitcher
          label={common("language")}
          englishLabel={common("english")}
          arabicLabel={common("arabic")}
        />
        <ThemeToggle
          label={common("toggleTheme")}
          title={common("toggleThemeTitle")}
        />
      </div>

      <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-xl border border-border bg-card md:grid-cols-12">
        <section className="flex flex-col justify-between bg-primary p-8 text-primary-foreground md:col-span-5 md:p-9">
          <div>
            <div className="flex size-10 items-center justify-center rounded-md bg-primary-foreground/15 text-sm font-semibold tracking-tight">
              JS
            </div>
            <p className="mt-8 text-xs font-medium text-primary-foreground/75">
              {t("eyebrow")}
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-balance">
              {t("title")}
            </h1>
            <p className="mt-3 text-sm leading-6 text-primary-foreground/80">
              {t("description")}
            </p>
          </div>
          <p className="mt-10 text-xs text-primary-foreground/65">
            EGP &middot; EN / AR
          </p>
        </section>

        <section className="p-8 md:col-span-7 md:p-9">
          <Card className="border-0 bg-transparent p-0">
            <CardHeader className="p-0">
              <CardTitle className="text-xl font-semibold tracking-tight">
                {t("formTitle")}
              </CardTitle>
              <CardDescription className="mt-1 text-sm">
                {t("formDescription")}
              </CardDescription>
            </CardHeader>
            <CardContent className="mt-6 p-0">
              <form noValidate onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="login-email" className="text-xs font-medium text-foreground">
                    {t("email")}
                  </label>
                  <Input
                    id="login-email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.currentTarget.value);
                      setErrors({});
                    }}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? "login-email-error" : undefined}
                    required
                  />
                  {errors.email && (
                    <p id="login-email-error" role="alert" className="text-xs text-destructive">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="login-password" className="text-xs font-medium text-foreground">
                    {t("password")}
                  </label>
                  <div className="relative">
                    <Input
                      id="login-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      onChange={() => setErrors({})}
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={
                        errors.password ? "login-password-error" : undefined
                      }
                      className="pe-10"
                      required
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={t(showPassword ? "hidePassword" : "showPassword")}
                      onClick={() => setShowPassword((value) => !value)}
                      className="absolute end-0.5 top-1/2 size-8 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? (
                        <EyeOff aria-hidden="true" className="size-4" />
                      ) : (
                        <Eye aria-hidden="true" className="size-4" />
                      )}
                    </Button>
                  </div>
                  {errors.password && (
                    <p id="login-password-error" role="alert" className="text-xs text-destructive">
                      {errors.password}
                    </p>
                  )}
                </div>

                {errors.credentials && (
                  <p role="alert" className="rounded-md border border-destructive/25 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                    {errors.credentials}
                  </p>
                )}

                <Button
                  type="submit"
                  className="mt-2 h-9 w-full"
                  disabled={isSubmitting || isLoading}
                >
                  <LogIn aria-hidden="true" className="size-4" />
                  {isSubmitting ? t("submitting") : t("submit")}
                </Button>
              </form>
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}
