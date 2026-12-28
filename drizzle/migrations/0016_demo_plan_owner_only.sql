CREATE POLICY "demo plans owner only (insert)" ON public.plans
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (NOT is_demo OR (SELECT public.has_role((SELECT auth.uid()), 'owner'::public.app_role)));

CREATE POLICY "demo plans owner only (update)" ON public.plans
  AS RESTRICTIVE FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (NOT is_demo OR (SELECT public.has_role((SELECT auth.uid()), 'owner'::public.app_role)));