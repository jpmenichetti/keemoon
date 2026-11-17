ALTER TABLE public.plans ADD COLUMN source_shared_plan_id uuid;

CREATE TABLE public.shared_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  source_plan_id uuid UNIQUE,
  topic text NOT NULL,
  goal text,
  language text NOT NULL DEFAULT 'en',
  research_window_months integer,
  outline jsonb NOT NULL DEFAULT '[]'::jsonb,
  highlights text[] CHECK (public.valid_plan_highlights(highlights)),
  created_at timestamptz NOT NULL DEFAULT now(),
  hidden boolean NOT NULL DEFAULT false
);
GRANT ALL ON public.shared_plans TO service_role;
ALTER TABLE public.shared_plans ENABLE ROW LEVEL SECURITY;
-- No policies for app users: reads and writes go through the functions below, which never return owner_id.

CREATE TABLE public.plan_likes (
  user_id uuid NOT NULL DEFAULT auth.uid(),
  shared_plan_id uuid NOT NULL REFERENCES public.shared_plans(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, shared_plan_id)
);
GRANT SELECT, INSERT, DELETE ON public.plan_likes TO authenticated;
GRANT ALL ON public.plan_likes TO service_role;
ALTER TABLE public.plan_likes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own likes" ON public.plan_likes FOR ALL TO authenticated
  USING (user_id = auth.uid() AND public.is_invited())
  WITH CHECK (user_id = auth.uid() AND public.is_invited());

CREATE FUNCTION public.shared_plan_card(s public.shared_plans, _uid uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'id', s.id, 'topic', s.topic, 'goal', s.goal, 'language', s.language,
    'research_window_months', s.research_window_months,
    'weeks', jsonb_array_length(s.outline),
    'bits', (SELECT coalesce(sum(jsonb_array_length(coalesce(w->'bits','[]'::jsonb))),0) FROM jsonb_array_elements(s.outline) w),
    'highlights', coalesce(to_jsonb(s.highlights), '[]'::jsonb),
    'created_at', s.created_at, 'hidden', s.hidden,
    'liked', EXISTS (SELECT 1 FROM public.plan_likes l WHERE l.user_id = _uid AND l.shared_plan_id = s.id));
$$;
REVOKE EXECUTE ON FUNCTION public.shared_plan_card(public.shared_plans, uuid) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.share_plan(_plan_id uuid, _topic text, _goal text, _outline jsonb, _highlights text[]) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.plans; clean jsonb; new_id uuid;
BEGIN
  IF NOT public.is_invited() THEN RAISE EXCEPTION 'Not invited'; END IF;
  SELECT * INTO p FROM public.plans WHERE id = _plan_id AND user_id = auth.uid();
  IF p.id IS NULL THEN RAISE EXCEPTION 'Plan not found'; END IF;
  IF p.status <> 'completed' THEN RAISE EXCEPTION 'Only completed plans can be shared'; END IF;
  IF coalesce(btrim(_topic), '') = '' THEN RAISE EXCEPTION 'Topic is required'; END IF;
  IF jsonb_typeof(_outline) <> 'array' OR jsonb_array_length(_outline) NOT BETWEEN 1 AND 4 THEN RAISE EXCEPTION 'Invalid outline'; END IF;
  SELECT jsonb_agg(jsonb_build_object(
    'number', (w->>'number')::int,
    'title', btrim(w->>'title'),
    'goal', nullif(btrim(coalesce(w->>'goal', '')), ''),
    'bits', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'type', ((b->>'type')::public.bit_type)::text,
        'practice_format', ((nullif(b->>'practice_format', ''))::public.practice_format)::text,
        'title', btrim(b->>'title'),
        'objective', nullif(btrim(coalesce(b->>'objective', '')), '')) ORDER BY bo), '[]'::jsonb)
      FROM jsonb_array_elements(w->'bits') WITH ORDINALITY AS bx(b, bo))
  ) ORDER BY wo) INTO clean
  FROM jsonb_array_elements(_outline) WITH ORDINALITY AS wx(w, wo);
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(clean) w WHERE coalesce(w->>'title', '') = ''
      OR EXISTS (SELECT 1 FROM jsonb_array_elements(w->'bits') b WHERE coalesce(b->>'title', '') = '')) THEN
    RAISE EXCEPTION 'Titles cannot be empty';
  END IF;
  INSERT INTO public.shared_plans(owner_id, source_plan_id, topic, goal, language, research_window_months, outline, highlights)
  VALUES (auth.uid(), p.id, btrim(_topic), nullif(btrim(coalesce(_goal, '')), ''), p.language, p.research_window_months, clean,
    CASE WHEN cardinality(_highlights) > 0 THEN _highlights ELSE NULL END)
  RETURNING id INTO new_id;
  RETURN new_id;
END $$;

CREATE FUNCTION public.my_shared_plans() RETURNS TABLE(id uuid, source_plan_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.id, s.source_plan_id FROM public.shared_plans s WHERE s.owner_id = auth.uid() AND public.is_invited();
$$;

CREATE FUNCTION public.unshare_plan(_id uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  DELETE FROM public.shared_plans WHERE id = _id AND owner_id = auth.uid();
$$;

CREATE FUNCTION public.explore_plans() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(jsonb_agg(public.shared_plan_card(s, auth.uid()) ORDER BY s.created_at DESC), '[]'::jsonb)
  FROM public.shared_plans s
  WHERE public.is_invited() AND s.owner_id <> auth.uid()
    AND (NOT s.hidden OR public.has_role(auth.uid(), 'owner'));
$$;

CREATE FUNCTION public.explore_plan(_id uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.shared_plan_card(s, auth.uid()) || jsonb_build_object('outline', s.outline)
  FROM public.shared_plans s
  WHERE s.id = _id AND public.is_invited()
    AND (NOT s.hidden OR s.owner_id = auth.uid() OR public.has_role(auth.uid(), 'owner'));
$$;

CREATE FUNCTION public.set_shared_plan_hidden(_id uuid, _hidden boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'owner') THEN RAISE EXCEPTION 'Only the owner can moderate'; END IF;
  UPDATE public.shared_plans SET hidden = _hidden WHERE id = _id;
END $$;

REVOKE EXECUTE ON FUNCTION public.share_plan(uuid, text, text, jsonb, text[]) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.my_shared_plans() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.unshare_plan(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.explore_plans() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.explore_plan(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.set_shared_plan_hidden(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.share_plan(uuid, text, text, jsonb, text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.my_shared_plans() TO authenticated;
GRANT EXECUTE ON FUNCTION public.unshare_plan(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.explore_plans() TO authenticated;
GRANT EXECUTE ON FUNCTION public.explore_plan(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_shared_plan_hidden(uuid, boolean) TO authenticated;