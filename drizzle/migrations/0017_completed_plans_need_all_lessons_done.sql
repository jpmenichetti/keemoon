CREATE OR REPLACE FUNCTION public.enforce_plan_completion()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'completed' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'completed') THEN
    IF TG_OP = 'INSERT'
       OR NOT EXISTS (SELECT 1 FROM public.bits b WHERE b.plan_id = NEW.id)
       OR EXISTS (SELECT 1 FROM public.bits b WHERE b.plan_id = NEW.id AND b.status <> 'done') THEN
      RAISE EXCEPTION 'This plan still has lessons that are not done. Finish every lesson before saving the final review.'
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  RETURN NEW;
END $$;

REVOKE ALL ON FUNCTION public.enforce_plan_completion() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER plans_enforce_completion
  BEFORE INSERT OR UPDATE OF status ON public.plans
  FOR EACH ROW EXECUTE FUNCTION public.enforce_plan_completion();