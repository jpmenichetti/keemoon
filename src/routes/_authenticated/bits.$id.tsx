import { useT } from "@/lib/i18n";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import { ArrowLeft, Check, SkipForward, ChevronUp, ChevronDown, Pencil, ExternalLink } from "lucide-react";
import { fetchBit, updateBit, swapBits, type BitType } from "@/lib/api";
import { TypeIcon, StatusBadge, typeMeta } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/bits/$id")({
  head: () => ({ meta: [{ title: "Lesson · Learning Agent" }, { name: "description", content: "Today's learning bit." }, { property: "og:title", content: "Lesson · Learning Agent" }, { property: "og:description", content: "Today's learning bit." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: BitPage,
});

const noteLabel: Record<string, string> = {
  question: "Question",
  answer: "Answer",
  practice_attempt: "Practice attempt",
  quick_check_answer: "Quick check",
  takeaway: "Takeaway",
};

function BitPage() {
  const { t, label, date, dayLabel, errorMessage } = useT();
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["bit", id], queryFn: () => fetchBit(id) });
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [type, setType] = useState<BitType>("concept");

  if (q.isLoading) return <p className="text-muted-foreground">{t("Loading\u2026")}</p>;
  if (!q.data) return <p className="text-muted-foreground">{t("This bit doesn't exist.")}</p>;
  const { bit, sources, notes, plan, siblings } = q.data;

  const refresh = () => qc.invalidateQueries();
  const run = async (fn: () => Promise<void>, msg: string) => {
    try { await fn(); toast.success(msg); refresh(); } catch (e) { toast.error(errorMessage(e)); }
  };

  const pending = siblings.filter((s) => s.status === "pending");
  const pi = pending.findIndex((s) => s.id === bit.id);
  const me = siblings.find((s) => s.id === bit.id);
  const move = (offset: number) => {
    const target = pending[pi + offset];
    if (!me || !target) return;
    void run(() => swapBits(me, target), t(offset < 0 ? "Moved earlier" : "Moved later"));
  };

  return (
    <article>
      <Link to="/plan" search={{ id: plan.status === "active" ? undefined : plan.id }} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {plan.is_demo ? label(plan.topic) : plan.topic}
      </Link>

      <div className="flex items-center gap-3">
        <TypeIcon type={bit.type} />
        <div className="flex-1">
          <p className="text-xs text-muted-foreground">{dayLabel(bit.day_label)} · {label(typeMeta[bit.type].label)}{bit.practice_format ? ` · ${label(bit.practice_format)}` : ""}</p>
          <StatusBadge status={bit.status} />
        </div>
        <Button variant="ghost" size="icon" aria-label={t("Edit")} onClick={() => { setTitle(bit.title); setType(bit.type); setEditing(!editing); }}>
          <Pencil />
        </Button>
      </div>

      {editing ? (
        <div className="mt-4 space-y-3 rounded-2xl bg-card p-4 shadow-soft">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} aria-label={t("Title")} />
          <select value={type} onChange={(e) => setType(e.target.value as BitType)} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm" aria-label={t("Type")}>
            {Object.entries(typeMeta).map(([k, v]) => <option key={k} value={k}>{label(v.label)}</option>)}
          </select>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => run(async () => { await updateBit(bit.id, { title: title.trim() || bit.title, type }); setEditing(false); }, t("Saved"))}>{t("Save")}</Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>{t("Cancel")}</Button>
          </div>
        </div>
      ) : (
        <h1 className="mt-4 text-3xl font-semibold leading-tight">{plan.is_demo ? label(bit.title) : bit.title}</h1>
      )}
      {bit.objective && <p className="mt-2 text-muted-foreground">{plan.is_demo ? label(bit.objective) : bit.objective}</p>}

      <div className="mt-8">
        {bit.content ? (
          <div className="prose-lesson"><ReactMarkdown remarkPlugins={[remarkGfm]}>{bit.content}</ReactMarkdown></div>
        ) : (
          <p className="rounded-2xl border border-dashed border-border p-5 text-center text-muted-foreground">
            {t("The lesson will be written on the day, in Claude.")}
          </p>
        )}
      </div>

      {sources.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-semibold">{t("Sources")}</h2>
          <ul className="space-y-3">
            {sources.map((s) => (
              <li key={s.id} className="rounded-2xl bg-card p-4 shadow-soft">
                {s.url ? (
                  <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline">
                    {s.title} <ExternalLink className="size-3.5" />
                  </a>
                ) : <p className="font-medium">{s.title}</p>}
                <p className="text-xs text-muted-foreground">{[s.publisher, s.published_date ? date(s.published_date) : null].filter(Boolean).join(" · ")}</p>
                {s.why_it_matters && <p className="mt-2 text-sm">{s.why_it_matters}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {notes.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-semibold">{t("Your notes")}</h2>
          <ul className="space-y-3">
            {notes.map((n) => (
              <li key={n.id} className="rounded-2xl bg-card p-4 shadow-soft">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">{label(noteLabel[n.kind])}</p>
                <p className="mt-1">{n.text}</p>
                {n.claude_response && <p className="mt-3 border-l-2 border-accent pl-3 text-sm text-muted-foreground">Claude: {n.claude_response}</p>}
                {n.covered_later_by && (
                  <Link to="/bits/$id" params={{ id: n.covered_later_by }} className="mt-2 inline-block text-xs text-primary underline underline-offset-4">{t("Covered in a later bit")}</Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {bit.status === "done" && bit.reference_answer && (
        <section className="mt-10 rounded-2xl bg-accent p-5">
          <h2 className="text-lg font-semibold text-accent-foreground">{t("Reference answer")}</h2>
          <div className="prose-lesson mt-2 text-base"><ReactMarkdown remarkPlugins={[remarkGfm]}>{bit.reference_answer}</ReactMarkdown></div>
        </section>
      )}

      <div className="mt-10 flex flex-wrap gap-2 border-t border-border pt-6">
        {bit.status !== "done" && (
          <Button onClick={() => run(() => updateBit(bit.id, { status: "done", completed_at: new Date().toISOString() }), t("Marked done"))}>
            <Check /> {t("Mark done")}
          </Button>
        )}
        {bit.status !== "skipped" && bit.status !== "done" && (
          <Button variant="outline" onClick={() => run(() => updateBit(bit.id, { status: "skipped" }), t("Skipped"))}>
            <SkipForward /> {t("Skip")}
          </Button>
        )}
        {bit.status === "pending" && (
          <>
            <Button variant="ghost" disabled={pi <= 0} onClick={() => move(-1)}>
              <ChevronUp /> {t("Earlier")}
            </Button>
            <Button variant="ghost" disabled={pi < 0 || pi >= pending.length - 1} onClick={() => move(1)}>
              <ChevronDown /> {t("Later")}
            </Button>
          </>
        )}
      </div>
    </article>
  );
}
