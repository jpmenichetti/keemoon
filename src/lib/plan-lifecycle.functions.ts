import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { transitionPlan } from "./plan-lifecycle";

export const changePlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ action: z.enum(["resume", "abandon", "pause", "cancel_queue", "delete_demo"]), plan_id: z.string().uuid().optional(), pause_current: z.boolean().optional() }))
  .handler(({ context, data }) => transitionPlan(context.supabase, context.userId, data.action, { plan_id: data.plan_id, pause_current: data.pause_current }));