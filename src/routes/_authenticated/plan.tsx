import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchPlanFull } from "@/lib/api";
import { TypeIcon, StatusBadge, PageTitle } from "@/components/app/bits";

export const Route = createFileRoute("/_authenticated/plan")({
  validateSearch: (s: Record<string, unknown>): { id?: string | undefined } => ({
    id: typeof s["id"] === "string" ? s["id"] : undefined,
  }),
  head: () => ({ meta: [{ title: "Plan · Learning Agent" }, { name: "description", content: "Your four-week learning plan." }] }),
  component: PlanPage,
});

function PlanPage() {
  const { id } = Route.useSearch();
  const q = useQuery({ queryKey: ["plan", id ?? "active"], queryFn: () => fetchPlanFull(id) });
  if (q.isLoading) return <p className="text-muted-foreground">Loading…</p>;
  if (!q.data) return <PageTitle title="No active plan">Open Claude and say "start a new learning month".</PageTitle>;
  const { plan, weeks, bits } = q.data;

  return (
    <div>
      <PageTitle eyebrow={`Plan · ${plan.status}`} title={plan.topic}>
        <p>Mon–Fri daily bits · Saturday review · Sunday off</p>
      </PageTitle>
      <div className="space-y-8">
        {weeks.map((w) => (
          <section key={w.id}>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Week {w.number}</p>
            <h2 className="text-xl font-semibold">{w.title}</h2>
            {w.goal && <p className="mt-1 text-sm text-muted-foreground">{w.goal}</p>}
            <ul className="mt-3 divide-y divide-border overflow-hidden rounded-2xl bg-card shadow-soft">
              {bits.filter((b) => b.week_id === w.id).map((b) => (
                <li key={b.id}>
                  <Link to="/bits/$id" params={{ id: b.id }} className="flex items-center gap-3 p-3.5 hover:bg-secondary">
                    <TypeIcon type={b.type} className="size-8" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-muted-foreground">{b.day_label}</p>
                      <p className={b.status === "done" ? "truncate text-muted-foreground" : "truncate font-medium"}>{b.title}</p>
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
