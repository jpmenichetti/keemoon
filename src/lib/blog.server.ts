import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { BLOG_PAGE_SIZE, excerptOf, type BlogCard, type BlogPage, type BlogPost } from "./blog";

// Anonymous readers: publishable key only. The blog_*_public functions return safe columns
// of visible posts, so who published an article never reaches this code.
function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const h = new Headers(init?.headers);
      if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
      h.set("apikey", key);
      return fetch(input, { ...init, headers: h });
    } },
  });
}

export async function fetchBlogPage(language: string | null, page: number): Promise<BlogPage> {
  const safePage = Number.isInteger(page) && page >= 1 && page <= 5000 ? page : 1;
  const lang = language && /^[a-z]{2,3}$/.test(language) ? language : null;
  const { data, error } = await publicClient().rpc("blog_posts_public", {
    ...(lang ? { _language: lang } : {}),
    _limit: BLOG_PAGE_SIZE + 1,
    _offset: (safePage - 1) * BLOG_PAGE_SIZE,
  });
  if (error) throw new Error("Could not load the blog");
  const rows = (Array.isArray(data) ? data : []) as unknown as BlogCard[];
  return {
    posts: rows.slice(0, BLOG_PAGE_SIZE).map((p) => ({ ...p, excerpt: excerptOf(p.excerpt) })),
    page: safePage,
    hasMore: rows.length > BLOG_PAGE_SIZE,
  };
}

export async function fetchBlogPost(slug: string): Promise<BlogPost | null> {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 90) return null;
  const { data, error } = await publicClient().rpc("blog_post_public", { _slug: slug });
  if (error) throw new Error("Could not load the article");
  return (data ?? null) as unknown as BlogPost | null;
}
