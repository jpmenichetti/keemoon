import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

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
  const invited = check(await supabase.rpc("is_invited"));
  const roles = u.user
    ? list(await supabase.from("user_roles").select("role").eq("user_id", u.user.id))
    : [];
  return {
    email: u.user?.email ?? "",
    invited: !!invited,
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

export async function fetchInvites() {
  return check(await supabase.from("invites").select("*").order("created_at"));
}
export async function addInvite(email: string) {
  const uid = await getUserId();
  check(await supabase.from("invites").insert({ email: email.trim().toLowerCase(), invited_by: uid }));
}
export async function removeInvite(id: string) {
  check(await supabase.from("invites").delete().eq("id", id));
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
