import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";
import { publishBlogPost, unpublishBlogPost, updateBlogPost, type PublishInput } from "@/lib/blog";

export type Plan = Database["public"]["Tables"]["plans"]["Row"];
export type Week = Database["public"]["Tables"]["weeks"]["Row"];
export type Bit = Database["public"]["Tables"]["bits"]["Row"];
export type Source = Database["public"]["Tables"]["sources"]["Row"];
export type Note = Database["public"]["Tables"]["notes"]["Row"];
export type Settings = Database["public"]["Tables"]["settings"]["Row"];
export type BitType = Database["public"]["Enums"]["bit_type"];

function check<T>(r: { data: T; error: unknown }): T {
  if (r.error) throw r.error;
  return r.data;
}

function list<T>(r: { data: T[] | null; error: unknown }): T[] {
  if (r.error) throw r.error;
  return r.data ?? [];
}

export async function getUserId() {
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

export async function fetchGate() {
  const { data: u } = await supabase.auth.getUser();
  const roles = u.user
    ? list(await supabase.from("user_roles").select("role").eq("user_id", u.user.id))
    : [];
  return {
    email: u.user?.email ?? "",
    isOwner: roles.some((r) => r.role === "owner"),
  };
}

export async function fetchPlanFull(planId?: string) {
  let q = supabase.from("plans").select("*");
  q = planId ? q.eq("id", planId) : q.eq("status", "active");
  const plan = check(await q.maybeSingle());
  if (!plan) return null;
  const [weeks, bits] = await Promise.all([
    supabase.from("weeks").select("*").eq("plan_id", plan.id).order("number"),
    supabase.from("bits").select("*").eq("plan_id", plan.id).order("position"),
  ]);
  return { plan, weeks: list(weeks), bits: list(bits) };
}

export async function fetchAllDoneDates() {
  const rows = list(
    await supabase.from("bits").select("completed_at").not("completed_at", "is", null),
  );
  return rows.map((r) => r.completed_at);
}

export async function fetchBit(id: string) {
  const bit = check(await supabase.from("bits").select("*").eq("id", id).maybeSingle());
  if (!bit) return null;
  const [sources, notes, plan, siblings] = await Promise.all([
    supabase.from("sources").select("*").eq("bit_id", id),
    supabase.from("notes").select("*").eq("bit_id", id).order("created_at"),
    supabase.from("plans").select("*").eq("id", bit.plan_id).single(),
    supabase
      .from("bits")
      .select("id, position, status, week_id, day_label")
      .eq("plan_id", bit.plan_id)
      .order("position"),
  ]);
  return {
    bit,
    sources: list(sources),
    notes: list(notes),
    plan: check(plan)!,
    siblings: list(siblings),
  };
}

export async function updateBit(id: string, patch: Database["public"]["Tables"]["bits"]["Update"]) {
  check(await supabase.from("bits").update(patch).eq("id", id));
}

// Swap two bits' slots (position, week and day label) so the schedule stays intact.
export async function swapBits(
  a: Pick<Bit, "id" | "position" | "week_id" | "day_label">,
  b: Pick<Bit, "id" | "position" | "week_id" | "day_label">,
) {
  await updateBit(a.id, { position: b.position, week_id: b.week_id, day_label: b.day_label });
  await updateBit(b.id, { position: a.position, week_id: a.week_id, day_label: a.day_label });
}

export async function fetchLibrary() {
  return check(
    await supabase
      .from("plans")
      .select("*, bits(status)")
      .in("status", ["completed", "abandoned", "paused"])
      .order("created_at", { ascending: false }),
  );
}

export async function fetchSettings() {
  const uid = await getUserId();
  if (!uid) return null;
  return check(await supabase.from("settings").select("*").eq("user_id", uid).maybeSingle());
}

export async function saveSettings(patch: Partial<Settings>) {
  const uid = await getUserId();
  if (!uid) throw new Error("Not signed in");
  check(
    await supabase
      .from("settings")
      .upsert({ ...patch, user_id: uid, updated_at: new Date().toISOString() }),
  );
}


export async function fetchRules() {
  return check(await supabase.from("rules").select("*").order("key"));
}
export async function saveRule(key: string, title: string, content: string) {
  check(await supabase.from("rules").update({ title, content, updated_at: new Date().toISOString() }).eq("key", key));
}

export async function fetchPreferences() {
  return check(await supabase.from("user_preferences").select("*").order("created_at"));
}
export async function addPreference(text: string) {
  const uid = await getUserId();
  check(await supabase.from("user_preferences").insert({ user_id: uid!, text: text.trim() }));
}
export async function updatePreference(id: string, text: string) {
  check(await supabase.from("user_preferences").update({ text: text.trim() }).eq("id", id));
}
export async function removePreference(id: string) {
  check(await supabase.from("user_preferences").delete().eq("id", id));
}

export async function fetchQueuedPlan() {
  return check(await supabase.from("plans").select("*").eq("status", "queued").maybeSingle());
}

export async function fetchLatestCompletedPlan() {
  return check(await supabase.from("plans").select("*").eq("status", "completed").order("completed_at", { ascending: false, nullsFirst: false }).limit(1).maybeSingle());
}

export async function fetchCardCounts(id: string) {
  const [weeks, bits] = await Promise.all([
    supabase.from("weeks").select("id").eq("plan_id", id),
    supabase.from("bits").select("status").eq("plan_id", id),
  ]);
  return { weeks: list(weeks).length, bits: list(bits).filter(b => b.status === "done").length };
}

export async function savePlanHighlights(id: string, highlights: string[]) {
  const result = check(await supabase.from("plans").update({ highlights }).eq("id", id).eq("status", "completed").select("id").single());
  if (!result) throw new Error("Plan not found");
}

export async function fetchDisplayName() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  return String(data.user?.user_metadata['full_name'] ?? data.user?.user_metadata['name'] ?? "");
}

