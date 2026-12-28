import { Link } from "@tanstack/react-router";
import { BookOpen, Copy, Download, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { BlogShare } from "@/components/app/blog-share";
import type { Database } from "@/integrations/supabase/types";

type Plan = Database["public"]["Tables"]["plans"]["Row"];

export function articleMarkdown(plan: Pick<Plan, "article_title" | "article">) {
  const body = plan.article ?? "";
  return plan.article_title && !body.trimStart().startsWith("# ") ? `# ${plan.article_title}\n\n${body}` : body;
}

export function articleFileName(title: string) {
  const slug = title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${slug || "article"}.md`;
}

export function ArticleActions({ plan, showRead = true }: { plan: Plan; showRead?: boolean }) {
  const { t } = useT();
  const md = articleMarkdown(plan);
  const copy = async () => {
    try { await navigator.clipboard.writeText(md); toast.success(t("Copied")); } catch { toast.error(t("Couldn't copy")); }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([md], { type: "text/markdown;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = articleFileName(plan.article_title ?? plan.topic); a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div className="flex flex-wrap gap-2 print:hidden">
      {showRead && <Button asChild size="sm"><Link to="/article/$id" params={{ id: plan.id }}><BookOpen />{t("Read")}</Link></Button>}
      <Button size="sm" variant="outline" onClick={() => void copy()}><Copy />{t("Copy")}</Button>
      <Button size="sm" variant="outline" onClick={download}><Download />{t("Download .md")}</Button>
      {showRead
        ? <Button asChild size="sm" variant="outline"><Link to="/article/$id" params={{ id: plan.id }} search={{ print: true }}><FileText />{t("Download PDF")}</Link></Button>
        : <Button size="sm" variant="outline" onClick={() => window.print()}><FileText />{t("Download PDF")}</Button>}
    </div>
  );
}

export function PlanArticle({ plan }: { plan: Plan }) {
  const { t } = useT();
  if (plan.status !== "completed") return null;
  return (
    <section className="rounded-2xl bg-card p-4 shadow-soft">
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{t("Article")}</p>
      {plan.article ? (
        <>
          <h3 className="mt-1 mb-3 text-lg font-semibold">{plan.article_title ?? plan.topic}</h3>
          <ArticleActions plan={plan} />
          <div className="mt-3"><BlogShare plan={plan} /></div>
        </>
      ) : (
        <p className="mt-1 text-sm text-muted-foreground">{t("Your article will appear here. In Claude, say 'write the article for my {topic} plan'.").replace("{topic}", plan.topic)}</p>
      )}
    </section>
  );
}
