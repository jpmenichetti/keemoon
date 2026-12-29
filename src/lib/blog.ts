import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

// Public blog: a published article is a separate snapshot of a completed plan's article.
export const BLOG_TITLE_MAX = 200;
export const BLOG_CONTENT_MAX = 40_000;
export const BLOG_AUTHOR_MAX = 60;
export const BLOG_PAGE_SIZE = 20;

export type BlogCard = { slug: string; title: string; language: string; author_name: string | null; excerpt: string; created_at: string };
export type BlogPost = { slug: string; title: string; content: string; language: string; author_name: string | null; created_at: string };
export type BlogPage = { posts: BlogCard[]; page: number; hasMore: boolean };

// Messages double as translation keys; `slug` is set when the plan already has a published article.
export class BlogError extends Error {
  readonly slug: string | null;
  constructor(message: string, slug: string | null = null) { super(message); this.slug = slug; }
}

export function slugify(title: string) {
  const slug = title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/g, "");
  return slug || "article";
}

const SUFFIX_CHARS = "abcdefghijkmnpqrstuvwxyz23456789";
function randomSuffix() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (b) => SUFFIX_CHARS[b % SUFFIX_CHARS.length]).join("");
}

// Readable and unique: the title plus a short random ending.
export function blogSlug(title: string, suffix = randomSuffix()) {
  return `${slugify(title)}-${suffix}`;
}

export function stripLeadingTitle(content: string) {
  return content.trimStart().startsWith("# ") ? content.trimStart().replace(/^# .*\n?/, "").trimStart() : content;
}

export function normalizeLanguage(code: string | null | undefined) {
  return (code ?? "").toLowerCase().match(/^[a-z]{2,3}/)?.[0] ?? "en";
}

export function excerptOf(markdown: string, max = 180) {
  const text = stripLeadingTitle(markdown)
    .replace(/```[\s\S]*?(```|$)/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    .replace(/[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ") > max * 0.6 ? cut.lastIndexOf(" ") : max).replace(/[\s.,;:]+$/, "")}…`;
}

export type PublishInput = { planId: string; title: string; content: string; language: string; authorName?: string | null | undefined };

// Shared by the app (caller's own client, RLS applies) and the MCP server (service role):
// every query is scoped to userId either way.
function cleanArticle(input: PublishInput) {
  const title = input.title.trim();
  const content = stripLeadingTitle(input.content).trim();
  const author = input.authorName?.trim() || null;
  if (!title) throw new BlogError("Title is required");
  if (!content) throw new BlogError("The article is empty");
  if (title.length > BLOG_TITLE_MAX || content.length > BLOG_CONTENT_MAX || (author?.length ?? 0) > BLOG_AUTHOR_MAX) throw new BlogError("The article is too long to publish");
  return { title, content, author };
}

export async function publishBlogPost(db: SupabaseClient<Database>, userId: string, input: PublishInput): Promise<{ slug: string }> {
  const { title, content, author } = cleanArticle(input);

  const plan = await db.from("plans").select("id, status, is_demo").eq("id", input.planId).eq("user_id", userId).maybeSingle();
  if (plan.error) throw new Error(plan.error.message);
  if (!plan.data) throw new BlogError("Plan not found");
  if (plan.data.status !== "completed" || plan.data.is_demo) throw new BlogError("Only completed plans can be shared");

  const published = async () => {
    const r = await db.from("blog_posts").select("slug").eq("source_plan_id", input.planId).eq("owner_id", userId).maybeSingle();
    if (r.error) throw new Error(r.error.message);
    return r.data?.slug ?? null;
  };
  const existing = await published();
  if (existing) throw new BlogError("This article is already on the blog", existing);

  for (let attempt = 0; attempt < 3; attempt++) {
    const slug = blogSlug(title);
    const r = await db.from("blog_posts").insert({ owner_id: userId, source_plan_id: input.planId, slug, title, content, language: normalizeLanguage(input.language), author_name: author });
    if (!r.error) return { slug };
    if (r.error.code !== "23505") throw new Error(r.error.message);
    const raced = await published();
    if (raced) throw new BlogError("This article is already on the blog", raced);
  }
  throw new Error("Could not create a unique link");
}

// Replaces the public copy in place, so the link already shared keeps working: the slug never
// changes, even when the title does. Leaving authorName undefined keeps the name already shown.
export async function updateBlogPost(db: SupabaseClient<Database>, userId: string, input: PublishInput): Promise<{ slug: string }> {
  const { title, content, author } = cleanArticle(input);
  const post = await db.from("blog_posts").select("slug, hidden").eq("source_plan_id", input.planId).eq("owner_id", userId).maybeSingle();
  if (post.error) throw new Error(post.error.message);
  if (!post.data) throw new BlogError("This article is not on the blog");
  if (post.data.hidden) throw new BlogError("This article was hidden by a moderator and can't be changed");
  const r = await db.from("blog_posts")
    .update({ title, content, language: normalizeLanguage(input.language), ...(input.authorName === undefined ? {} : { author_name: author }) })
    .eq("source_plan_id", input.planId).eq("owner_id", userId).eq("hidden", false).select("slug");
  if (r.error) throw new Error(r.error.message);
  const slug = r.data?.[0]?.slug;
  if (!slug) throw new BlogError("This article is not on the blog");
  return { slug };
}

// Returns false when the plan had no published article. An article a moderator hid stays put,
// so removing and publishing again cannot bring it back.
export async function unpublishBlogPost(db: SupabaseClient<Database>, userId: string, planId: string) {
  const post = await db.from("blog_posts").select("hidden").eq("source_plan_id", planId).eq("owner_id", userId).maybeSingle();
  if (post.error) throw new Error(post.error.message);
  if (!post.data) return false;
  if (post.data.hidden) throw new BlogError("This article was hidden by a moderator and can't be changed");
  const r = await db.from("blog_posts").delete().eq("source_plan_id", planId).eq("owner_id", userId).eq("hidden", false).select("id");
  if (r.error) throw new Error(r.error.message);
  return (r.data ?? []).length > 0;
}
