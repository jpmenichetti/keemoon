CREATE TABLE public.blog_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL DEFAULT auth.uid(),
  source_plan_id uuid NOT NULL UNIQUE REFERENCES public.plans(id) ON DELETE CASCADE,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(slug) BETWEEN 3 AND 90),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 40000),
  language text NOT NULL DEFAULT 'en' CHECK (language ~ '^[a-z]{2,3}$'),
  author_name text CHECK (author_name IS NULL OR char_length(btrim(author_name)) BETWEEN 1 AND 60),
  hidden boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX blog_posts_owner_id_idx ON public.blog_posts (owner_id);
CREATE INDEX blog_posts_public_idx ON public.blog_posts (created_at DESC, id) WHERE NOT hidden;

GRANT SELECT, INSERT, DELETE ON public.blog_posts TO authenticated;
GRANT ALL ON public.blog_posts TO service_role;
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "read own blog posts" ON public.blog_posts FOR SELECT TO authenticated
  USING (owner_id = auth.uid());
CREATE POLICY "publish own completed article" ON public.blog_posts FOR INSERT TO authenticated
  WITH CHECK (
    owner_id = auth.uid() AND hidden = false AND public.is_invited()
    AND EXISTS (SELECT 1 FROM public.plans p WHERE p.id = source_plan_id AND p.user_id = auth.uid() AND p.status = 'completed' AND NOT p.is_demo)
  );
CREATE POLICY "unpublish own blog posts" ON public.blog_posts FOR DELETE TO authenticated
  USING (owner_id = auth.uid());

-- Public reads return explicit safe columns only: never owner_id or source_plan_id.
CREATE FUNCTION public.blog_posts_public(_language text DEFAULT NULL, _limit integer DEFAULT 20, _offset integer DEFAULT 0) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'slug', b.slug, 'title', b.title, 'language', b.language, 'author_name', b.author_name,
    'excerpt', left(b.content, 700), 'created_at', b.created_at) ORDER BY b.created_at DESC, b.id), '[]'::jsonb)
  FROM (
    SELECT * FROM public.blog_posts
    WHERE NOT hidden AND (_language IS NULL OR language = _language)
    ORDER BY created_at DESC, id
    LIMIT least(greatest(coalesce(_limit, 20), 1), 51) OFFSET greatest(coalesce(_offset, 0), 0)
  ) b
$$;

CREATE FUNCTION public.blog_post_public(_slug text) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('slug', slug, 'title', title, 'content', content, 'language', language, 'author_name', author_name, 'created_at', created_at)
  FROM public.blog_posts WHERE slug = _slug AND NOT hidden
$$;

CREATE FUNCTION public.blog_hidden_posts() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'owner') THEN RAISE EXCEPTION 'Not authorized'; END IF;
  RETURN (SELECT coalesce(jsonb_agg(jsonb_build_object('slug', slug, 'title', title, 'created_at', created_at) ORDER BY created_at DESC, id), '[]'::jsonb)
          FROM public.blog_posts WHERE hidden);
END $$;

CREATE FUNCTION public.set_blog_post_hidden(_slug text, _hidden boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'owner') THEN RAISE EXCEPTION 'Not authorized'; END IF;
  UPDATE public.blog_posts SET hidden = _hidden WHERE slug = _slug;
  IF NOT FOUND THEN RAISE EXCEPTION 'Article not found'; END IF;
END $$;

REVOKE EXECUTE ON FUNCTION public.blog_posts_public(text, integer, integer) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.blog_post_public(text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.blog_hidden_posts() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.set_blog_post_hidden(text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.blog_posts_public(text, integer, integer) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.blog_post_public(text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.blog_hidden_posts() TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_blog_post_hidden(text, boolean) TO authenticated;