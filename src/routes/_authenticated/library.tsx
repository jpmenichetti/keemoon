import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { fetchLibrary } from "@/lib/api";
import { PageTitle } from "@/components/app/bits";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/library")({
  head: () => ({ meta: [{ title: "Library · Learning Agent" }, { name: "description", content: "Past learning months and their final reviews." }] }),
  component: LibraryPage,
});

function LibraryPage() {
  const q = useQuery({ queryKey: ["library"], queryFn: fetchLibrary });
  const [term, setTerm] = useState("");
  const plans = (q.data ?? []).filter((p) => p.topic.toLowerCase().includes(term.toLowerCase()));
  return (
    <div>
      <PageTitle title="Library">Finished and abandoned months.</PageTitle>
      <Input placeholder="Search by topic…" value={term} onChange={(e) => setTerm(e.target.value)} className="mb-5 bg-card" />
      {q.isLoading ? <p className="text-muted-foreground">Loading…</p> : plans.length === 0 ? (
        <p className="text-muted-foreground">Nothing here yet.</p>
      ) : (
        <ul className="space-y-4">
          {plans.map((p) => (
            <li key={p.id} className="rounded-2xl bg-card p-5 shadow-soft">
              <div className="flex items-baseline justify-between gap-2">
                <Link to="/plan" search={{ id: p.id }} className="text-xl font-semibold hover:text-primary">{p.topic}</Link>
                <span className="text-xs capitalize text-muted-foreground">{p.status}</span>
              </div>
              <p className="text-xs text-muted-foreground">{[p.start_date, p.end_date].filter(Boolean).join(" → ")}</p>
              {p.final_review && <div className="prose-lesson mt-3 text-base"><ReactMarkdown>{p.final_review}</ReactMarkdown></div>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
