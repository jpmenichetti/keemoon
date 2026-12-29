// Keemoon MCP server (stateless Streamable HTTP, JSON-RPC 2.0).
// SECURITY: runs with the service-role client, so EVERY query below must be
// scoped to ctx.userId (directly or via an ownership check on plan/bit).
import { z } from "zod/v4";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { computeStreak, nextBit } from "@/lib/streak";
import { sha256Hex } from "./keys";
import { looksLikeJwt, verifyOAuthToken } from "./oauth";
import { transitionPlan } from "@/lib/plan-lifecycle";
import { BLOG_AUTHOR_MAX, BlogError, publishBlogPost, unpublishBlogPost, updateBlogPost } from "@/lib/blog";

type DB = SupabaseClient<Database>;
type Ctx = { db: DB; userId: string; origin: string };

const SUPPORTED = ["2025-06-18", "2025-03-26"];
const SERVER_INFO = { name: "keemoon", title: "Keemoon", version: "1.0.0" };

const INSTRUCTIONS = [
  "Keemoon is a personal app for learning one topic per month in small daily bits (4 weeks, Mon-Fri lessons plus a Saturday review). You plan the month and write each bit; the user reads them in this chat and in the app.",
  "When the user says 'start a new learning month' (or similar), call get_guide('start_month') and follow it.",
  "For a daily bit, always start with get_next_bit and follow the writing_rules it returns.",
  "Users can queue their next plan, pause the current plan, and resume a paused or abandoned plan; confirm any change to the current plan first.",
  "Users can like anonymous shared plans in the app's Explore page; use list_liked_plans to suggest those topics when starting a month or when asked, and get_shared_plan to adapt one. Never mention who shared a plan.",
  "Every completed plan gets a reader-friendly article saved in Keemoon; see get_guide('article'). After saving one, ask whether the user wants it on the public Keemoon blog and publish it only after a clear yes.",
  "The user's preferences (returned as user_preferences) override the base rules, except the core rules.",
  "When the user states a lasting preference about their bits (e.g. 'from now on, make my bits shorter'), save it with add_preference and confirm in one line. One-off requests are not preferences.",
].join(" ");

class ToolError extends Error {}

function must<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}

async function settingsOf(ctx: Ctx) {
  return must(await ctx.db.from("settings").select("*").eq("user_id", ctx.userId).maybeSingle());
}

async function ownedPlan(ctx: Ctx, planId?: string) {
  let q = ctx.db.from("plans").select("*").eq("user_id", ctx.userId);
  q = planId ? q.eq("id", planId) : q.eq("status", "active");
  const plan = must(await q.maybeSingle());
  if (!plan) throw new ToolError(planId ? `Plan ${planId} not found.` : "There is no active plan. Call list_plans or create_plan.");
  return plan;
}

async function ownedBit(ctx: Ctx, bitId: string) {
  const bit = must(await ctx.db.from("bits").select("*, plans!inner(user_id)").eq("id", bitId).eq("plans.user_id", ctx.userId).maybeSingle());
  if (!bit) throw new ToolError(`Bit ${bitId} not found.`);
  const { plans: _p, ...rest } = bit;
  return rest;
}

function todayIn(tz: string | null | undefined) {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: tz || "UTC" }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "UTC" }).format(new Date());
  }
}

async function userDoneDates(ctx: Ctx) {
  const rows = must(await ctx.db.from("bits").select("completed_at, plans!inner(user_id)").eq("plans.user_id", ctx.userId).not("completed_at", "is", null));
  return (rows ?? []).map((r) => r.completed_at);
}

async function rulesMap(ctx: Ctx) {
  const rows = must(await ctx.db.from("rules").select("key, title, content")) ?? [];
  return new Map(rows.map((r) => [r.key, r]));
}
function joinRules(map: Map<string, { title: string; content: string }>, keys: string[]) {
  return keys.map((k) => map.get(k)).filter(Boolean).map((r) => `## ${r!.title}\n\n${r!.content}`).join("\n\n");
}
async function prefsOf(ctx: Ctx) {
  return must(await ctx.db.from("user_preferences").select("id, text, created_at").eq("user_id", ctx.userId).order("created_at")) ?? [];
}

// Public blog: the published copy of a plan's article, looked up by the caller's own plan.
async function publishedUrl(ctx: Ctx, planId: string) {
  const row = must(await ctx.db.from("blog_posts").select("slug").eq("source_plan_id", planId).eq("owner_id", ctx.userId).maybeSingle());
  return row ? blogUrl(ctx, row.slug) : null;
}
const blogUrl = (ctx: Ctx, slug: string) => `${ctx.origin}/blog/${slug}`;

