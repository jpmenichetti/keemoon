CREATE OR REPLACE FUNCTION public.is_invited()
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT auth.uid() IS NOT NULL $$;
COMMENT ON FUNCTION public.is_invited() IS 'Keemoon is open to everyone: true for any signed-in user. Ownership checks remain in each policy.';
COMMENT ON TABLE public.invites IS 'DEPRECATED: Keemoon is no longer invite-only; kept for reference.';