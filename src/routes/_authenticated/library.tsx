import { PlanDates } from "@/components/app/plan-dates";
import { MoonPhase } from "@/components/app/moon";
import { PlanArticle } from "@/components/app/plan-article";
import { FullMoonCard } from "@/components/app/full-moon-card";
import { useT } from "@/lib/i18n";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Play, X } from "lucide-react";
import { changePlan } from "@/lib/plan-lifecycle.functions";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { fetchLibrary, fetchPlanFull } from "@/lib/api";
import { PageTitle } from "@/components/app/bits";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/library")({
  head: () => ({ meta: [{ title: "Library · Keemoon" }, { name: "description", content: "Past learning months and their final reviews." }, { property: "og:title", content: "Library · Keemoon" }, { property: "og:description", content: "Past learning months and their final reviews." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: LibraryPage,
});

function LibraryPage() {
  const { t, label, date, number, errorMessage } = useT();
  const qc = useQueryClient();
  const change = useServerFn(changePlan);
  const active = useQuery({ queryKey: ["plan", "active"], queryFn: () => fetchPlanFull() });
  const [resuming, setResuming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const act = async (action: "resume" | "abandon", plan_id: string, pause_current = false) => {
    setBusy(true);
    try { await change({ data: { action, plan_id, pause_current } }); setResuming(null); await qc.invalidateQueries(); toast.success(t(action === "resume" ? "Plan resumed" : "Plan abandoned")); }
    catch (e) { toast.error(errorMessage(e)); }
    finally { setBusy(false); }
  };
  const q = useQuery({ queryKey: ["library"], queryFn: fetchLibrary });
  const [term, setTerm] = useState("");
  const plans = (q.data ?? []).filter((p) => p.topic.toLowerCase().includes(term.toLowerCase()));
  return (
    <div>
      <PageTitle title={t("Library")}>{t("Finished, paused and abandoned months.")}</PageTitle>
      <Input placeholder={t("Search by topic\u2026")} value={term} onChange={(e) => setTerm(e.target.value)} className="mb-5 bg-card" />
      {q.isLoading ? <p className="text-muted-foreground">{t("Loading\u2026")}</p> : plans.length === 0 ? (
        <p className="text-muted-foreground">{t("Nothing here yet.")}</p>
      ) : (
        <ul className="space-y-4">
          {plans.map((p) => {
            const done = p.bits.filter((b) => b.status === "done").length;
            return (
            <li key={p.id} className="rounded-2xl bg-card p-5 shadow-soft">
              <div className="flex items-baseline justify-between gap-2">
                <Link to="/plan" search={{ id: p.id }} className="text-xl font-semibold hover:text-primary">{p.is_demo ? label(p.topic) : p.topic}</Link>
                <span className="flex shrink-0 items-center gap-2 text-xs capitalize text-muted-foreground">{p.status === "completed" && <MoonPhase fraction={1} label={t("Full moon")} className="size-6" />}{label(p.status)}</span>
              </div>
              <PlanDates plan={p} className="text-xs text-muted-foreground" />
              {p.status === "completed" && <div className="mt-4"><FullMoonCard plan={p} /></div>}
              {p.status === "completed" && <div className="mt-4"><PlanArticle plan={p} /></div>}
              <div className="mt-4 space-y-2">
                <p className="text-sm text-muted-foreground">{t("Progress")} · {number(done)} / {number(p.bits.length)} {t("bits")}</p>
                <Progress value={p.bits.length ? done / p.bits.length * 100 : 0} />
              </div>
              {(p.status === "paused" || p.status === "abandoned") && <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="outline" disabled={busy || active.isLoading} onClick={() => active.data ? setResuming(p.id) : void act("resume", p.id)}><Play />{t("Resume")}</Button>
                {p.status === "paused" && <Button variant="ghost" disabled={busy} onClick={() => void act("abandon", p.id)}><X />{t("Abandon")}</Button>}
              </div>}
              {p.final_review && <div className="prose-lesson mt-3 text-base"><ReactMarkdown>{p.final_review}</ReactMarkdown></div>}
            </li>
          );})}
        </ul>
      )}
      <AlertDialog open={resuming !== null} onOpenChange={(open) => { if (!open && !busy) setResuming(null); }}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] sm:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Resume this plan?")}</AlertDialogTitle>
            <AlertDialogDescription>{t("Your current plan '{topic}' will be paused. You can resume it later.").replace("{topic}", active.data?.plan.topic ?? "")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>{t("Cancel")}</AlertDialogCancel>
            <Button disabled={busy} onClick={() => { if (resuming) void act("resume", resuming, true); }}><Play />{t("Resume")}</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