const uuid = z.string().uuid();
export const ARTICLE_MAX = 40_000;

// Anonymous shared plans: explicit columns only, never owner_id or source_plan_id, and no counts of likes/takes.
const SHARED_COLS = "id, topic, goal, language, research_window_months, outline, highlights, created_at";
type SharedRow = { id: string; topic: string; goal: string | null; language: string; research_window_months: number | null; outline: unknown; highlights: string[] | null; created_at: string };
function outlineOf(row: SharedRow) {
  return Array.isArray(row.outline) ? (row.outline as { bits?: unknown[] }[]) : [];
}
function sharedSummary(row: SharedRow) {
  const weeks = outlineOf(row);
  return { id: row.id, topic: row.topic, goal: row.goal, language: row.language, research_window_months: row.research_window_months, weeks: weeks.length, bits: weeks.reduce((n, w) => n + (Array.isArray(w.bits) ? w.bits.length : 0), 0), highlights: row.highlights ?? [] };
}
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
const bitType = z.enum(["concept", "research", "practice", "review"]);
const practiceFormat = z.enum(["question", "reflection", "challenge"]);
const noteKind = z.enum(["question", "answer", "practice_attempt", "quick_check_answer", "takeaway"]);
const months = z.number().int().min(1).max(60);

type Tool = { name: string; description: string; schema: z.ZodObject; readOnly?: boolean; run: (ctx: Ctx, args: any) => Promise<unknown> };

