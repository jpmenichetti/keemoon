-- Authors can correct their own published article in place, so its link (slug) never changes.
-- Only the text fields are writable: slug, owner, source plan and the moderation flag stay fixed.
GRANT UPDATE (title, content, language, author_name) ON public.blog_posts TO authenticated;
CREATE POLICY "update own blog posts" ON public.blog_posts FOR UPDATE TO authenticated
  USING (owner_id = (select auth.uid()) AND NOT hidden)
  WITH CHECK (owner_id = (select auth.uid()) AND NOT hidden);