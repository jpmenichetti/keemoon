// @vitest-environment node
import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { randomUUID, createHash } from "node:crypto";
import type { Database } from "@/integrations/supabase/types";

// Opt-in: two disposable invited accounts (A shares, B likes). Everything is removed afterwards.
const enabled = process.env['RUN_PLAN_INTEGRATION'] === "1";
describe.skipIf(!enabled)("anonymous shared plans through the MCP endpoint", () => {
  const url = process.env['SUPABASE_URL'] ?? "";
  const adminKey = process.env['SUPABASE_SERVICE_ROLE_KEY'] ?? "";
  const db = createClient<Database>(url || "http://x", adminKey || "x", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (adminKey.startsWith("sb_") && headers.get("Authorization") === `Bearer ${adminKey}`) headers.delete("Authorization");
      headers.set("apikey", adminKey);
      return fetch(input, { ...init, headers });
    } },
  });
  const users = { a: { id: "", email: `share-a-${randomUUID()}@example.com`, key: randomUUID() + randomUUID() }, b: { id: "", email: `share-b-${randomUUID()}@example.com`, key: randomUUID() + randomUUID() } };
  let sharedId = "";
  async function call(who: "a" | "b", name: string, args = {}) {
    const response = await fetch("http://localhost:8080/api/mcp", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${users[who].key}` },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
    });
    expect(response.status).toBe(200);
    const rpc = await response.json();
    return { raw: rpc.result.content[0].text as string, ...JSON.parse(rpc.result.content[0].text), isError: rpc.result.isError };
  }
  const forbidden = (raw: string) => {
    for (const word of ["owner_id", "source_plan_id", users.a.id, users.a.email, "like_count", "likes", "taken_count"]) expect(raw).not.toContain(word);
  };
  beforeAll(async () => {
    for (const u of Object.values(users)) {
      const r = await db.auth.admin.createUser({ email: u.email, email_confirm: true });
      if (r.error || !r.data.user) throw new Error("Could not create disposable account");
      u.id = r.data.user.id;
      await db.from("invites").insert({ email: u.email });
      const kr = await db.from("mcp_keys").insert({ user_id: u.id, key_hash: createHash("sha256").update(u.key).digest("hex") });
      if (kr.error) throw kr.error;
    }
    const plan = await db.from("plans").insert({ user_id: users.a.id, topic: "Source", language: "en", status: "completed" }).select("id").single();
    if (plan.error) throw plan.error;
    const s = await db.from("shared_plans").insert({ owner_id: users.a.id, source_plan_id: plan.data.id, topic: "Shared tides", goal: "Understand tides", language: "en",
      outline: [{ number: 1, title: "Basics", goal: null, bits: [{ type: "concept", practice_format: null, title: "Gravity", objective: "Explain" }, { type: "review", practice_format: null, title: "Review", objective: null }] }], highlights: ["How the moon pulls oceans"] }).select("id").single();
    if (s.error) throw s.error;
    sharedId = s.data.id;
  });
  afterAll(async () => {
    for (const u of Object.values(users)) {
      if (!u.id) continue;
      await db.from("plan_likes").delete().eq("user_id", u.id);
      await db.from("shared_plans").delete().eq("owner_id", u.id);
      for (const table of ["plans", "mcp_keys", "settings", "user_preferences"] as const) await db.from(table).delete().eq("user_id", u.id);
      await db.from("invites").delete().eq("email", u.email);
      await db.auth.admin.deleteUser(u.id);
    }
  });

  it("lists another user's shared plan without owner or counts, and excludes own plans", async () => {
    const b = await call("b", "list_shared_plans", {});
    expect(b.plans.map((p: { id: string }) => p.id)).toContain(sharedId);
    expect(b.plans.find((p: { id: string }) => p.id === sharedId)).toEqual({ id: sharedId, topic: "Shared tides", goal: "Understand tides", language: "en", research_window_months: null, weeks: 1, bits: 2, highlights: ["How the moon pulls oceans"] });
    forbidden(b.raw);
    const a = await call("a", "list_shared_plans", {});
    expect(a.plans.map((p: { id: string }) => p.id)).not.toContain(sharedId);
  });

  it("returns the full outline anonymously", async () => {
    const r = await call("b", "get_shared_plan", { id: sharedId });
    expect(r.outline[0].bits[0].title).toBe("Gravity");
    forbidden(r.raw);
  });

  it("keeps B's likes private and lists them for B only", async () => {
    expect((await call("b", "list_liked_plans")).plans).toEqual([]);
    const like = await db.from("plan_likes").insert({ user_id: users.b.id, shared_plan_id: sharedId });
    expect(like.error).toBeNull();
    const b = await call("b", "list_liked_plans");
    expect(b.plans).toHaveLength(1);
    expect(b.plans[0].already_taken).toBe(false);
    forbidden(b.raw);
    expect((await call("a", "list_liked_plans")).plans).toEqual([]);
    forbidden((await call("a", "list_plans")).raw.replace(users.a.id, ""));
  });

  it("stores source_shared_plan_id internally and marks the liked plan as taken", async () => {
    const r = await call("b", "create_plan", { topic: "Tides for me", goal: "g", language: "es", start_date: "2026-11-17", source_shared_plan_id: sharedId, weeks: [{ number: 1, title: "W", bits: [{ type: "concept", title: "x" }] }] });
    expect(r.plan_id).toBeTruthy();
    const plan = await db.from("plans").select("source_shared_plan_id").eq("id", r.plan_id).single();
    expect(plan.data?.source_shared_plan_id).toBe(sharedId);
    expect((await call("b", "list_plans")).raw).not.toContain("source_shared_plan_id");
    expect((await call("b", "list_liked_plans")).plans[0].already_taken).toBe(true);
  });

  it("hides moderated plans from MCP", async () => {
    await db.from("shared_plans").update({ hidden: true }).eq("id", sharedId);
    expect((await call("b", "list_liked_plans")).plans).toEqual([]);
    expect((await call("b", "get_shared_plan", { id: sharedId })).isError).toBe(true);
    await db.from("shared_plans").update({ hidden: false }).eq("id", sharedId);
  });

  it("unsharing removes the plan and B's like but keeps B's copy", async () => {
    await db.from("shared_plans").delete().eq("id", sharedId);
    expect((await call("b", "list_shared_plans", {})).plans.map((p: { id: string }) => p.id)).not.toContain(sharedId);
    expect((await call("b", "list_liked_plans")).plans).toEqual([]);
    expect((await call("b", "list_plans")).plans.some((p: { topic: string }) => p.topic === "Tides for me")).toBe(true);
  });
});