const tools: Tool[] = [
  {
    name: "get_settings",
    description: "Get the user's settings (timezone, daily_run_time, default_research_window_months). Call at the start of a session. Null values mean first-time setup: ask the user and then call update_settings.",
    schema: z.object({}),
    readOnly: true,
    run: async (ctx) => {
      const s = await settingsOf(ctx);
      return { ui_language: s?.ui_language ?? null, timezone: s?.timezone ?? null, daily_run_time: s?.daily_run_time?.slice(0, 5) ?? null, default_research_window_months: s?.default_research_window_months ?? 3 };
    },
  },
  {
    name: "update_settings",
    description: "Update one or more user settings. Call after asking the user for their timezone (IANA name, e.g. 'Europe/Madrid'), preferred daily time (HH:MM) or default research window in months.",
    schema: z.object({
      timezone: z.string().min(1).optional(),
      daily_run_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM (24h)").optional(),
      default_research_window_months: months.optional(),
    }),
    run: async (ctx, a) => {
      if (a.timezone) {
        try { new Intl.DateTimeFormat("en", { timeZone: a.timezone }); } catch { throw new ToolError(`Unknown timezone '${a.timezone}'. Use an IANA name like 'America/Argentina/Buenos_Aires'.`); }
      }
      const patch: Database["public"]["Tables"]["settings"]["Insert"] = { user_id: ctx.userId, updated_at: new Date().toISOString() };
      if (a.timezone !== undefined) patch.timezone = a.timezone;
      if (a.daily_run_time !== undefined) patch.daily_run_time = a.daily_run_time;
      if (a.default_research_window_months !== undefined) patch.default_research_window_months = a.default_research_window_months;
      must(await ctx.db.from("settings").upsert(patch));
      return { ok: true };
    },
  },
  {
    name: "list_plans",
    description: "List all of the user's learning plans with status and progress. Call to find a plan id or to check whether an active plan exists.",
    schema: z.object({}),
    readOnly: true,
    run: async (ctx) => {
      const plans = must(await ctx.db.from("plans").select("id, topic, status, language, start_date, end_date, bits(status)").eq("user_id", ctx.userId).order("created_at", { ascending: false })) ?? [];
      return { plans: plans.map(({ bits, ...p }) => ({ ...p, done: bits.filter((b) => b.status === "done").length, total: bits.length })) };
    },
  },
  {
    name: "create_plan",
    description: "Create an active or queued 4-week learning plan (typically 6 bits per week: Mon-Fri daily bits and a Saturday review). Call after agreeing topic, goal and outline with the user when they say 'start a new learning month'. Write all titles/objectives in the plan's language. Use mode queue to schedule the next topic; confirm replace_queued to replace a queued plan. To start now, confirm replace_active and choose current_action pause or abandon (default).",
    schema: z.object({
      topic: z.string().min(1),
      goal: z.string().min(1),
      language: z.string().min(2).max(10).describe("Content language code, e.g. 'en' or 'es'"),
      start_date: date,
      research_window_months: months.optional(),
      replace_active: z.boolean().optional(),
      mode: z.enum(["activate", "queue"]).optional(),
      replace_queued: z.boolean().optional(),
      current_action: z.enum(["abandon", "pause"]).optional(),
      source_shared_plan_id: uuid.optional().describe("If the plan was adapted from a shared plan (get_shared_plan), its id."),
      weeks: z.array(z.object({
        number: z.number().int().min(1).max(4),
        title: z.string().min(1),
        goal: z.string().optional(),
        bits: z.array(z.object({
          type: bitType,
          practice_format: practiceFormat.optional(),
          title: z.string().min(1),
          objective: z.string().optional(),
          research_window_months: months.optional(),
        })).min(1).max(7),
      })).min(1).max(4),
    }),
    run: async (ctx, a) => {
      const nums = a.weeks.map((w: { number: number }) => w.number);
      if (new Set(nums).size !== nums.length) throw new ToolError("Week numbers must be unique.");
      const { source_shared_plan_id: sourceId, ...rest } = a;
      if (sourceId) {
        const shared = must(await ctx.db.from("shared_plans").select("id").eq("id", sourceId).eq("hidden", false).maybeSingle());
        if (!shared) throw new ToolError(`Shared plan ${sourceId} not found.`);
      }
      const result = await transitionPlan(ctx.db, ctx.userId, "create", rest);
      if (sourceId && result.plan_id) must(await ctx.db.from("plans").update({ source_shared_plan_id: sourceId }).eq("id", result.plan_id).eq("user_id", ctx.userId));
      return result;
    },
  },
  {
    name: "get_next_bit",
    description: "Get the next bit to teach: the first bit of the active plan (by position) that is pending, presented or skipped, with its week, plan, effective research window, today's date in the user's timezone, recent notes, writing rules, and user preferences. Use at the start of a daily learning session.",
    schema: z.object({}),
    readOnly: true,
    run: async (ctx) => {
      const plan = must(await ctx.db.from("plans").select("*").eq("user_id", ctx.userId).eq("status", "active").maybeSingle());
      const [rmap, prefs] = await Promise.all([rulesMap(ctx), prefsOf(ctx)]);
      const user_preferences = prefs.map((p) => p.text);
      if (!plan) return { no_active_plan: true, writing_rules: joinRules(rmap, ["core", "daily_flow"]), user_preferences };
      const bits = must(await ctx.db.from("bits").select("*").eq("plan_id", plan.id).order("position")) ?? [];
      const bit = nextBit(bits);
      if (!bit) return { plan_complete: true, plan_id: plan.id, writing_rules: joinRules(rmap, ["core", "month_review", "article"]), user_preferences };
      const [week, s, notes, sources] = await Promise.all([
        ctx.db.from("weeks").select("number, title, goal").eq("id", bit.week_id).single(),
        settingsOf(ctx),
        ctx.db.from("notes").select("id, kind, text, claude_response, covered_later_by, created_at, bit_id, bits!notes_bit_id_fkey!inner(title, plan_id)").eq("bits.plan_id", plan.id).order("created_at", { ascending: false }).limit(10),
        ctx.db.from("sources").select("title, url, publisher, published_date, why_it_matters").eq("bit_id", bit.id),
      ]);
      return {
        bit: { ...bit, sources: must(sources) ?? [] },
        week: must(week)!,
        plan: { id: plan.id, topic: plan.topic, goal: plan.goal, language: plan.language },
        effective_research_window_months: bit.research_window_months ?? plan.research_window_months ?? s?.default_research_window_months ?? 3,
        today: todayIn(s?.timezone),
        timezone: s?.timezone ?? null,
        recent_notes: (must(notes) ?? []).map(({ bits: b, ...n }) => ({ ...n, bit_title: b.title })),
        writing_rules: joinRules(rmap, ["core", "daily_flow", `bit_${bit.type}`, "conversation"]),
        user_preferences,
      };
    },
  },
  {
    name: "save_bit_content",
    description: "Save the lesson you wrote for a bit (markdown, in the plan's language), optional hidden reference_answer (for practice/quick checks) and sources. Call right after writing the content, before presenting it. Replaces existing sources and marks the bit presented (unless already done).",
    schema: z.object({
      bit_id: uuid,
      content: z.string().min(1),
      reference_answer: z.string().optional(),
      sources: z.array(z.object({
        title: z.string().min(1), url: z.string().url(), publisher: z.string().optional(),
        published_date: date.optional(), why_it_matters: z.string().optional(),
      })).optional(),
    }),
    run: async (ctx, a) => {
      const bit = await ownedBit(ctx, a.bit_id);
      const patch: Database["public"]["Tables"]["bits"]["Update"] = { content: a.content };
      if (a.reference_answer !== undefined) patch.reference_answer = a.reference_answer;
      if (bit.status !== "done") { patch.status = "presented"; patch.presented_at = new Date().toISOString(); }
      must(await ctx.db.from("bits").update(patch).eq("id", bit.id));
      if (a.sources) {
        must(await ctx.db.from("sources").delete().eq("bit_id", bit.id));
        if (a.sources.length) must(await ctx.db.from("sources").insert(a.sources.map((s: any) => ({
          bit_id: bit.id, title: s.title, url: s.url, publisher: s.publisher ?? null, published_date: s.published_date ?? null, why_it_matters: s.why_it_matters ?? null,
        }))));
      }
      return { ok: true };
    },
  },
  {
    name: "log_note",
    description: "Record something from the session on a bit: a user question, your answer, a practice attempt, a quick-check answer or a takeaway. Call whenever the user answers or asks something worth keeping. Use covered_later_by (a later bit id) when a question will be addressed in a future bit.",
    schema: z.object({ bit_id: uuid, kind: noteKind, text: z.string().min(1), claude_response: z.string().optional(), covered_later_by: uuid.optional() }),
    run: async (ctx, a) => {
      await ownedBit(ctx, a.bit_id);
      if (a.covered_later_by) await ownedBit(ctx, a.covered_later_by);
      const n = must(await ctx.db.from("notes").insert({ bit_id: a.bit_id, kind: a.kind, text: a.text, claude_response: a.claude_response ?? null, covered_later_by: a.covered_later_by ?? null }).select("id").single())!;
      return { note_id: n.id };
    },
  },
  {
    name: "complete_bit",
    description: "Mark a bit done when the user has finished it. A practice bit must already have a practice_attempt note.",
    schema: z.object({ bit_id: uuid }),
    run: async (ctx, a) => {
      const bit = await ownedBit(ctx, a.bit_id);
      if (bit.type === "practice") {
        const n = must(await ctx.db.from("notes").select("id").eq("bit_id", bit.id).eq("kind", "practice_attempt").limit(1));
        if (!n?.length) throw new ToolError("This is a practice bit and has no practice_attempt note yet. Ask the user to attempt it, save it with log_note(kind: 'practice_attempt'), then call complete_bit again.");
      }
      must(await ctx.db.from("bits").update({ status: "done", completed_at: new Date().toISOString() }).eq("id", bit.id));
      return { ok: true };
    },
  },
  {
    name: "skip_bit",
    description: "Mark a bit skipped when the user wants to skip it for now. Skipped bits stay in the queue and come back via get_next_bit.",
    schema: z.object({ bit_id: uuid }),
    run: async (ctx, a) => {
      const bit = await ownedBit(ctx, a.bit_id);
      must(await ctx.db.from("bits").update({ status: "skipped" }).eq("id", bit.id));
      return { ok: true };
    },
  },
  {
    name: "get_progress",
    description: "Get progress for a plan (active plan by default): done/total, per-week done/total, current streak and skipped bits. Call when the user asks how they're doing or at the end of a session.",
    schema: z.object({ plan_id: uuid.optional() }),
    readOnly: true,
    run: async (ctx, a) => {
      const plan = await ownedPlan(ctx, a.plan_id);
      const [weeks, bits, dates] = await Promise.all([
        ctx.db.from("weeks").select("id, number, title").eq("plan_id", plan.id).order("number"),
        ctx.db.from("bits").select("id, week_id, position, day_label, title, status").eq("plan_id", plan.id).order("position"),
        userDoneDates(ctx),
      ]);
      const b = must(bits) ?? [];
      const s = await settingsOf(ctx);
      const tzNow = new Date(todayIn(s?.timezone) + "T12:00:00");
      return {
        plan_id: plan.id, topic: plan.topic, status: plan.status,
        done: b.filter((x) => x.status === "done").length, total: b.length,
        weeks: (must(weeks) ?? []).map((w) => ({ number: w.number, title: w.title, done: b.filter((x) => x.week_id === w.id && x.status === "done").length, total: b.filter((x) => x.week_id === w.id).length })),
        streak: computeStreak(dates, tzNow),
        skipped: b.filter((x) => x.status === "skipped").map(({ id, position, day_label, title }) => ({ id, position, day_label, title })),
      };
    },
  },
  {
    name: "get_history",
    description: "Get every bit (full content, status, sources) and all notes of a plan, optionally filtered by week and note kinds. Default: active plan, all weeks. Call before Saturday reviews and the final review, or to recall what was covered.",
    schema: z.object({ plan_id: uuid.optional(), week: z.number().int().min(1).max(4).optional(), kinds: z.array(noteKind).optional() }),
    readOnly: true,
    run: async (ctx, a) => {
      const plan = await ownedPlan(ctx, a.plan_id);
      let bq = ctx.db.from("bits").select("id, position, day_label, type, practice_format, title, objective, content, reference_answer, status, presented_at, completed_at, week_id, weeks!inner(number, title), sources(title, url, publisher, published_date, why_it_matters)").eq("plan_id", plan.id).order("position");
      if (a.week) bq = bq.eq("weeks.number", a.week);
      const bits = must(await bq) ?? [];
      const ids = bits.map((x) => x.id);
      let notes: unknown[] = [];
      if (ids.length) {
        let nq = ctx.db.from("notes").select("id, bit_id, kind, text, claude_response, covered_later_by, created_at").in("bit_id", ids).order("created_at");
        if (a.kinds?.length) nq = nq.in("kind", a.kinds);
        notes = must(await nq) ?? [];
      }
      return { plan: { id: plan.id, topic: plan.topic, goal: plan.goal, language: plan.language, status: plan.status }, bits, notes };
    },
  },
  {
    name: "save_final_review",
    description: "Save the end-of-month final review (markdown, in the plan's language) and mark the plan completed. Only works once every bit of the plan is done (get_next_bit returns plan_complete); it is refused otherwise. Call after you've written the review with the user.",
    schema: z.object({ plan_id: uuid, content: z.string().min(1), highlights: z.array(z.string().trim().min(1).max(90)).min(1).max(3).optional() }),
    run: async (ctx, a) => {
      let result;
      try { result = await transitionPlan(ctx.db, ctx.userId, "final_review", a); }
      catch (e) {
        // The database refuses to complete a plan while any lesson is not done.
        if (e instanceof Error && e.message.includes("lessons that are not done")) throw new ToolError("This plan still has bits that are not done, so it cannot be completed yet. Call get_next_bit and finish every bit (skipped ones included) before saving the final review.");
        throw e;
      }
      return { ...result, write_article_next: true };
    },
  },
  {
    name: "save_plan_article",
    description: "Save (or overwrite) the reader-friendly markdown article for one of the user's completed plans. Follow get_guide('article') first.",
    schema: z.object({ plan_id: uuid, title: z.string().trim().min(1).max(200), content: z.string().min(1).max(ARTICLE_MAX) }),
    run: async (ctx, a) => {
      const plan = await ownedPlan(ctx, a.plan_id);
      if (plan.status !== "completed") throw new ToolError(`Articles can only be saved for completed plans. This plan is ${plan.status}; finish it and save the final review first.`);
      must(await ctx.db.from("plans").update({ article_title: a.title, article: a.content, article_updated_at: new Date().toISOString() }).eq("id", plan.id).eq("user_id", ctx.userId));
      const published_url = await publishedUrl(ctx, plan.id);
      if (published_url) return { ok: true, published_url, note: "The public blog still shows the earlier version. Ask the user whether to update it; if yes, call update_published_article, which keeps the same link. Never unpublish and publish again to update: that changes the link." };
      return { ok: true, ask_to_publish: true, note: "Ask the user whether they want this article on the public Keemoon blog, with a name or anonymously. Call publish_plan_article only after a clear yes." };
    },
  },
  {
    name: "get_plan_article",
    description: "Get the saved article of one of the user's plans: title, markdown content and updated_at, or article null if none exists.",
    schema: z.object({ plan_id: uuid }),
    readOnly: true,
    run: async (ctx, a) => {
      const plan = await ownedPlan(ctx, a.plan_id);
      if (!plan.article) return { article: null };
      return { title: plan.article_title, content: plan.article, updated_at: plan.article_updated_at, published_url: await publishedUrl(ctx, plan.id) };
    },
  },
  {
    name: "publish_plan_article",
    description: "Publish the saved article of one of the user's completed plans on the public Keemoon blog and return its public link. Anyone on the internet can read it, so call only after the user clearly says yes. Pass author_name only if the user wants a name shown; leave it out to publish anonymously.",
    schema: z.object({ plan_id: uuid, author_name: z.string().trim().min(1).max(BLOG_AUTHOR_MAX).optional() }),
    run: async (ctx, a) => {
      const plan = await ownedPlan(ctx, a.plan_id);
      if (!plan.article) throw new ToolError("This plan has no saved article yet. Follow get_guide('article') and save it with save_plan_article first.");
      try {
        const { slug } = await publishBlogPost(ctx.db, ctx.userId, { planId: plan.id, title: plan.article_title ?? plan.topic, content: plan.article, language: plan.language, authorName: a.author_name });
        return { ok: true, url: blogUrl(ctx, slug), author_name: a.author_name ?? null };
      } catch (e) {
        if (!(e instanceof BlogError)) throw e;
        throw new ToolError(e.slug ? `This article is already on the blog at ${blogUrl(ctx, e.slug)}. To put the current version there, call update_published_article: the link stays the same.` : `${e.message}.`);
      }
    },
  },
  {
    name: "update_published_article",
    description: "Replace the article already on the public Keemoon blog with the plan's currently saved article. The public link stays exactly the same, so links the user already shared keep working. Call after the user agrees to update the published copy. Leave author_name out to keep the name already shown; pass a name to change it, or an empty string to make the article anonymous.",
    schema: z.object({ plan_id: uuid, author_name: z.string().trim().max(BLOG_AUTHOR_MAX).optional() }),
    run: async (ctx, a) => {
      const plan = await ownedPlan(ctx, a.plan_id);
      if (!plan.article) throw new ToolError("This plan has no saved article yet. Follow get_guide('article') and save it with save_plan_article first.");
      try {
        const { slug } = await updateBlogPost(ctx.db, ctx.userId, { planId: plan.id, title: plan.article_title ?? plan.topic, content: plan.article, language: plan.language, authorName: a.author_name });
        return { ok: true, url: blogUrl(ctx, slug), link_unchanged: true };
      } catch (e) {
        if (!(e instanceof BlogError)) throw e;
        throw new ToolError(e.message === "This article is not on the blog" ? "This plan's article is not on the blog yet. After a clear yes from the user, call publish_plan_article." : `${e.message}.`);
      }
    },
  },
  {
    name: "unpublish_plan_article",
    description: "Remove the published copy of a plan's article from the public Keemoon blog; its link stops working. The saved article in Keemoon is kept. Call only when the user asks to take it down. To publish a newer version use update_published_article instead, because publishing again after removing gives the article a different link.",
    schema: z.object({ plan_id: uuid }),
    run: async (ctx, a) => {
      const plan = await ownedPlan(ctx, a.plan_id);
      let removed: boolean;
      try { removed = await unpublishBlogPost(ctx.db, ctx.userId, plan.id); }
      catch (e) { if (e instanceof BlogError) throw new ToolError(`${e.message}.`); throw e; }
      if (!removed) throw new ToolError("This plan's article is not on the blog.");
      return { ok: true };
    },
  },
  {
    name: "cancel_queued_plan",
    description: "Delete the user's queued plan and its weeks/bits after the user asks to cancel it. Does not change the active plan.",
    schema: z.object({}),
    run: (ctx) => transitionPlan(ctx.db, ctx.userId, "cancel_queue"),
  },
  {
    name: "pause_plan",
    description: "Pause a plan (default active), preserving progress. Confirm first: any queued plan activates automatically with a Monday start date.",
    schema: z.object({ plan_id: uuid.optional() }),
    run: (ctx, a) => transitionPlan(ctx.db, ctx.userId, "pause", a),
  },
  {
    name: "resume_plan",
    description: "Resume a paused or abandoned plan with existing progress. If another plan is active, confirm pausing it and set pause_current true. Leaves the queued plan untouched.",
    schema: z.object({ plan_id: uuid, pause_current: z.boolean().optional() }),
    run: (ctx, a) => transitionPlan(ctx.db, ctx.userId, "resume", a),
  },
  {
    name: "list_liked_plans",
    description: "List the anonymous shared plans the user liked in the Keemoon Explore page (id, topic, goal, language, weeks, bits, highlights, plus already_taken if the user already started a plan from it). Call when starting a new month (offer untaken liked topics first) or when the user asks for suggestions from their liked plans.",
    schema: z.object({}),
    readOnly: true,
    run: async (ctx) => {
      const likes = must(await ctx.db.from("plan_likes").select("shared_plan_id, created_at").eq("user_id", ctx.userId).order("created_at", { ascending: false })) ?? [];
      if (!likes.length) return { plans: [] };
      const ids = likes.map((l) => l.shared_plan_id);
      const [rows, taken] = await Promise.all([
        ctx.db.from("shared_plans").select(SHARED_COLS).in("id", ids).eq("hidden", false),
        ctx.db.from("plans").select("source_shared_plan_id").eq("user_id", ctx.userId).in("source_shared_plan_id", ids),
      ]);
      const byId = new Map((must(rows) ?? []).map((r) => [r.id, r as SharedRow]));
      const takenIds = new Set((must(taken) ?? []).map((t) => t.source_shared_plan_id));
      return { plans: ids.filter((id) => byId.has(id)).map((id) => ({ ...sharedSummary(byId.get(id)!), already_taken: takenIds.has(id) })) };
    },
  },
  {
    name: "list_shared_plans",
    description: "Browse anonymous plans other Keemoon users shared, newest first and optionally filtered by language code. Returns id, topic, goal, language, week and bit counts, and highlights.",
    schema: z.object({ language: z.string().min(2).max(10).optional(), limit: z.number().int().min(1).max(50).optional() }),
    readOnly: true,
    run: async (ctx, a) => {
      let q = ctx.db.from("shared_plans").select(SHARED_COLS).eq("hidden", false).neq("owner_id", ctx.userId).order("created_at", { ascending: false }).limit(a.limit ?? 20);
      if (a.language) q = q.eq("language", a.language);
      return { plans: (must(await q) ?? []).map((r) => sharedSummary(r as SharedRow)) };
    },
  },
  {
    name: "get_shared_plan",
    description: "Get the full outline of an anonymous shared plan: weeks with title and goal, and bits with type, practice format, title, and objective. Use when adapting a shared plan into a new learning month.",
    schema: z.object({ id: uuid }),
    readOnly: true,
    run: async (ctx, a) => {
      const row = must(await ctx.db.from("shared_plans").select(SHARED_COLS).eq("id", a.id).eq("hidden", false).maybeSingle()) as SharedRow | null;
      if (!row) throw new ToolError(`Shared plan ${a.id} not found.`);
      return { ...sharedSummary(row), outline: outlineOf(row) };
    },
  },
  {
    name: "get_guide",
    description: "Get the rules for a flow: start_month (when the user says 'start a new learning month'), daily_flow, month_review, article (writing the article for a completed plan) or conversation. Returns the core rules plus that rule, and the user's preferences (which override everything except the core rules).",
    schema: z.object({ topic: z.enum(["start_month", "daily_flow", "month_review", "article", "conversation"]) }),
    readOnly: true,
    run: async (ctx, a) => {
      const [rmap, prefs] = await Promise.all([rulesMap(ctx), prefsOf(ctx)]);
      return { rules: joinRules(rmap, ["core", a.topic]), user_preferences: prefs.map((p) => p.text) };
    },
  },
  {
    name: "list_preferences",
    description: "List the user's saved lasting preferences about how their bits should be, including the preference ids and creation times.",
    schema: z.object({}),
    readOnly: true,
    run: async (ctx) => ({ preferences: await prefsOf(ctx) }),
  },
  {
    name: "add_preference",
    description: "Save a lasting preference when the user states how their bits should be from now on (length, level, tone, examples, frequency of types), e.g. 'Make bits shorter'. Never call for one-off requests like 'explain that again more simply'. Keep the text short.",
    schema: z.object({ text: z.string().trim().min(1).max(300) }),
    run: async (ctx, a) => {
      const r = must(await ctx.db.from("user_preferences").insert({ user_id: ctx.userId, text: a.text }).select("id").single())!;
      return { preference_id: r.id };
    },
  },
  {
    name: "remove_preference",
    description: "Delete one of the user's saved preferences by id (get ids from list_preferences). Call when the user says a preference no longer applies.",
    schema: z.object({ id: uuid }),
    run: async (ctx, a) => {
      const r = must(await ctx.db.from("user_preferences").delete().eq("id", a.id).eq("user_id", ctx.userId).select("id")) ?? [];
      if (!r.length) throw new ToolError(`Preference ${a.id} not found. Call list_preferences to see current ids.`);
      return { ok: true };
    },
  },
];

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Mcp-Protocol-Version, Mcp-Session-Id, Accept",
  "Access-Control-Expose-Headers": "Mcp-Protocol-Version, WWW-Authenticate",
};

