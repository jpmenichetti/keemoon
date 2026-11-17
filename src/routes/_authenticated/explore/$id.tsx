import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { fetchExplorePlan } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { PageTitle, TypeIcon, typeMeta } from "@/components/app/bits";
import { useGate } from "@/routes/_authenticated/route";
import { HideButton, LikeButton, languageName, useSize } from "@/components/app/explore-ui";

export const Route = createFileRoute("/_authenticated/explore/$id")({
  head: () => ({ meta: [{ title: "Shared plan · Keemoon" }, { name: "description", content: "An anonymous four-week learning plan shared on Keemoon." }, { property: "og:title", content: "Shared plan · Keemoon" }, { property: "og:description", content: "An anonymous four-week learning plan shared on Keemoon." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: SharedPlanPage,
});

function SharedPlanPage() {
  const { t, label, number } = useT();
  const size = useSize();
  const gate = useGate();
  const { id } = Route.useParams();
  const q = useQuery({ queryKey: ["explore", id], queryFn: () => fetchExplorePlan(id) });
  const back = <Link to="/explore" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />{t("Back to Explore")}</Link>;
  if (q.isLoading) return <p className="text-muted-foreground">{t("Loading\u2026")}</p>;
  if (!q.data) return <div>{back}<p className="text-muted-foreground">{t("Shared plan not found.")}</p></div>;
  const p = q.data;
  return <div>
    {back}
    <div className="flex items-start gap-2">
      <div className="min-w-0 flex-1">
        <PageTitle eyebrow={`${languageName(p.language)} · ${size(p)}`} title={p.topic}>{p.goal && <p>{p.goal}</p>}</PageTitle>
      </div>
      <LikeButton plan={p} />
    </div>
    {gate.data?.isOwner && <div className="-mt-2 mb-4 flex items-center gap-2">{p.hidden && <span className="rounded-full bg-warn-soft px-2 py-0.5 text-xs">{t("Hidden")}</span>}<HideButton plan={p} /></div>}
    {p.highlights.length > 0 && <section className="mb-6 rounded-2xl bg-card p-4 shadow-soft">
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{t("What I learned")}</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{p.highlights.map((h, i) => <li key={i}>{h}</li>)}</ul>
    </section>}
    <div className="space-y-8">
      {p.outline.map((w) => <section key={w.number}>
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{t("Week")} {number(w.number)}</p>
        <h2 className="text-xl font-semibold">{w.title}</h2>
        {w.goal && <p className="mt-1 text-sm text-muted-foreground">{w.goal}</p>}
        <ul className="mt-3 divide-y divide-border overflow-hidden rounded-2xl bg-card shadow-soft">
          {w.bits.map((b, i) => <li key={i} className="flex items-start gap-3 p-3.5">
            <TypeIcon type={b.type} className="size-8" />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">{label(typeMeta[b.type].label)}</p>
              <p className="font-medium">{b.title}</p>
              {b.objective && <p className="mt-0.5 text-sm text-muted-foreground">{b.objective}</p>}
            </div>
          </li>)}
        </ul>
      </section>)}
    </div>
  </div>;
}
