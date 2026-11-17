ALTER TABLE public.plans ADD COLUMN highlights text[];
CREATE FUNCTION public.valid_plan_highlights(items text[]) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT items IS NULL OR (cardinality(items) <= 3 AND NOT EXISTS (SELECT 1 FROM unnest(items) AS item WHERE item IS NULL OR length(btrim(item)) = 0 OR length(item) > 90)); $$;
ALTER TABLE public.plans ADD CONSTRAINT plans_highlights_valid CHECK (public.valid_plan_highlights(highlights));
DO $migration$
DECLARE definition text;
BEGIN
 SELECT pg_get_functiondef('public.plan_lifecycle(uuid,text,jsonb)'::regprocedure) INTO definition;
 IF position('final_review=_args->>''content'',completed_at=now()' IN definition)=0 THEN RAISE EXCEPTION 'Unexpected lifecycle definition'; END IF;
 definition := replace(definition, 'final_review=_args->>''content'',completed_at=now()', 'final_review=_args->>''content'',completed_at=coalesce(completed_at,now()),highlights=CASE WHEN _args ? ''highlights'' THEN ARRAY(SELECT jsonb_array_elements_text(_args->''highlights'')) ELSE highlights END');
 EXECUTE definition;
END $migration$;