// Anonymous shared plans: reads go through security-definer functions that never return who shared them.
export type SharedBit = { type: BitType; practice_format: string | null; title: string; objective: string | null };
export type SharedWeek = { number: number; title: string; goal: string | null; bits: SharedBit[] };
export type SharedCard = { id: string; topic: string; goal: string | null; language: string; weeks: number; bits: number; highlights: string[]; created_at: string; hidden: boolean; liked: boolean };
export type SharedDetail = SharedCard & { outline: SharedWeek[] };

export async function fetchExplore() {
  return (check(await supabase.rpc("explore_plans")) ?? []) as unknown as SharedCard[];
}
export async function fetchExplorePlan(id: string) {
  return (check(await supabase.rpc("explore_plan", { _id: id })) ?? null) as unknown as SharedDetail | null;
}
export async function setLike(id: string, liked: boolean) {
  const uid = await getUserId();
  if (!uid) throw new Error("Not signed in");
  if (liked) {
    const r = await supabase.from("plan_likes").insert({ user_id: uid, shared_plan_id: id });
    if (r.error && r.error.code !== "23505") throw r.error;
  } else check(await supabase.from("plan_likes").delete().eq("user_id", uid).eq("shared_plan_id", id));
}
export async function setSharedHidden(id: string, hidden: boolean) {
  check(await supabase.rpc("set_shared_plan_hidden", { _id: id, _hidden: hidden }));
}
export async function fetchMyShares() {
  return check(await supabase.rpc("my_shared_plans")) ?? [];
}
export async function sharePlan(planId: string, topic: string, goal: string, outline: SharedWeek[], highlights: string[]) {
  return check(await supabase.rpc("share_plan", { _plan_id: planId, _topic: topic, _goal: goal, _outline: outline as unknown as Json, _highlights: highlights }));
}
export async function unsharePlan(id: string) {
  check(await supabase.rpc("unshare_plan", { _id: id }));
}

// Public blog: authors publish and remove their own copies under RLS; moderation is owner-only RPCs.
export async function fetchMyBlogPosts() {
  const uid = await getUserId();
  if (!uid) return [];
  return list(await supabase.from("blog_posts").select("source_plan_id, slug, hidden").eq("owner_id", uid));
}
export async function publishArticle(input: PublishInput) {
  const uid = await getUserId();
  if (!uid) throw new Error("Not signed in");
  return publishBlogPost(supabase, uid, input);
}
// The author's own published copy, to start an update from.
export async function fetchMyBlogPost(planId: string) {
  const uid = await getUserId();
  if (!uid) return null;
  return check(await supabase.from("blog_posts").select("slug, title, content, language, author_name").eq("source_plan_id", planId).eq("owner_id", uid).maybeSingle());
}
export async function updateArticle(input: PublishInput) {
  const uid = await getUserId();
  if (!uid) throw new Error("Not signed in");
  return updateBlogPost(supabase, uid, input);
}
export async function unpublishArticle(planId: string) {
  const uid = await getUserId();
  if (!uid) throw new Error("Not signed in");
  await unpublishBlogPost(supabase, uid, planId);
}
export async function fetchHiddenBlogPosts() {
  return (check(await supabase.rpc("blog_hidden_posts")) ?? []) as unknown as { slug: string; title: string; created_at: string }[];
}
export async function setBlogPostHidden(slug: string, hidden: boolean) {
  check(await supabase.rpc("set_blog_post_hidden", { _slug: slug, _hidden: hidden }));
}
