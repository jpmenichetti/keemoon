import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Globe } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { fetchMyShares, fetchPlanFull, sharePlan, unsharePlan, type Plan, type SharedWeek } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { TypeIcon } from "@/components/app/bits";

export function SharePlan({ plan }: { plan: Plan }) {
  const { t, errorMessage } = useT();
  const qc = useQueryClient();
  const shares = useQuery({ queryKey: ["myShares"], queryFn: fetchMyShares, enabled: plan.status === "completed" && !plan.is_demo });
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [topic, setTopic] = useState("");
  const [goal, setGoal] = useState("");
  const [weeks, setWeeks] = useState<SharedWeek[]>([]);
  const [withHighlights, setWithHighlights] = useState(true);
  if (plan.status !== "completed" || plan.is_demo || !shares.data) return null;
  const share = shares.data.find((s) => s.source_plan_id === plan.id);

  const start = async () => {
    try {
      const full = await fetchPlanFull(plan.id);
      if (!full) return;
      setTopic(plan.topic); setGoal(plan.goal ?? ""); setWithHighlights(true);
      setWeeks(full.weeks.map((w) => ({ number: w.number, title: w.title, goal: w.goal, bits: full.bits.filter((b) => b.week_id === w.id).map((b) => ({ type: b.type, practice_format: b.practice_format, title: b.title, objective: b.objective })) })));
      setOpen(true);
    } catch (e) { toast.error(errorMessage(e)); }
  };
  const done = () => { void qc.invalidateQueries({ queryKey: ["myShares"] }); void qc.invalidateQueries({ queryKey: ["explore"] }); };
  const publish = async () => {
    setBusy(true);
    try {
      await sharePlan(plan.id, topic, goal, weeks, withHighlights ? plan.highlights ?? [] : []);
      toast.success(t("Plan shared")); setOpen(false); done();
    } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };
  const editWeek = (i: number, patch: Partial<SharedWeek>) => setWeeks((ws) => ws.map((w, j) => (j === i ? { ...w, ...patch } : w)));
  const editBit = (i: number, k: number, patch: Partial<SharedWeek["bits"][number]>) => setWeeks((ws) => ws.map((w, j) => (j === i ? { ...w, bits: w.bits.map((b, m) => (m === k ? { ...b, ...patch } : b)) } : w)));

  if (share) {
    return <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-accent-foreground"><Globe className="size-3.5" />{t("Shared")}</span>
      <span className="text-muted-foreground">{t("Shared anonymously in Explore")}</span>
      <Button variant="ghost" size="sm" disabled={busy} onClick={async () => {
        setBusy(true);
        try { await unsharePlan(share.id); toast.success(t("Plan no longer shared")); done(); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
      }}>{t("Unshare")}</Button>
    </div>;
  }

  return <>
    <Button variant="outline" onClick={() => void start()}><Globe />{t("Share with Keemoon")}</Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[92dvh] max-w-[calc(100%-1.5rem)] overflow-y-auto rounded-lg p-4 sm:max-w-2xl sm:p-6">
        <DialogTitle className="pr-8">{t("Share with Keemoon")}</DialogTitle>
        <DialogDescription>{t("Review before sharing: edit or remove anything personal. Your name is never shown.")}</DialogDescription>
        <div className="space-y-4">
          <div className="space-y-1.5"><Label htmlFor="share-topic">{t("Topic")}</Label><Input id="share-topic" value={topic} onChange={(e) => setTopic(e.target.value)} /></div>
          <div className="space-y-1.5"><Label htmlFor="share-goal">{t("Goal")}</Label><Textarea id="share-goal" rows={2} value={goal} onChange={(e) => setGoal(e.target.value)} /></div>
          {weeks.map((w, i) => <section key={i} className="space-y-2 rounded-lg border border-border p-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{t("Week")} {w.number}</p>
            <Input aria-label={`${t("Week")} ${w.number} · ${t("Title")}`} value={w.title} onChange={(e) => editWeek(i, { title: e.target.value })} />
            <Input aria-label={`${t("Week")} ${w.number} · ${t("Goal")}`} placeholder={t("Goal")} value={w.goal ?? ""} onChange={(e) => editWeek(i, { goal: e.target.value })} />
            <ul className="space-y-2 pt-1">
              {w.bits.map((b, k) => <li key={k} className="flex gap-2">
                <TypeIcon type={b.type} className="mt-0.5 size-7" />
                <div className="min-w-0 flex-1 space-y-1">
                  <Input aria-label={t("Title")} value={b.title} onChange={(e) => editBit(i, k, { title: e.target.value })} />
                  <Input aria-label={t("Objective")} placeholder={t("Objective")} className="text-sm" value={b.objective ?? ""} onChange={(e) => editBit(i, k, { objective: e.target.value })} />
                </div>
              </li>)}
            </ul>
          </section>)}
          {(plan.highlights?.length ?? 0) > 0 && <label className="flex items-start gap-2 text-sm">
            <Checkbox checked={withHighlights} onCheckedChange={(v) => setWithHighlights(v === true)} className="mt-0.5" />
            <span>{t("Include my 'What I learned' highlights")}<span className="mt-1 block text-muted-foreground">{plan.highlights!.join(" · ")}</span></span>
          </label>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>{t("Cancel")}</Button>
            <Button disabled={busy || !topic.trim()} onClick={() => void publish()}>{t("Publish")}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  </>;
}
