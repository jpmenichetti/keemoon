import { createFileRoute, redirect, Outlet, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Home, CalendarDays, Library, Settings, Plug, Users, LogOut, Sprout, ScrollText } from "lucide-react";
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
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

function AppShell() {
  const gate = useGate();
  const signOut = useSignOut();

  if (gate.isLoading) {
    return <div className="flex min-h-screen items-center justify-center text-muted-foreground">Loading…</div>;
  }
  if (!gate.data?.invited) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6">
        <div className="max-w-sm text-center">
          <Sprout className="mx-auto size-10 text-primary" />
          <h1 className="mt-4 text-3xl font-semibold">You're not invited yet</h1>
          <p className="mt-3 text-muted-foreground">
            Learning Agent is invite-only. Ask the owner to add{" "}
            <span className="font-medium text-foreground">{gate.data?.email}</span> to the invite list, then sign in again.
          </p>
          <Button variant="outline" className="mt-6" onClick={signOut}>
            <LogOut /> Sign out
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24 md:pb-10">
      <header className="sticky top-0 z-10 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-2xl items-center gap-2 px-4">
          <Link to="/home" className="flex items-center gap-2 font-serif text-lg font-semibold">
            <Sprout className="size-5 text-primary" /> Learning Agent
          </Link>
          <nav className="ml-auto hidden items-center gap-1 md:flex">
            {tabs.map((t) => (
              <Link
                key={t.to}
                to={t.to}
                className="rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground"
                activeProps={{ className: "bg-secondary text-foreground" }}
              >
                {t.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center md:ml-2">
            <Link to="/setup" className="rounded-md p-2 text-muted-foreground hover:text-foreground" aria-label="Connect Claude">
              <Plug className="size-4" />
            </Link>
            {gate.data.isOwner && (
              <Link to="/invites" className="rounded-md p-2 text-muted-foreground hover:text-foreground" aria-label="Invites">
                <Users className="size-4" />
              </Link>
            )}
            {gate.data.isOwner && (
              <Link to="/rules" className="rounded-md p-2 text-muted-foreground hover:text-foreground" aria-label="Rules">
                <ScrollText className="size-4" />
              </Link>
            )}
            <button onClick={signOut} className="rounded-md p-2 text-muted-foreground hover:text-foreground" aria-label="Sign out">
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 pt-6">
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-card md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-4">
          {tabs.map((t) => (
            <Link
              key={t.to}
              to={t.to}
              className="flex flex-col items-center gap-1 py-2.5 text-xs text-muted-foreground"
              activeProps={{ className: "text-primary" }}
            >
              <t.icon className="size-5" />
              {t.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
