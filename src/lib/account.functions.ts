import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Permanently deletes the caller's account and all their data.
export const deleteAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = context.userId;
    const { data: isOwner, error: roleError } = await context.supabase.rpc("has_role", { _user_id: userId, _role: "owner" });
    if (roleError) throw new Error(roleError.message);
    if (isOwner) throw new Error("The app owner account cannot be deleted");

    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const check = (r: { error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); };

    const { data: plans, error: pe } = await db.from("plans").select("id").eq("user_id", userId);
    if (pe) throw new Error(pe.message);
    const planIds = (plans ?? []).map((p) => p.id);
    if (planIds.length) {
      const { data: bits, error: be } = await db.from("bits").select("id").in("plan_id", planIds);
      if (be) throw new Error(be.message);
      const bitIds = (bits ?? []).map((b) => b.id);
      for (let i = 0; i < bitIds.length; i += 200) {
        const chunk = bitIds.slice(i, i + 200);
        check(await db.from("notes").delete().in("bit_id", chunk));
        check(await db.from("sources").delete().in("bit_id", chunk));
      }
      check(await db.from("bits").delete().in("plan_id", planIds));
      check(await db.from("weeks").delete().in("plan_id", planIds));
    }

    const { data: shared, error: se } = await db.from("shared_plans").select("id").eq("owner_id", userId);
    if (se) throw new Error(se.message);
    const sharedIds = (shared ?? []).map((s) => s.id);
    check(await db.from("plan_likes").delete().eq("user_id", userId));
    if (sharedIds.length) {
      check(await db.from("plan_likes").delete().in("shared_plan_id", sharedIds));
      check(await db.from("plans").update({ source_shared_plan_id: null }).in("source_shared_plan_id", sharedIds));
      check(await db.from("shared_plans").delete().in("id", sharedIds));
    }
    check(await db.from("blog_posts").delete().eq("owner_id", userId));
    check(await db.from("plans").delete().eq("user_id", userId));
    check(await db.from("user_preferences").delete().eq("user_id", userId));
    check(await db.from("settings").delete().eq("user_id", userId));
    check(await db.from("mcp_keys").delete().eq("user_id", userId));
    check(await db.from("user_roles").delete().eq("user_id", userId));

    const { error } = await db.auth.admin.deleteUser(userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
