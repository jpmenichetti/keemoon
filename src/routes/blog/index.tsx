import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Eye } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { BlogLoadError, BlogMessage, BlogShell, useBlogDate } from "@/components/app/blog-ui";
import { languageName } from "@/components/app/explore-ui";
import { fetchGate, fetchHiddenBlogPosts, setBlogPostHidden } from "@/lib/api";
import { listBlogPosts } from "@/lib/blog.functions";
import { useT } from "@/lib/i18n";

const DESCRIPTION = "Articles written by Keemoon learners after a month with one topic.";

const listOptions = (lang: string | null, page: number) =>
  queryOptions({ queryKey: ["blog", "list", lang ?? "all", page], queryFn: () => listBlogPosts({ data: { language: lang, page } }) });

export const Route = createFileRoute("/blog/")({
  validateSearch: (s: Record<string, unknown>): { lang?: "en" | "es"; page?: number } => {
    const lang = s["lang"];
    const page = Number(s["page"]);
    return { ...(lang === "en" || lang === "es" ? { lang } : {}), ...(Number.isInteger(page) && page > 1 ? { page } : {}) };
  },
  loaderDeps: ({ search }) => ({ lang: search.lang ?? null, page: search.page ?? 1 }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(listOptions(deps.lang, deps.page)),
  head: () => ({
    meta: [
      { title: "Blog · Keemoon" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Blog · Keemoon" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BlogIndex,
  errorComponent: BlogLoadError,
  notFoundComponent: MissingPage,
});

function MissingPage() {
  const { t } = useT();
  return <BlogMessage title={t("Page not found")} />;
}

function BlogIndex() {
  const { t } = useT();
  const date = useBlogDate();
  const { lang, page } = Route.useLoaderDeps();
  const { data } = useSuspenseQuery(listOptions(lang, page));
  const pageSearch = (n: number) => ({ ...(lang ? { lang } : {}), ...(n > 1 ? { page: n } : {}) });
  const chip = (value: "en" | "es" | null, text: string) => (
    <Button asChild size="sm" variant={lang === value ? "secondary" : "ghost"}>
      <Link to="/blog" search={value ? { lang: value } : {}} {...(lang === value ? { "aria-current": "page" as const } : {})}>{text}</Link>
    </Button>
  );
  return (
    <BlogShell>
      <h1 className="text-4xl font-semibold">{t("Blog")}</h1>
      <p className="mt-3 font-serif text-lg leading-relaxed text-muted-foreground">{t(DESCRIPTION)}</p>
      <nav aria-label={t("Language")} className="mt-6 flex flex-wrap gap-1">
        {chip(null, t("All"))}
        {chip("en", "English")}
        {chip("es", "Español")}
      </nav>
      {data.posts.length === 0 ? <p className="mt-8 text-muted-foreground">{t("No articles yet.")}</p> : (
        <ul className="mt-8 divide-y divide-border">
          {data.posts.map((p) => (
            <li key={p.slug} className="py-6 first:pt-0">
              <Link to="/blog/$slug" params={{ slug: p.slug }} className="group block">
                <p className="text-xs text-muted-foreground">
                  <span className="rounded-full bg-secondary px-2 py-0.5 font-medium text-foreground">{languageName(p.language)}</span>
                  <span className="ml-2">{date(p.created_at)}</span>
                  {p.author_name && <span> · {t("By")} {p.author_name}</span>}
                </p>
                <h2 className="mt-2 text-2xl font-semibold leading-snug group-hover:text-primary">{p.title}</h2>
                <p className="mt-2 font-serif leading-relaxed text-muted-foreground">{p.excerpt}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {(page > 1 || data.hasMore) && (
        <nav aria-label={t("Pages")} className="mt-8 flex justify-between gap-2">
          {page > 1 ? <Button asChild variant="outline" size="sm"><Link to="/blog" search={pageSearch(page - 1)}>{t("Newer")}</Link></Button> : <span />}
          {data.hasMore && <Button asChild variant="outline" size="sm"><Link to="/blog" search={pageSearch(page + 1)}>{t("Older")}</Link></Button>}
        </nav>
      )}
      <HiddenPosts />
    </BlogShell>
  );
}

// Moderation: only the app owner sees hidden articles and can show them again.
function HiddenPosts() {
  const { t, errorMessage } = useT();
  const qc = useQueryClient();
  const gate = useQuery({ queryKey: ["gate"], queryFn: fetchGate, staleTime: 60_000 });
  const hidden = useQuery({ queryKey: ["blog", "hidden"], queryFn: fetchHiddenBlogPosts, enabled: gate.data?.isOwner === true });
  if (!hidden.data?.length) return null;
  return (
    <section className="mt-12 rounded-2xl bg-card p-4 shadow-soft">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{t("Hidden")}</h2>
      <ul className="mt-2 divide-y divide-border">
        {hidden.data.map((p) => (
          <li key={p.slug} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2">
            <span className="min-w-0 truncate text-sm">{p.title}</span>
            <Button variant="ghost" size="sm" onClick={async () => {
              try { await setBlogPostHidden(p.slug, false); await qc.invalidateQueries({ queryKey: ["blog"] }); } catch (e) { toast.error(errorMessage(e)); }
            }}><Eye />{t("Unhide")}</Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
