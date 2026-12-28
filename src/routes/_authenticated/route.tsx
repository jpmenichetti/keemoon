import { MoonMark } from "@/components/app/moon";
import { useT, LanguageSwitcher } from "@/lib/i18n";
import { createFileRoute, redirect, Outlet, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Home, CalendarDays, Library, Settings, Plug, Compass, LogOut, ScrollText, Newspaper } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { fetchGate } from "@/lib/api";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/" });
  },
  component: AppShell,
});

export function useGate() {
  return useQuery({ queryKey: ["gate"], queryFn: fetchGate, staleTime: 60_000 });
}

function useSignOut() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  };
}

const tabs = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/plan", label: "Plan", icon: CalendarDays },
  { to: "/library", label: "Library", icon: Library },
  { to: "/explore", label: "Explore", icon: Compass },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

function AppShell() {
  const { t, label } = useT();
  const gate = useGate();
  const signOut = useSignOut();

  if (gate.isLoading) {
    return <div className="flex min-h-screen items-center justify-center text-muted-foreground">{t("Loading\u2026")}</div>;
  }
  return (
    <div className="min-h-screen pb-24 md:pb-10 print:p-0">
      <header className="print:hidden sticky top-0 z-10 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex min-h-14 max-w-4xl flex-wrap items-center gap-2 px-4 py-2">
          <Link to="/home" className="flex items-center gap-2 font-serif text-base font-semibold">
            <MoonMark className="size-5 text-primary" /> Keemoon
          </Link>
          <nav className="ml-auto hidden items-center gap-1 md:flex">
            {tabs.map((t) => (
              <Link
                key={t.to}
                to={t.to}
                className="rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground"
                activeProps={{ className: "bg-secondary text-foreground" }}
              >
                {label(t.label)}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex shrink-0 items-center md:ml-2">
            <LanguageSwitcher />
            <Link to="/blog" className="ml-1 inline-flex items-center gap-1.5 rounded-md p-2 text-sm text-muted-foreground hover:text-foreground" aria-label={t("Blog")}>
              <Newspaper className="size-4" /><span className="hidden md:inline">{t("Blog")}</span>
            </Link>
            <Link to="/setup" className="rounded-md p-2 text-muted-foreground hover:text-foreground" aria-label={t("Connect Claude or ChatGPT")}>
              <Plug className="size-4" />
            </Link>
            {gate.data?.isOwner && (
              <Link to="/rules" className="rounded-md p-2 text-muted-foreground hover:text-foreground" aria-label={t("Rules")}>
                <ScrollText className="size-4" />
              </Link>
            )}
            <Button variant="ghost" size="icon" onClick={signOut} className="rounded-md p-2 text-muted-foreground hover:text-foreground" aria-label={t("Sign out")}>
              <LogOut className="size-4" />
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 pt-6 print:max-w-none print:p-0">
        <Outlet />
      </main>
      <nav className="print:hidden fixed inset-x-0 bottom-0 z-10 border-t border-border bg-card md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {tabs.map((t) => (
            <Link
              key={t.to}
              to={t.to}
              className="flex flex-col items-center gap-1 py-2.5 text-xs text-muted-foreground"
              activeProps={{ className: "text-primary" }}
            >
              <t.icon className="size-5" />
              {label(t.label)}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
