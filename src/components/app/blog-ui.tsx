import type { ReactNode } from "react";
import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { MoonMark } from "@/components/app/moon";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher, useT } from "@/lib/i18n";

// Public pages render on the server, so dates are fixed to UTC to read the same everywhere.
export function useBlogDate() {
  const { language } = useT();
  return (value: string) => {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? "" : new Intl.DateTimeFormat(language === "es" ? "es-CL" : "en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(parsed);
  };
}

export function BlogShell({ children }: { children: ReactNode }) {
  const { t } = useT();
  return (
    <div className="min-h-screen px-5 py-6 sm:px-8 sm:py-8 print:p-0">
      <div className="mx-auto max-w-2xl print:max-w-none">
        <header className="flex items-center justify-between gap-4 print:hidden">
          <Link to="/" className="flex items-center gap-2 font-serif text-lg font-semibold" aria-label="Keemoon">
            <MoonMark className="size-6 text-primary" />
            Keemoon
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/blog" className="rounded-md px-2 py-1 text-sm text-muted-foreground hover:text-foreground" activeOptions={{ exact: true }} activeProps={{ className: "text-foreground" }}>{t("Blog")}</Link>
            <LanguageSwitcher />
          </div>
        </header>
        <main className="pb-12 pt-10 sm:pt-14 print:p-0">{children}</main>
      </div>
    </div>
  );
}

export function BlogMessage({ title, children }: { title: string; children?: ReactNode }) {
  const { t } = useT();
  return (
    <BlogShell>
      <h1 className="text-3xl font-semibold">{title}</h1>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        {children}
        <Link to="/blog" className="text-sm font-medium text-primary underline underline-offset-4">{t("Back to the blog")}</Link>
      </div>
    </BlogShell>
  );
}

export function BlogLoadError({ reset }: ErrorComponentProps) {
  const { t } = useT();
  const router = useRouter();
  return (
    <BlogMessage title={t("This page didn't load")}>
      <Button variant="outline" onClick={() => { void router.invalidate(); reset(); }}>{t("Try again")}</Button>
    </BlogMessage>
  );
}
