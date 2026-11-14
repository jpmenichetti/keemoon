CREATE TABLE public.mcp_keys (
  user_id uuid PRIMARY KEY,
  key_hash text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mcp_keys TO authenticated;
GRANT ALL ON public.mcp_keys TO service_role;
ALTER TABLE public.mcp_keys ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own mcp key" ON public.mcp_keys FOR ALL TO authenticated
  USING (user_id = auth.uid() AND public.is_invited()) WITH CHECK (user_id = auth.uid() AND public.is_invited());