const json = (body: unknown, status = 200) => new Response(body === null ? null : JSON.stringify(body), { status, headers: { ...CORS, ...(body === null ? {} : { "Content-Type": "application/json" }) } });
const rpcError = (id: unknown, code: number, message: string) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

export function handleOptions() { return new Response(null, { status: 204, headers: CORS }); }
export function handleGet() { return new Response("Method Not Allowed. Use POST (stateless Streamable HTTP).", { status: 405, headers: { ...CORS, Allow: "POST, OPTIONS" } }); }

function toolTitle(name: string) {
  const words = name.split("_");
  return words.map((word, index) => index === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word).join(" ");
}

// Directory clients require a display title and an explicit read/write safety hint.
export function toolMetadata() {
  return tools.map((tool) => {
    const { $schema: _schema, ...inputSchema } = z.toJSONSchema(tool.schema) as Record<string, unknown>;
    return {
      name: tool.name,
      title: toolTitle(tool.name),
      description: tool.description,
      inputSchema,
      annotations: { readOnlyHint: !!tool.readOnly, destructiveHint: !tool.readOnly },
    };
  });
}

type Auth = { ctx: Ctx } | { error: "missing" | "invalid" };

// Accepts an OAuth access token (Google sign-in via Claude) or a personal MCP key.
async function authenticate(request: Request): Promise<Auth> {
  const url = new URL(request.url);
  const bearer = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  const key = (bearer ?? url.searchParams.get("key") ?? "").trim();
  if (!key) return { error: "missing" };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as DB;
  let userId: string | null = null;
  let viaKey = false;
  if (looksLikeJwt(key)) {
    userId = await verifyOAuthToken(key);
    // Tokens outlive account deletion; reject subjects that no longer exist.
    if (userId) {
      const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);
      if (error || !data?.user) userId = null;
    }
  } else {
    const { data: row } = await db.from("mcp_keys").select("user_id").eq("key_hash", await sha256Hex(key)).maybeSingle();
    userId = row?.user_id ?? null;
    viaKey = true;
  }
  if (!userId) return { error: "invalid" };
  if (viaKey) await db.from("mcp_keys").update({ last_used_at: new Date().toISOString() }).eq("user_id", userId);
  return { ctx: { db, userId, origin: url.origin } };
}

