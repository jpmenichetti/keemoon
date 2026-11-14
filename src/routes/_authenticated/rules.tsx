import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { fetchRules, saveRule } from "@/lib/api";
import { PageTitle } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useGate } from "./route";

export const Route = createFileRoute("/_authenticated/rules")({
  head: () => ({ meta: [{ title: "Rules · Learning Agent" }, { name: "description", content: "Edit the base rules Claude follows." }] }),
  component: RulesPage,
});

const ORDER = ["core", "start_month", "daily_flow", "bit_concept", "bit_research", "bit_practice", "bit_review", "month_review", "conversation"];

function RulesPage() {
  const gate = useGate();
  const q = useQuery({ queryKey: ["rules"], queryFn: fetchRules, enabled: !!gate.data?.isOwner });
  if (!gate.data?.isOwner) return <PageTitle title="Rules">Only the owner can edit rules.</PageTitle>;
  const rules = [...(q.data ?? [])].sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key));
  return (
    <div>
      <PageTitle title="Rules">The base instructions Claude follows for everyone. Markdown.</PageTitle>
      <div className="space-y-4">{rules.map((r) => <RuleCard key={r.key} rule={r} />)}</div>
    </div>
  );
}

function RuleCard({ rule }: { rule: { key: string; title: string; content: string; updated_at: string } }) {
  const qc = useQueryClient();
  const [title, setTitle] = useState(rule.title);
  const [content, setContent] = useState(rule.content);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setTitle(rule.title); setContent(rule.content); }, [rule.title, rule.content]);
  const dirty = title !== rule.title || content !== rule.content;
  const save = async () => {
    setBusy(true);
    try { await saveRule(rule.key, title, content); toast.success("Rule saved"); qc.invalidateQueries({ queryKey: ["rules"] }); }
    catch (e) { toast.error((e as Error).message); }
    setBusy(false);
  };
  return (
    <section className="space-y-3 rounded-2xl bg-card p-5 shadow-soft">
      <div className="flex items-center justify-between gap-2">
        <code className="text-xs text-muted-foreground">{rule.key}</code>
        <span className="text-xs text-muted-foreground">Updated {new Date(rule.updated_at).toLocaleDateString()}</span>
      </div>
      <Input value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Title" />
      <Textarea value={content} onChange={(e) => setContent(e.target.value)} rows={8} className="font-mono text-sm" aria-label="Content" />
      <Button size="sm" disabled={!dirty || busy || !title.trim()} onClick={save}>Save</Button>
    </section>
  );
}
