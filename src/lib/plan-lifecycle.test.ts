// @vitest-environment node
import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { randomUUID, createHash } from "node:crypto";
import type { Database } from "@/integrations/supabase/types";

// Explicit opt-in: these tests exercise the real endpoint with a disposable
// invited account, never an existing user's plans. All data is removed afterwards.
const enabled = process.env['RUN_PLAN_INTEGRATION'] === "1";
describe.skipIf(!enabled)("plan lifecycle through the MCP endpoint", () => {
  const url = process.env['SUPABASE_URL'] ?? "";
  const adminKey = process.env['SUPABASE_SERVICE_ROLE_KEY'] ?? "";
  const db = enabled ? createClient<Database>(url, adminKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (adminKey.startsWith("sb_") && headers.get("Authorization") === `Bearer ${adminKey}`) headers.delete("Authorization");
      headers.set("apikey", adminKey);
      return fetch(input, { ...init, headers });
    } },
  }) : null;
  let userId = "";
  const email = `plan-test-${randomUUID()}@example.com`;
  const key = randomUUID() + randomUUID();
  let a = "", b = "", c = "";
  const requireDb = () => { if (!db) throw new Error("Integration access unavailable"); return db; };
  async function call(name: string, args = {}) {
    const response = await fetch("http://localhost:8080/api/mcp", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
    });
    expect(response.status).toBe(200);
    const rpc = await response.json();
    return { ...JSON.parse(rpc.result.content[0].text), isError: rpc.result.isError };
  }
  const outline = (topic: string, extra = {}) => ({ topic, goal: "Test lifecycle", language: "en", start_date: "2026-11-02", weeks: [{ number: 1, title: "Week", bits: [{ type: "concept", title: "First", objective: "Test" }, { type: "concept", title: "Second" }] }], ...extra });
  async function plans() { return (await call("list_plans")).plans as { id: string; status: string; start_date: string; end_date: string; done: number }[]; }
  beforeAll(async () => {
    const db = requireDb();
    const r = await db.auth.admin.createUser({ email, email_confirm: true });
    if (r.error || !r.data.user) throw new Error("Could not create disposable account");
    userId = r.data.user.id;
    const invite = await db.from("invites").insert({ email });
    if (invite.error && invite.error.code !== "23505") throw invite.error;
    const hash = createHash("sha256").update(key).digest("hex");
    const kr = await db.from("mcp_keys").insert({ user_id: userId, key_hash: hash });
    if (kr.error) throw kr.error;
    expect((await call("update_settings", { timezone: "Pacific/Kiritimati" })).ok).toBe(true);
  });
  afterAll(async () => {
    const db = requireDb();
    if (userId) {
      for (const table of ["plans", "mcp_keys", "settings", "user_preferences"] as const) {
        const { error } = await db.from(table).delete().eq("user_id", userId);
        if (error) throw error;
      }
      await db.from("invites").delete().eq("email", email);
      const r = await db.auth.admin.deleteUser(userId);
      if (r.error) throw r.error;
    }
  });
  it("queues a new plan without changing the active one", async () => {
    a = (await call("create_plan", outline("Active"))).plan_id;
    b = (await call("create_plan", outline("Queued", { mode: "queue" }))).plan_id;
    const rows = await plans();
    expect(rows.find(p => p.id === a)?.status).toBe("active");
    expect(rows.find(p => p.id === b)?.status).toBe("queued");
  });
  it("refuses a second active plan without replace_active", async () => {
    expect((await call("create_plan", outline("Refused"))).isError).toBe(true);
    expect((await plans()).filter(p => p.status === "active")).toHaveLength(1);
  });
  it("refuses a second queued plan without replace_queued", async () => {
    expect((await call("create_plan", outline("Refused queue", { mode: "queue" }))).isError).toBe(true);
    expect((await plans()).filter(p => p.status === "queued")).toHaveLength(1);
  });
  it("enforces the one-active limit in the database", async () => {
    const r = await requireDb().from("plans").insert({ user_id: userId, topic: "Forbidden", status: "active" });
    expect(r.error?.code).toBe("23505");
  });
  it("enforces the one-queued limit in the database", async () => {
    const r = await requireDb().from("plans").insert({ user_id: userId, topic: "Forbidden", status: "queued" });
    expect(r.error?.code).toBe("23505");
  });
  it("refuses the final review while any lesson is not done", async () => {
    const refused = await call("save_final_review", { plan_id: a, content: "Review" });
    expect(refused.isError).toBe(true);
    expect((await plans()).find(p => p.id === a)?.status).toBe("active");
    const direct = await requireDb().from("plans").update({ status: "completed" }).eq("id", a);
    expect(direct.error?.code).toBe("23514");
    expect((await requireDb().from("bits").update({ status: "done" }).eq("plan_id", a)).error).toBeNull();
  });
  it("activates the queued plan on final review starting today locally with a 28-day estimate", async () => {
    const result = await call("save_final_review", { plan_id: a, content: "Review", highlights: ["How surgical robots scale and filter movement"] });
    const completed = await requireDb().from("plans").select("highlights, completed_at").eq("id", a).single();
    expect(completed.data?.highlights).toEqual(["How surgical robots scale and filter movement"]);
    expect(completed.data?.completed_at).toBeTruthy();
    expect(result.next_plan.id).toBe(b);
    expect(result.next_plan.topic).toBe("Queued");
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Kiritimati" }).format(new Date());
    const expected = new Date(`${today}T00:00:00Z`);
    expect(result.next_plan.start_date).toBe(expected.toISOString().slice(0, 10));
    const p = (await plans()).find(p => p.id === b);
    expect(p?.status).toBe("active");
    const end = new Date(expected); end.setUTCDate(end.getUTCDate() + 27);
    expect(p?.end_date).toBe(end.toISOString().slice(0, 10));
  });
  it("preserves completed bits when pausing and resuming", async () => {
    const bit = (await call("get_next_bit")).bit;
    expect((await call("complete_bit", { bit_id: bit.id })).ok).toBe(true);
    expect((await call("pause_plan")).ok).toBe(true);
    expect((await plans()).find(p => p.id === b)?.status).toBe("paused");
    expect((await call("resume_plan", { plan_id: b })).ok).toBe(true);
    expect((await call("get_progress", { plan_id: b })).done).toBe(1);
    expect((await call("get_next_bit")).bit.position).toBe(2);
  });
  it("limits final review highlights to one through three strings of at most 90 characters", async () => {
    for (const highlights of [[], ["a", "b", "c", "d"], ["x".repeat(91)]]) {
      expect((await call("save_final_review", { plan_id: a, content: "Review", highlights })).isError).toBe(true);
    }
    expect((await call("save_final_review", { plan_id: a, content: "Review", highlights: ["x".repeat(90), "Second", "Third"] })).ok).toBe(true);
    expect((await requireDb().from("plans").select("highlights").eq("id", a).single()).data?.highlights).toEqual(["x".repeat(90), "Second", "Third"]);
  });
  it("pausing automatically activates the queued plan", async () => {
    c = (await call("create_plan", outline("Next", { mode: "queue" }))).plan_id;
    expect((await call("pause_plan", { plan_id: b })).next_plan.id).toBe(c);
    expect((await plans()).find(p => p.id === c)?.status).toBe("active");
  });
  it("refuses resume when active unless pause_current is true", async () => {
    expect((await call("resume_plan", { plan_id: b })).isError).toBe(true);
    expect((await plans()).find(p => p.id === c)?.status).toBe("active");
  });
  it("resume with pause_current pauses the current plan and leaves queue untouched", async () => {
    const queued = (await call("create_plan", outline("Keep queued", { mode: "queue" }))).plan_id;
    expect((await call("resume_plan", { plan_id: b, pause_current: true })).ok).toBe(true);
    const rows = await plans();
    expect(rows.find(p => p.id === b)?.status).toBe("active");
    expect(rows.find(p => p.id === c)?.status).toBe("paused");
    expect(rows.find(p => p.id === queued)?.status).toBe("queued");
  });
  it("cancel_queued_plan deletes the queue and child rows", async () => {
    const queued = (await plans()).find(p => p.status === "queued");
    expect(queued).toBeDefined();
    const id = queued?.id ?? "";
    expect((await call("cancel_queued_plan")).ok).toBe(true);
    expect((await plans()).filter(p => p.status === "queued")).toHaveLength(0);
    expect((await requireDb().from("weeks").select("id").eq("plan_id", id)).data).toHaveLength(0);
    expect((await requireDb().from("bits").select("id").eq("plan_id", id)).data).toHaveLength(0);
  });
  it("replace_active with current_action pause preserves progress", async () => {
    c = (await call("create_plan", outline("Replacement", { replace_active: true, current_action: "pause" }))).plan_id;
    expect((await plans()).find(p => p.id === b)?.status).toBe("paused");
    expect((await call("get_progress", { plan_id: b })).done).toBe(1);
  });
  it("replace_active defaults to abandoning the current plan", async () => {
    await call("create_plan", outline("Default replacement", { replace_active: true }));
    expect((await plans()).find(p => p.id === c)?.status).toBe("abandoned");
    expect((await call("resume_plan", { plan_id: c, pause_current: true })).ok).toBe(true);
  });
  it("replace_queued atomically replaces the old queued plan", async () => {
    const old = (await call("create_plan", outline("Old queue", { mode: "queue" }))).plan_id;
    const next = (await call("create_plan", outline("New queue", { mode: "queue", replace_queued: true }))).plan_id;
    const rows = await plans();
    expect(rows.some(p => p.id === old)).toBe(false);
    expect(rows.find(p => p.id === next)?.status).toBe("queued");
  });
  it("cannot resume another user's plan", async () => {
    const otherId = randomUUID();
    const db = requireDb();
    const other = await db.from("plans").insert({ user_id: otherId, topic: "Other user's plan", status: "paused" }).select("id").single();
    if (other.error || !other.data) throw new Error("Isolation fixture failed");
    try {
      expect((await call("resume_plan", { plan_id: other.data.id, pause_current: true })).isError).toBe(true);
      expect((await db.from("plans").select("status").eq("id", other.data.id).single()).data?.status).toBe("paused");
      expect((await plans()).filter(p => p.status === "active")).toHaveLength(1);
    } finally {
      const r = await db.from("plans").delete().eq("user_id", otherId);
      if (r.error) throw r.error;
    }
  });
  it("rolls back replacement if child inserts fail", async () => {
    const before = await plans();
    const r = await requireDb().rpc("plan_lifecycle", { _user_id: userId, _action: "create", _args: outline("Invalid", { replace_active: true, weeks: [{ number: 9, title: "Invalid", bits: [] }] }) });
    expect(r.error).not.toBeNull();
    expect(await plans()).toEqual(before);
  });
  it("abandoning an active plan uses the same queued activation path", async () => {
    const rows = await plans();
    const active = rows.find(p => p.status === "active");
    const queued = rows.find(p => p.status === "queued");
    if (!active || !queued) throw new Error("Missing lifecycle fixtures");
    const result = await requireDb().rpc("plan_lifecycle", { _user_id: userId, _action: "abandon", _args: { plan_id: active.id } });
    expect(result.error).toBeNull();
    const after = await plans();
    expect(after.find(p => p.id === active.id)?.status).toBe("abandoned");
    expect(after.find(p => p.id === queued.id)?.status).toBe("active");
  });
  it("queuing with no active plan immediately activates the plan", async () => {
    expect((await call("pause_plan")).ok).toBe(true);
    const result = await call("create_plan", outline("First from queue", { mode: "queue" }));
    expect(result.next_plan.id).toBe(result.plan_id);
    expect((await plans()).find(p => p.id === result.plan_id)?.status).toBe("active");
  });
});