import { useT } from "@/lib/i18n";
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
  head: () => ({ meta: [{ title: "Rules · Keemoon" }, { name: "description", content: "Edit the base rules your AI assistant follows." }, { property: "og:title", content: "Rules · Keemoon" }, { property: "og:description", content: "Edit the base rules your AI assistant follows." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: RulesPage,
});

const ORDER = ["core", "start_month", "daily_flow", "bit_concept", "bit_research", "bit_practice", "bit_review", "month_review", "conversation"];

function RulesPage() {
  const { t } = useT();
  const gate = useGate();
  const q = useQuery({ queryKey: ["rules"], queryFn: fetchRules, enabled: !!gate.data?.isOwner });
  if (!gate.data?.isOwner) return <PageTitle title={t("Rules")}>{t("Only the owner can edit rules.")}</PageTitle>;
  const rules = [...(q.data ?? [])].sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key));
  return (
    <div>
      <PageTitle title={t("Rules")}>{t("The base instructions the assistant follows for everyone, in Claude or ChatGPT. Markdown.")}</PageTitle>
      <div className="space-y-4">{rules.map((r) => <RuleCard key={r.key} rule={r} />)}</div>
    </div>
  );
}

function RuleCard({ rule }: { rule: { key: string; title: string; content: string; updated_at: string } }) {
  const { t, date, errorMessage } = useT();
  const qc = useQueryClient();
  const [title, setTitle] = useState(rule.title);
  const [content, setContent] = useState(rule.content);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setTitle(rule.title); setContent(rule.content); }, [rule.title, rule.content]);
  const dirty = title !== rule.title || content !== rule.content;
  const save = async () => {
    setBusy(true);
    try { await saveRule(rule.key, title, content); toast.success(t("Rule saved")); qc.invalidateQueries({ queryKey: ["rules"] }); }
    catch (e) { toast.error(errorMessage(e)); }
    setBusy(false);
  };
  return (
    <section className="space-y-3 rounded-2xl bg-card p-5 shadow-soft">
      <div className="flex items-center justify-between gap-2">
        <code className="text-xs text-muted-foreground">{rule.key}</code>
        <span className="text-xs text-muted-foreground">{t("Updated")} {date(rule.updated_at)}</span>
      </div>
      <Input value={title} onChange={(e) => setTitle(e.target.value)} aria-label={t("Title")} />
      <Textarea value={content} onChange={(e) => setContent(e.target.value)} rows={8} className="font-mono text-sm" aria-label={t("Content")} />
      <Button size="sm" disabled={!dirty || busy || !title.trim()} onClick={save}>{t("Save")}</Button>
    </section>
  );
}
