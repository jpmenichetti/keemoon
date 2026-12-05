import { PlanDates } from "@/components/app/plan-dates";
import { MoonProgress } from "@/components/app/moon";
import { SharePlan } from "@/components/app/share-plan";
import { PlanArticle } from "@/components/app/plan-article";
import { FullMoonCard } from "@/components/app/full-moon-card";
import { useT } from "@/lib/i18n";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchPlanFull } from "@/lib/api";
import { TypeIcon, StatusBadge, PageTitle } from "@/components/app/bits";

export const Route = createFileRoute("/_authenticated/plan")({
  validateSearch: (s: Record<string, unknown>): { id?: string | undefined } => ({
    id: typeof s["id"] === "string" ? s["id"] : undefined,
  }),
  head: () => ({ meta: [{ title: "Plan · Keemoon" }, { name: "description", content: "Your four-week learning plan." }, { property: "og:title", content: "Plan · Keemoon" }, { property: "og:description", content: "Your four-week learning plan." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: PlanPage,
});

function PlanPage() {
  const { t, label, number, dayLabel } = useT();
  const { id } = Route.useSearch();
  const q = useQuery({ queryKey: ["plan", id ?? "active"], queryFn: () => fetchPlanFull(id) });
  if (q.isLoading) return <p className="text-muted-foreground">{t("Loading\u2026")}</p>;
  if (!q.data) return <PageTitle title={t("No active plan")}>{t("Open Claude or ChatGPT and say \"start a new learning month\".")}</PageTitle>;
  const { plan, weeks, bits } = q.data;

  return (
    <div>
      <PageTitle eyebrow={`${t("Plan")} · ${label(plan.status)}`} title={plan.is_demo ? label(plan.topic) : plan.topic}>
        <p>{t("Mon\u2013Fri daily bits \u00b7 Saturday review \u00b7 Sunday off")}</p>
        <PlanDates plan={plan} className="mt-1 text-xs" />
      </PageTitle>
      {plan.status === "completed" && <div className="mb-6 flex flex-wrap items-center gap-2"><FullMoonCard plan={plan} /><SharePlan plan={plan} /></div>}
      {plan.status === "completed" && <div className="mb-8"><PlanArticle plan={plan} /></div>}
      <div className="mb-8 max-w-sm"><MoonProgress done={bits.filter((b) => b.status === "done").length} total={bits.length} /></div>
      <div className="space-y-8">
        {weeks.map((w) => (
          <section key={w.id}>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{t("Week")} {number(w.number)}</p>
            <h2 className="text-xl font-semibold">{plan.is_demo ? label(w.title) : w.title}</h2>
            {w.goal && <p className="mt-1 text-sm text-muted-foreground">{plan.is_demo ? label(w.goal) : w.goal}</p>}
            <ul className="mt-3 divide-y divide-border overflow-hidden rounded-2xl bg-card shadow-soft">
              {bits.filter((b) => b.week_id === w.id).map((b) => (
                <li key={b.id}>
                  <Link to="/bits/$id" params={{ id: b.id }} className="flex items-center gap-3 p-3.5 hover:bg-secondary">
                    <TypeIcon type={b.type} className="size-8" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-muted-foreground">{dayLabel(b.day_label)}</p>
                      <p className={b.status === "done" ? "truncate text-muted-foreground" : "truncate font-medium"}>{plan.is_demo ? label(b.title) : b.title}</p>
                    </div>
                    <StatusBadge status={b.status} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
