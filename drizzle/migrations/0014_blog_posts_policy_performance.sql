DROP POLICY "read own blog posts" ON public.blog_posts;
DROP POLICY "publish own completed article" ON public.blog_posts;
DROP POLICY "unpublish own blog posts" ON public.blog_posts;

CREATE POLICY "read own blog posts" ON public.blog_posts FOR SELECT TO authenticated
  USING (owner_id = (select auth.uid()));
CREATE POLICY "publish own completed article" ON public.blog_posts FOR INSERT TO authenticated
  WITH CHECK (
    owner_id = (select auth.uid()) AND hidden = false AND (select public.is_invited())
    AND source_plan_id IN (SELECT p.id FROM public.plans p WHERE p.user_id = (select auth.uid()) AND p.status = 'completed' AND NOT p.is_demo)
  );
CREATE POLICY "unpublish own blog posts" ON public.blog_posts FOR DELETE TO authenticated
  USING (owner_id = (select auth.uid()));