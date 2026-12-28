import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowLeft } from "lucide-react";
import { fetchPlanFull } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { PageTitle } from "@/components/app/bits";
import { ArticleActions } from "@/components/app/plan-article";
import { BlogShare } from "@/components/app/blog-share";

export const Route = createFileRoute("/_authenticated/article/$id")({
  validateSearch: (s: Record<string, unknown>): { print?: boolean | undefined } => ({ print: s["print"] === true || s["print"] === "true" ? true : undefined }),
  head: () => ({ meta: [{ title: "Article · Keemoon" }, { name: "description", content: "Read the article written from your completed learning plan." }, { property: "og:title", content: "Article · Keemoon" }, { property: "og:description", content: "Read the article written from your completed learning plan." }, { property: "og:type", content: "article" }, { name: "twitter:card", content: "summary" }] }),
  component: ArticlePage,
});

function ArticlePage() {
  const { t, date } = useT();
  const { id } = Route.useParams();
  const { print } = Route.useSearch();
  const q = useQuery({ queryKey: ["plan", id], queryFn: () => fetchPlanFull(id) });
  const printed = useRef(false);
  const plan = q.data?.plan;
  useEffect(() => {
    if (print && plan?.article && !printed.current) { printed.current = true; setTimeout(() => window.print(), 300); }
  }, [print, plan?.article]);
  if (q.isLoading) return <p className="text-muted-foreground">{t("Loading\u2026")}</p>;
  if (!plan?.article) return <PageTitle title={t("No article yet")}><Link to="/library" className="text-primary underline">{t("Library")}</Link></PageTitle>;
  const body = plan.article.trimStart().startsWith("# ") ? plan.article.replace(/^\s*# .*\n?/, "") : plan.article;
  return (
    <article className="article-reading mx-auto max-w-[65ch] pb-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link to="/plan" search={{ id: plan.id }} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />{t("Back to plan")}</Link>
        <ArticleActions plan={plan} showRead={false} />
      </div>
      <div className="mb-6"><BlogShare plan={plan} /></div>
      <h1 className="font-serif text-3xl font-semibold leading-tight md:text-4xl">{plan.article_title ?? plan.topic}</h1>
      {plan.article_updated_at && <p className="mt-2 text-sm text-muted-foreground">{date(plan.article_updated_at)}</p>}
      <div className="prose-lesson mt-8">
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ a: ({ node: _n, ...p }) => <a {...p} target="_blank" rel="noopener noreferrer" /> }}>{body}</ReactMarkdown>
      </div>
    </article>
  );
}
