import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchExplore } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { PageTitle } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { useGate } from "@/routes/_authenticated/route";
import { HideButton, LikeButton, languageName, useSize } from "@/components/app/explore-ui";

export const Route = createFileRoute("/_authenticated/explore/")({
  head: () => ({ meta: [{ title: "Explore · Keemoon" }, { name: "description", content: "Anonymous learning plans shared by other Keemoon learners." }, { property: "og:title", content: "Explore · Keemoon" }, { property: "og:description", content: "Anonymous learning plans shared by other Keemoon learners." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: ExplorePage,
});

function ExplorePage() {
  const { t } = useT();
  const size = useSize();
  const gate = useGate();
  const q = useQuery({ queryKey: ["explore"], queryFn: fetchExplore });
  const [lang, setLang] = useState<"all" | "en" | "es">("all");
  const [liked, setLiked] = useState(false);
  const items = (q.data ?? []).filter((p) => (lang === "all" || p.language === lang) && (!liked || p.liked));
  const chip = (active: boolean, onClick: () => void, text: string) => <Button size="sm" variant={active ? "secondary" : "ghost"} aria-pressed={active} onClick={onClick}>{text}</Button>;
  return <div>
    <PageTitle title={t("Explore")}>{t("Shared plans from other learners.")}</PageTitle>
    <p className="mb-5 rounded-2xl bg-accent p-4 text-sm leading-relaxed text-accent-foreground">{t("Like the plans you'd want to learn. Then, in Claude or ChatGPT, say 'start a new learning month' and your assistant will suggest topics from your liked plans — or ask directly: 'suggest something from my liked plans'. It adapts the plan to your language and preferences.")}</p>
    <div className="mb-5 flex flex-wrap items-center gap-1">
      <div role="group" aria-label={t("Language")} className="flex gap-1">
        {chip(lang === "all", () => setLang("all"), t("All"))}
        {chip(lang === "en", () => setLang("en"), "English")}
        {chip(lang === "es", () => setLang("es"), "Español")}
      </div>
      <span className="mx-1 h-5 w-px bg-border" />
      {chip(liked, () => setLiked(!liked), t("Liked"))}
    </div>
    {q.isLoading ? <p className="text-muted-foreground">{t("Loading\u2026")}</p> : items.length === 0 ? <p className="text-muted-foreground">{liked ? t("No liked plans yet.") : t("No shared plans yet.")}</p> :
      <ul className="space-y-3">
        {items.map((p) => <li key={p.id}>
          <Link to="/explore/$id" params={{ id: p.id }} className={`block rounded-2xl bg-card p-4 shadow-soft hover:bg-secondary ${p.hidden ? "opacity-60" : ""}`}>
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="rounded-full bg-secondary px-2 py-0.5 font-medium text-foreground">{languageName(p.language)}</span>
                  <span>{size(p)}</span>
                  {p.hidden && <span className="rounded-full bg-warn-soft px-2 py-0.5 text-foreground">{t("Hidden")}</span>}
                </div>
                <h2 className="font-serif text-lg font-semibold leading-snug">{p.topic}</h2>
                {p.goal && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.goal}</p>}
                {p.highlights[0] && <p className="mt-2 line-clamp-1 text-sm italic">“{p.highlights[0]}”</p>}
              </div>
              <LikeButton plan={p} />
            </div>
            {gate.data?.isOwner && <div className="mt-2 flex justify-end"><HideButton plan={p} /></div>}
          </Link>
        </li>)}
      </ul>}
  </div>;
}
