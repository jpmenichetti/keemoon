-- The table carried a blanket UPDATE privilege, so the new update policy would have let an author
-- rewrite the link, source plan or dates. Limit updates to the text fields only.
REVOKE UPDATE ON public.blog_posts FROM anon, authenticated;
GRANT UPDATE (title, content, language, author_name) ON public.blog_posts TO authenticated;