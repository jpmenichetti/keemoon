import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";

export type NextPlan = { id: string; topic: string; start_date: string };
export type LifecycleResult = { ok?: boolean; plan_id?: string; next_plan: NextPlan | null };

// The database serializes each user's transitions and activates their queue in
// the same transaction, including rollback of a failed replacement.
export async function transitionPlan(db: SupabaseClient<Database>, userId: string, action: string, args: Json = {}): Promise<LifecycleResult> {
  const { data, error } = await db.rpc("plan_lifecycle", { _user_id: userId, _action: action, _args: args });
  if (error) throw new Error(error.message);
  return data as unknown as LifecycleResult;
}