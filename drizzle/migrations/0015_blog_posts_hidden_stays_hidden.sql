DROP POLICY "unpublish own blog posts" ON public.blog_posts;
CREATE POLICY "unpublish own blog posts" ON public.blog_posts FOR DELETE TO authenticated
  USING (owner_id = (select auth.uid()) AND NOT hidden);