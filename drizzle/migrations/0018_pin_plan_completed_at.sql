CREATE OR REPLACE FUNCTION public.pin_plan_completed_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  -- The completion date is decided by the database, never by the caller.
  IF TG_OP = 'INSERT' THEN
    NEW.completed_at := NULL;
  ELSE
    NEW.completed_at := OLD.completed_at;
    IF NEW.status = 'completed' AND NEW.completed_at IS NULL THEN
      NEW.completed_at := now();
    END IF;
  END IF;
  RETURN NEW;
END $$;

REVOKE ALL ON FUNCTION public.pin_plan_completed_at() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER plans_pin_completed_at
  BEFORE INSERT OR UPDATE ON public.plans
  FOR EACH ROW EXECUTE FUNCTION public.pin_plan_completed_at();