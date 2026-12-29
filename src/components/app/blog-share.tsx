import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Globe, Link2, RefreshCw, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { fetchDisplayName, fetchMyBlogPost, fetchMyBlogPosts, publishArticle, unpublishArticle, updateArticle, type Plan } from "@/lib/api";
import { BLOG_AUTHOR_MAX, BLOG_CONTENT_MAX, BLOG_TITLE_MAX, normalizeLanguage, stripLeadingTitle } from "@/lib/blog";
import { languageName } from "@/components/app/explore-ui";
import { useT } from "@/lib/i18n";

// Publishes a reviewed copy of a completed plan's article to the public blog.
export function BlogShare({ plan }: { plan: Plan }) {
  const { t, errorMessage } = useT();
  const qc = useQueryClient();
  const enabled = plan.status === "completed" && !plan.is_demo && !!plan.article;
  const posts = useQuery({ queryKey: ["myBlogPosts"], queryFn: fetchMyBlogPosts, enabled });
  const displayName = useQuery({ queryKey: ["displayName"], queryFn: fetchDisplayName, enabled, staleTime: Infinity });
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [language, setLanguage] = useState("en");
  const [name, setName] = useState("");
  // The copy currently on the blog, while it is being updated.
  const [published, setPublished] = useState<{ title: string; content: string } | null>(null);
  if (!enabled || !posts.data) return null;
  const post = posts.data.find((p) => p.source_plan_id === plan.id);
  const planLanguage = normalizeLanguage(plan.language);
  const languages = Array.from(new Set(["en", "es", planLanguage, language]));

  const refresh = () => { void qc.invalidateQueries({ queryKey: ["myBlogPosts"] }); void qc.invalidateQueries({ queryKey: ["blog"] }); };
  const start = () => {
    setTitle(plan.article_title ?? plan.topic);
    setBody(stripLeadingTitle(plan.article ?? ""));
    setLanguage(planLanguage);
    setName(displayName.data ?? "");
    setOpen(true);
    if (!displayName.data) void displayName.refetch().then((r) => { const n = r.data ?? ""; if (n) setName((cur) => (cur === "" ? n : cur)); });
  };
  const publish = async () => {
    setBusy(true);
    try {
      await publishArticle({ planId: plan.id, title, content: body, language, authorName: name });
      toast.success(t("Article published")); setOpen(false); refresh();
    } catch (e) { toast.error(errorMessage(e)); refresh(); } finally { setBusy(false); }
  };
  const startUpdate = async () => {
    setBusy(true);
    try {
      const current = await fetchMyBlogPost(plan.id);
      if (!current) { refresh(); return; }
      setPublished({ title: current.title, content: current.content });
      setTitle(plan.article_title ?? plan.topic);
      setBody(stripLeadingTitle(plan.article ?? ""));
      setLanguage(current.language);
      setName(current.author_name ?? "");
      setOpen(true);
    } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };
  const update = async () => {
    setBusy(true);
    try {
      await updateArticle({ planId: plan.id, title, content: body, language, authorName: name });
      toast.success(t("Article updated")); setOpen(false); refresh();
    } catch (e) { toast.error(errorMessage(e)); refresh(); } finally { setBusy(false); }
  };
  const unpublish = async () => {
    setBusy(true);
    try { await unpublishArticle(plan.id); toast.success(t("Article removed from the blog")); setConfirming(false); refresh(); }
    catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };
  const copyLink = async (slug: string) => {
    try { await navigator.clipboard.writeText(`${window.location.origin}/blog/${slug}`); toast.success(t("Link copied")); } catch { toast.error(t("Couldn't copy")); }
  };

  const tooLong = body.length > BLOG_CONTENT_MAX;
  const dialog = (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[92dvh] max-w-[calc(100%-1.5rem)] overflow-y-auto rounded-lg p-4 sm:max-w-2xl sm:p-6">
        <DialogTitle className="pr-8">{post ? t("Update the published article") : t("Share to blog")}</DialogTitle>
        <DialogDescription>{post ? t("Review before updating. What you see here replaces the public copy, and its link stays the same. The text starts from the article saved in Keemoon.") : t("Review before publishing. This copy becomes public: anyone can read it on the Keemoon blog. Edit or remove anything personal; your private article stays as it is.")}</DialogDescription>
        <div className="space-y-4">
          <div className="space-y-1.5"><Label htmlFor="blog-title">{t("Title")}</Label><Input id="blog-title" maxLength={BLOG_TITLE_MAX} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div className="space-y-1.5">
            <Label htmlFor="blog-body">{t("Article text")}</Label>
            <Textarea id="blog-body" rows={12} className="font-serif text-base leading-relaxed" value={body} onChange={(e) => setBody(e.target.value)} />
            {post && published && (published.title !== title || published.content !== body) && (
              <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => { setTitle(published.title); setBody(published.content); }}>{t("Use the published text")}</Button>
            )}
            {tooLong && <p className="text-sm text-destructive">{t("The article is too long to publish")}</p>}
          </div>
          <div className="space-y-1.5">
            <p id="blog-language" className="text-sm font-medium">{t("Language")}</p>
            <div role="group" aria-labelledby="blog-language" className="flex flex-wrap gap-1">
              {languages.map((code) => <Button key={code} type="button" size="sm" variant={language === code ? "secondary" : "ghost"} aria-pressed={language === code} onClick={() => setLanguage(code)}>{languageName(code)}</Button>)}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="blog-author">{t("Name to show (optional)")}</Label>
            <div className="relative">
              <Input id="blog-author" maxLength={BLOG_AUTHOR_MAX} autoComplete="off" className="pr-9" value={name} onChange={(e) => setName(e.target.value)} />
              {name && (
                <Button type="button" variant="ghost" size="icon" aria-label={t("Clear name")} className="absolute inset-y-0 right-0 h-auto w-9 text-muted-foreground hover:text-foreground" onClick={() => setName("")}>
                  <X className="size-4" />
                </Button>
              )}
            </div>
            <p className="text-sm text-muted-foreground">{t("This name appears with your article. Clear it to publish anonymously.")}</p>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>{t("Cancel")}</Button>
            <Button disabled={busy || !title.trim() || !body.trim() || tooLong} onClick={() => void (post ? update() : publish())}>{post ? t("Update") : t("Publish")}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );

  if (post) {
    return <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm print:hidden">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-accent-foreground"><Globe className="size-3.5" />{t("On the blog")}</span>
      {post.hidden ? <span className="text-muted-foreground">{t("Hidden by a moderator")}</span> : <>
        <Button asChild variant="ghost" size="sm"><Link to="/blog/$slug" params={{ slug: post.slug }}><ExternalLink />{t("View")}</Link></Button>
        <Button variant="ghost" size="sm" onClick={() => void copyLink(post.slug)}><Link2 />{t("Copy link")}</Button>
        <Button variant="ghost" size="sm" disabled={busy} onClick={() => void startUpdate()}><RefreshCw />{t("Update")}</Button>
        <Button variant="ghost" size="sm" disabled={busy} onClick={() => setConfirming(true)}>{t("Unpublish")}</Button>
      </>}
      {dialog}
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Remove this article from the blog?")}</AlertDialogTitle>
            <AlertDialogDescription>{t("Its link will stop working. Your article stays in Keemoon and you can share it again later.")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>{t("Cancel")}</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={(e) => { e.preventDefault(); void unpublish(); }}>{t("Unpublish")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>;
  }

  return <div className="print:hidden">
    <Button size="sm" variant="outline" onClick={start}><Globe />{t("Share to blog")}</Button>
    {dialog}
  </div>;
}
