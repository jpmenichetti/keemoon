import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { BlogError, blogSlug, excerptOf, publishBlogPost, stripLeadingTitle, unpublishBlogPost, updateBlogPost } from "./blog";

type Row = Record<string, unknown>;
// Minimal stand-in for the database client: filters by .eq and records inserts.
function fakeDb(tables: { plans: Row[]; blog_posts: Row[] }) {
  const from = (name: "plans" | "blog_posts") => {
    const filters: [string, unknown][] = [];
    let patch: Row | null = null;
    const rows = () => tables[name].filter((r) => filters.every(([k, v]) => r[k] === v));
    const q = {
      select: () => q,
      eq: (k: string, v: unknown) => { filters.push([k, v]); return q; },
      maybeSingle: async () => ({ data: rows()[0] ?? null, error: null }),
      insert: async (row: Row) => { tables[name].push(row); return { error: null }; },
      update: (changes: Row) => { patch = changes; return q; },
      then: (resolve: (result: { data: Row[]; error: null }) => void) => {
        const hit = rows();
        if (patch) for (const row of hit) Object.assign(row, patch);
        resolve({ data: hit, error: null });
      },
    };
    return q;
  };
  return { from } as unknown as SupabaseClient<Database>;
}
const input = { planId: "p1", title: "¿Qué es la IA? Año 1", content: "# ¿Qué es la IA? Año 1\n\nFirst paragraph.", language: "es-CL" };

describe("blog links", () => {
  it("builds a readable address from the title plus a unique ending", () => {
    expect(blogSlug("¿Qué es la IA? Año 1", "abc234")).toBe("que-es-la-ia-ano-1-abc234");
    expect(blogSlug("¿Qué es la IA?")).not.toBe(blogSlug("¿Qué es la IA?"));
    expect(blogSlug("!!!", "abc234")).toBe("article-abc234");
  });
});

describe("publishing an article to the blog", () => {
  it("publishes a completed plan's article anonymously when no name is given", async () => {
    const tables = { plans: [{ id: "p1", user_id: "u1", status: "completed", is_demo: false }], blog_posts: [] as Row[] };
    const { slug } = await publishBlogPost(fakeDb(tables), "u1", { ...input, authorName: "   " });
    expect(tables.blog_posts).toHaveLength(1);
    expect(tables.blog_posts[0]).toMatchObject({ owner_id: "u1", source_plan_id: "p1", slug, title: "¿Qué es la IA? Año 1", content: "First paragraph.", language: "es", author_name: null });
  });
  it("shows the name the author chose", async () => {
    const tables = { plans: [{ id: "p1", user_id: "u1", status: "completed", is_demo: false }], blog_posts: [] as Row[] };
    await publishBlogPost(fakeDb(tables), "u1", { ...input, authorName: " Juan Pablo " });
    expect(tables.blog_posts[0]?.["author_name"]).toBe("Juan Pablo");
  });
  it("refuses plans that are not completed", async () => {
    const tables = { plans: [{ id: "p1", user_id: "u1", status: "paused", is_demo: false }], blog_posts: [] as Row[] };
    await expect(publishBlogPost(fakeDb(tables), "u1", input)).rejects.toThrow("Only completed plans can be shared");
    expect(tables.blog_posts).toHaveLength(0);
  });
  it("refuses another person's plan", async () => {
    const tables = { plans: [{ id: "p1", user_id: "someone-else", status: "completed", is_demo: false }], blog_posts: [] as Row[] };
    await expect(publishBlogPost(fakeDb(tables), "u1", input)).rejects.toThrow("Plan not found");
    expect(tables.blog_posts).toHaveLength(0);
  });
  it("keeps one published article per plan", async () => {
    const tables = { plans: [{ id: "p1", user_id: "u1", status: "completed", is_demo: false }], blog_posts: [{ source_plan_id: "p1", owner_id: "u1", slug: "old-abc234" }] as Row[] };
    const error = await publishBlogPost(fakeDb(tables), "u1", input).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(BlogError);
    expect((error as BlogError).slug).toBe("old-abc234");
    expect(tables.blog_posts).toHaveLength(1);
  });
});

describe("updating an article on the blog", () => {
  const plans = [{ id: "p1", user_id: "u1", status: "completed", is_demo: false }];
  const published = () => ({ source_plan_id: "p1", owner_id: "u1", slug: "old-title-abc234", title: "Old title", content: "Old text.", language: "en", author_name: "Juan Pablo", hidden: false });

  it("replaces the text and keeps the same link, even when the title changes", async () => {
    const tables = { plans, blog_posts: [published()] as Row[] };
    const { slug } = await updateBlogPost(fakeDb(tables), "u1", input);
    expect(slug).toBe("old-title-abc234");
    expect(tables.blog_posts).toHaveLength(1);
    expect(tables.blog_posts[0]).toMatchObject({ slug: "old-title-abc234", title: "¿Qué es la IA? Año 1", content: "First paragraph.", language: "es", author_name: "Juan Pablo" });
  });
  it("makes the article anonymous when the name is cleared", async () => {
    const tables = { plans, blog_posts: [published()] as Row[] };
    await updateBlogPost(fakeDb(tables), "u1", { ...input, authorName: "  " });
    expect(tables.blog_posts[0]?.["author_name"]).toBeNull();
  });
  it("refuses an article that is not on the blog or belongs to someone else", async () => {
    await expect(updateBlogPost(fakeDb({ plans, blog_posts: [] }), "u1", input)).rejects.toThrow("This article is not on the blog");
    const tables = { plans, blog_posts: [published()] as Row[] };
    await expect(updateBlogPost(fakeDb(tables), "someone-else", input)).rejects.toThrow("This article is not on the blog");
    expect(tables.blog_posts[0]?.["title"]).toBe("Old title");
  });
  it("refuses an article a moderator hid", async () => {
    const tables = { plans, blog_posts: [{ ...published(), hidden: true }] as Row[] };
    await expect(updateBlogPost(fakeDb(tables), "u1", input)).rejects.toThrow("hidden by a moderator");
    expect(tables.blog_posts[0]?.["title"]).toBe("Old title");
  });
});

describe("removing an article from the blog", () => {
  it("keeps an article a moderator hid, so it cannot be published again", async () => {
    const tables = { plans: [{ id: "p1", user_id: "u1", status: "completed", is_demo: false }], blog_posts: [{ source_plan_id: "p1", owner_id: "u1", slug: "old-abc234", hidden: true }] as Row[] };
    await expect(unpublishBlogPost(fakeDb(tables), "u1", "p1")).rejects.toThrow("hidden by a moderator");
    await expect(publishBlogPost(fakeDb(tables), "u1", input)).rejects.toThrow("already on the blog");
    expect(tables.blog_posts).toHaveLength(1);
  });
});

describe("blog previews", () => {
  it("drops the repeated title and markdown marks", () => {
    expect(stripLeadingTitle("# Title\n\nBody")).toBe("Body");
    expect(excerptOf("# Title\n\n## Intro\n\nRobots **scale** [movement](https://example.com).")).toBe("Intro Robots scale movement.");
  });
});