async function handleMessage(ctx: Ctx, msg: any): Promise<object | null> {
  const id = msg?.id;
  const isNotification = id === undefined || id === null;
  if (msg?.jsonrpc !== "2.0" || typeof msg?.method !== "string") return rpcError(id, -32600, "Invalid Request");
  switch (msg.method) {
    case "initialize": {
      const requested = msg.params?.protocolVersion;
      return { jsonrpc: "2.0", id, result: {
        protocolVersion: SUPPORTED.includes(requested) ? requested : SUPPORTED[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions: INSTRUCTIONS,
      } };
    }
    case "ping": return isNotification ? null : { jsonrpc: "2.0", id, result: {} };
    case "tools/list":
      return { jsonrpc: "2.0", id, result: { tools: toolMetadata() } };
    case "tools/call": {
      const tool = tools.find((t) => t.name === msg.params?.name);
      if (!tool) return rpcError(id, -32602, `Unknown tool: ${msg.params?.name}`);
      const parsed = tool.schema.safeParse(msg.params?.arguments ?? {});
      const text = (v: unknown, isError = false) => ({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: JSON.stringify(v) }], isError } });
      if (!parsed.success) return text({ error: "Invalid arguments", issues: parsed.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`) }, true);
      try { return text(await tool.run(ctx, parsed.data)); }
      catch (e) {
        if (e instanceof ToolError) return text({ error: e.message }, true);
        console.error("mcp tool error", tool.name, e);
        return text({ error: `Internal error: ${(e as Error).message}` }, true);
      }
    }
    default:
      if (isNotification) return null; // notifications/initialized etc.
      return rpcError(id, -32601, `Method not found: ${msg.method}`);
  }
}

export async function handlePost(request: Request) {
  let body: any;
  try { body = await request.json(); } catch { return json(rpcError(null, -32700, "Parse error"), 400); }
  const auth = await authenticate(request);
  const rid = Array.isArray(body) ? null : body?.id;
  if ("error" in auth) {
    const origin = new URL(request.url).origin;
    return new Response(JSON.stringify(rpcError(rid, -32001, "Unauthorized: sign in with Google to connect Keemoon, or use a valid personal connector URL from the Setup page.")), {
      status: 401,
      headers: { ...CORS, "Content-Type": "application/json", "WWW-Authenticate": `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource/api/mcp"` },
    });
  }
  const ctx = auth.ctx;
  if (Array.isArray(body)) {
    const out = (await Promise.all(body.map((m) => handleMessage(ctx, m)))).filter(Boolean);
    return out.length ? json(out) : new Response(null, { status: 202, headers: CORS });
  }
  const res = await handleMessage(ctx, body);
  return res ? json(res) : new Response(null, { status: 202, headers: CORS });
}
