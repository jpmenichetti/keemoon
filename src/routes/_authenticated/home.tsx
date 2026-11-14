import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Flame, ArrowRight, MessageCircle } from "lucide-react";
import { fetchPlanFull, fetchAllDoneDates } from "@/lib/api";
import { computeStreak, nextBit } from "@/lib/streak";
import { TypeIcon, StatusBadge } from "@/components/app/bits";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/_authenticated/home")({
  head: () => ({ meta: [{ title: "Today · Learning Agent" }, { name: "description", content: "Your next learning bit and progress." }] }),
  component: HomePage,
});

function HomePage() {
  const plan = useQuery({ queryKey: ["plan", "active"], queryFn: () => fetchPlanFull() });
  const dates = useQuery({ queryKey: ["doneDates"], queryFn: fetchAllDoneDates });

  if (plan.isLoading) return <p className="text-muted-foreground">Loading…</p>;
  if (!plan.data) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center shadow-soft">
        <MessageCircle className="mx-auto size-8 text-primary" />
        <h1 className="mt-4 text-2xl font-semibold">No active plan</h1>
        <p className="mt-2 text-muted-foreground">
          Open Claude and say <span className="font-medium text-foreground">"start a new learning month"</span>.
        </p>
        <Link to="/setup" className="mt-4 inline-block text-sm text-primary underline underline-offset-4">
          How to connect Claude
        </Link>
      </div>
    );
  }

  const { plan: p, bits } = plan.data;
  const done = bits.filter((b) => b.status === "done").length;
  const next = nextBit(bits);
  const skipped = bits.filter((b) => b.status === "skipped" && b.id !== next?.id);
  const streak = computeStreak(dates.data ?? []);

  return (
    <div className="space-y-8">
      <section>
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">This month</p>
        <h1 className="mt-1 text-3xl font-semibold leading-tight">{p.topic}</h1>
        {p.goal && <p className="mt-2 text-muted-foreground">{p.goal}</p>}
        <div className="mt-5 grid grid-cols-[1fr_auto] items-center gap-4 rounded-2xl bg-card p-4 shadow-soft">
          <div>
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-muted-foreground">Progress</span>
              <span className="font-medium">{done} / {bits.length} bits</span>
            </div>
            <Progress value={bits.length ? (done / bits.length) * 100 : 0} />
          </div>
          <div className="flex items-center gap-1.5 border-l border-border pl-4">
            <Flame className="size-5 text-warn" />
            <span className="text-xl font-semibold">{streak}</span>
            <span className="text-xs text-muted-foreground">day{streak === 1 ? "" : "s"}</span>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Up next</h2>
        {next ? (
          <Link
            to="/bits/$id"
            params={{ id: next.id }}
            className="block rounded-2xl border border-border bg-card p-5 shadow-soft transition-transform hover:-translate-y-0.5"
          >
            <div className="flex items-center gap-3">
              <TypeIcon type={next.type} />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">{next.day_label}</p>
                <StatusBadge status={next.status} />
              </div>
              <ArrowRight className="size-5 text-muted-foreground" />
            </div>
            <h3 className="mt-4 text-2xl font-semibold leading-snug">{next.title}</h3>
            {next.objective && <p className="mt-2 text-muted-foreground">{next.objective}</p>}
          </Link>
        ) : (
          <p className="rounded-2xl bg-card p-5 text-muted-foreground shadow-soft">All bits are done. Time for the final review in Claude.</p>
        )}
      </section>

      {skipped.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Skipped</h2>
          <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-card shadow-soft">
            {skipped.map((b) => (
              <li key={b.id}>
                <Link to="/bits/$id" params={{ id: b.id }} className="flex items-center gap-3 p-4 hover:bg-secondary">
                  <TypeIcon type={b.type} className="size-8" />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">{b.day_label}</p>
                    <p className="truncate font-medium">{b.title}</p>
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
