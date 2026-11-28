import { PlanDates } from "@/components/app/plan-dates";
import { useT } from "@/lib/i18n";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Flame, ArrowRight, MessageCircle } from "lucide-react";
import { fetchPlanFull, fetchAllDoneDates, fetchQueuedPlan, fetchLatestCompletedPlan } from "@/lib/api";
import { FullMoonCard } from "@/components/app/full-moon-card";
import { MoonPhase } from "@/components/app/moon";
import { recentCompletion } from "@/lib/full-moon-card";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { changePlan } from "@/lib/plan-lifecycle.functions";
import { Button } from "@/components/ui/button";
import { computeStreak, nextBit } from "@/lib/streak";
import { TypeIcon, StatusBadge } from "@/components/app/bits";
import { MoonProgress } from "@/components/app/moon";

export const Route = createFileRoute("/_authenticated/home")({
  head: () => ({ meta: [{ title: "Today · Keemoon" }, { name: "description", content: "Your next learning bit and progress." }, { property: "og:title", content: "Today · Keemoon" }, { property: "og:description", content: "Your next learning bit and progress." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: HomePage,
});

function HomePage() {
  const { t, label, number, dayLabel, errorMessage } = useT();
  const queued = useQuery({ queryKey: ["queuedPlan"], queryFn: fetchQueuedPlan });
  const latest = useQuery({ queryKey: ["latestCompleted"], queryFn: fetchLatestCompletedPlan });
  const change = useServerFn(changePlan);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const plan = useQuery({ queryKey: ["plan", "active"], queryFn: () => fetchPlanFull() });
  const dates = useQuery({ queryKey: ["doneDates"], queryFn: fetchAllDoneDates });

  if (plan.isLoading) return <p className="text-muted-foreground">{t("Loading\u2026")}</p>;
  if (!plan.data) {
    return (
      <div className="space-y-6">
        {latest.data && recentCompletion(latest.data) && <section className="rounded-lg border border-border bg-card p-5 shadow-soft">
          <div className="mb-4 flex items-center gap-3"><MoonPhase fraction={1} label={t("Full moon")} /><div className="min-w-0"><h2 className="text-xl">{t("A full moon to celebrate")}</h2><p className="break-words text-sm text-muted-foreground">{latest.data.topic}</p></div></div>
          <FullMoonCard plan={latest.data} />
        </section>}
      <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center shadow-soft">
        <MessageCircle className="mx-auto size-8 text-primary" />
        <h1 className="mt-4 text-2xl font-semibold">{t("No active plan")}</h1>
        <p className="mt-2 text-muted-foreground">
          {t("Open Claude or ChatGPT and say")} <span className="font-medium text-foreground">{t("\"start a new learning month\"")}</span>.
        </p>
        <Link to="/setup" className="mt-4 inline-block text-sm text-primary underline underline-offset-4">
          {t("How to connect Claude or ChatGPT")}
        </Link>
      </div>
      </div>
    );
  }

  const { plan: p, bits } = plan.data;
  const done = bits.filter((b) => b.status === "done").length;
  const next = nextBit(bits);
  const skipped = bits.filter((b) => b.status === "skipped" && b.id !== next?.id);
  const streak = computeStreak(dates.data ?? []);
  const cancel = async () => {
    setBusy(true);
    try { await change({ data: { action: "cancel_queue" } }); await qc.invalidateQueries(); toast.success(t("Queued plan canceled")); }
    catch (e) { toast.error(errorMessage(e)); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-8">
      <section>
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">{t("This month")}</p>
        <h1 className="mt-1 text-3xl font-semibold leading-tight">{p.is_demo ? label(p.topic) : p.topic}</h1>
        {p.goal && <p className="mt-2 text-muted-foreground">{p.is_demo ? label(p.goal) : p.goal}</p>}
        <PlanDates plan={p} className="mt-2 text-xs text-muted-foreground" />
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-[1fr_auto] items-center gap-4 rounded-2xl bg-card p-4 shadow-soft">
          <MoonProgress done={done} total={bits.length} />
          <div className="flex items-center gap-1.5 border-l border-border pl-4">
            <Flame className="size-5 text-warn" />
            <span className="text-xl font-semibold">{number(streak)}</span>
            <span className="text-xs text-muted-foreground">{t(streak === 1 ? "day" : "days")}</span>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">{t("Up next")}</h2>
        {next ? (
          <Link
            to="/bits/$id"
            params={{ id: next.id }}
            className="block rounded-2xl border border-border bg-card p-5 shadow-soft transition-transform hover:-translate-y-0.5"
          >
            <div className="flex items-center gap-3">
              <TypeIcon type={next.type} />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">{dayLabel(next.day_label)}</p>
                <StatusBadge status={next.status} />
              </div>
              <ArrowRight className="size-5 text-muted-foreground" />
            </div>
            <h3 className="mt-4 text-2xl font-semibold leading-snug">{p.is_demo ? label(next.title) : next.title}</h3>
            {next.objective && <p className="mt-2 text-muted-foreground">{p.is_demo ? label(next.objective) : next.objective}</p>}
          </Link>
        ) : (
          <p className="rounded-2xl bg-card p-5 text-muted-foreground shadow-soft">{t("All bits are done. Time for the final review in your chat.")}</p>
        )}
      </section>

      {queued.data && <section>
        <h2 className="mb-3 text-lg font-semibold">{t("Next plan")}</h2>
        <div className="rounded-lg border border-border bg-card p-5 shadow-soft">
          <Link to="/plan" search={{ id: queued.data.id }} className="text-xl font-semibold hover:text-primary">{queued.data.is_demo ? label(queued.data.topic) : queued.data.topic}</Link>
          {queued.data.goal && <p className="mt-2 text-muted-foreground">{queued.data.is_demo ? label(queued.data.goal) : queued.data.goal}</p>}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">{t("Starts when the current plan is completed")}</p>
            <Button variant="outline" disabled={busy} onClick={() => void cancel()}>{t("Cancel")}</Button>
          </div>
        </div>
      </section>}

      {skipped.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">{t("Skipped")}</h2>
          <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-card shadow-soft">
            {skipped.map((b) => (
              <li key={b.id}>
                <Link to="/bits/$id" params={{ id: b.id }} className="flex items-center gap-3 p-4 hover:bg-secondary">
                  <TypeIcon type={b.type} className="size-8" />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">{dayLabel(b.day_label)}</p>
                    <p className="truncate font-medium">{p.is_demo ? label(b.title) : b.title}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
