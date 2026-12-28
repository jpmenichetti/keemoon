import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowLeft, EyeOff, Link2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { BlogLoadError, BlogMessage, BlogShell, useBlogDate } from "@/components/app/blog-ui";
import { fetchGate, setBlogPostHidden } from "@/lib/api";
import { excerptOf } from "@/lib/blog";
import { getBlogPost } from "@/lib/blog.functions";
import { useT } from "@/lib/i18n";

const postOptions = (slug: string) =>
  queryOptions({
    queryKey: ["blog", "post", slug],
    queryFn: async () => {
      const post = await getBlogPost({ data: { slug } });
      if (!post) throw notFound();
      return post;
    },
  });

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(postOptions(params.slug)),
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Article · Keemoon blog" }, { name: "robots", content: "noindex" }] };
    const title = `${loaderData.title} · Keemoon`;
    const description = excerptOf(loaderData.content, 160);
    return {
      meta: [
        { title },
        { name: "description", content: description },
        ...(loaderData.author_name ? [{ name: "author", content: loaderData.author_name }] : []),
        { property: "og:title", content: loaderData.title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { property: "article:published_time", content: loaderData.created_at },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: BlogPostPage,
  errorComponent: BlogLoadError,
  notFoundComponent: MissingPost,
});

function MissingPost() {
  const { t } = useT();
  return <BlogMessage title={t("Article not found")} />;
}

function BlogPostPage() {
  const { t, errorMessage } = useT();
  const date = useBlogDate();
  const { slug } = Route.useParams();
  const { data: post } = useSuspenseQuery(postOptions(slug));
  const qc = useQueryClient();
  const navigate = useNavigate();
  const gate = useQuery({ queryKey: ["gate"], queryFn: fetchGate, staleTime: 60_000 });
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(window.location.href.split(/[?#]/)[0] ?? window.location.href); toast.success(t("Link copied")); } catch { toast.error(t("Couldn't copy")); }
  };
  const hide = async () => {
    try { await setBlogPostHidden(post.slug, true); await qc.invalidateQueries({ queryKey: ["blog"] }); await navigate({ to: "/blog" }); } catch (e) { toast.error(errorMessage(e)); }
  };
  return (
    <BlogShell>
      <article lang={post.language} className="article-reading mx-auto max-w-[65ch]">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link to="/blog" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />{t("Back to the blog")}</Link>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => void copyLink()}><Link2 />{t("Copy link")}</Button>
            {gate.data?.isOwner && <Button size="sm" variant="ghost" onClick={() => void hide()}><EyeOff />{t("Hide")}</Button>}
          </div>
        </div>
        <h1 className="font-serif text-3xl font-semibold leading-tight md:text-4xl">{post.title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">{post.author_name && <>{t("By")} {post.author_name} · </>}{date(post.created_at)}</p>
        <div className="prose-lesson mt-8">
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ a: ({ node: _n, ...p }) => <a {...p} target="_blank" rel="noopener noreferrer nofollow ugc" /> }}>{post.content}</ReactMarkdown>
        </div>
        <p className="mt-12 border-t border-border pt-6 text-sm leading-relaxed text-muted-foreground print:hidden">
          {t("Written after a month of learning one topic with Keemoon.")}{" "}
          <Link to="/" className="text-primary underline underline-offset-4">{t("One topic each moon, a little every day.")}</Link>
        </p>
      </article>
    </BlogShell>
  );
}
