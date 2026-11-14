import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateKey, sha256Hex } from "@/lib/mcp/keys";

// Creates (or replaces) the caller's personal MCP key. Only the hash is stored;
// the plain key is returned once.
export const regenerateMcpKey = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const key = generateKey();
    const key_hash = await sha256Hex(key);
    const { error } = await context.supabase
      .from("mcp_keys")
      .upsert({ user_id: context.userId, key_hash, created_at: new Date().toISOString(), last_used_at: null });
    if (error) throw new Error(error.message);
    return { key };
  });
