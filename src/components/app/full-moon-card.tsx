import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Share2, Moon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { fetchCardCounts, fetchDisplayName, savePlanHighlights, type Plan } from "@/lib/api";
import { downloadCard, renderFullMoonCard } from "@/lib/full-moon-card";
import { useT } from "@/lib/i18n";
import { SharePlan } from "@/components/app/share-plan";

export function FullMoonCard({ plan }: { plan: Plan }) {
  const { t, errorMessage } = useT();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [highlights, setHighlights] = useState<string[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [canShare, setCanShare] = useState(false);
  const saved = useRef("");
  const nameEdited = useRef(false);
  const info = useQuery({ queryKey: ["cardInfo", plan.id], queryFn: async () => {
    const [counts, displayName] = await Promise.all([fetchCardCounts(plan.id), fetchDisplayName()]);
    return { ...counts, displayName };
  }, enabled: open });
  useEffect(() => { if (info.data && !nameEdited.current) setName(info.data.displayName); }, [info.data]);
  useEffect(() => {
    if (!open || !info.data) return;
    let canceled = false;
    setFile(null); setCanShare(false);
    const timer = setTimeout(() => {
      void (async () => {
        try {
          const lines = highlights.map(s => s.trim()).filter(Boolean);
          const key = JSON.stringify(lines);
          if (saved.current !== key) {
            await savePlanHighlights(plan.id, lines);
            saved.current = key;
            void qc.invalidateQueries({ queryKey: ["library"] });
            void qc.invalidateQueries({ queryKey: ["plan"] });
            void qc.invalidateQueries({ queryKey: ["latestCompleted"] });
          }
          const blob = await renderFullMoonCard({ topic: plan.topic, language: plan.language, name, highlights: lines, weeks: info.data?.weeks ?? 0, bits: info.data?.bits ?? 0, start: plan.start_date, completed: plan.completed_at ?? plan.end_date });
          if (canceled) return;
          const image = new File([blob], `keemoon-full-moon-${plan.language}.png`, { type: "image/png" });
          setFile(image);
          setCanShare(!!navigator.canShare?.({ files: [image] }));
        } catch (error) { if (!canceled) toast.error(errorMessage(error)); }
      })();
    }, 500);
    return () => { canceled = true; clearTimeout(timer); };
  }, [open, info.data, name, highlights, plan.id, plan.topic, plan.language, plan.start_date, plan.completed_at, plan.end_date, qc]);
  useEffect(() => {
    if (!file) return;
    const next = URL.createObjectURL(file); setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  if (plan.status !== "completed") return null;
  const changeOpen = (value: boolean) => {
    if (value) {
      const lines = plan.highlights ?? [];
      saved.current = JSON.stringify(lines);
      setHighlights([lines[0] ?? "", lines[1] ?? "", lines[2] ?? ""]);
      nameEdited.current = false; setName(info.data?.displayName ?? "");
      setFile(null); setUrl("");
    } else {
      const lines = highlights.map(s => s.trim()).filter(Boolean);
      if (saved.current !== JSON.stringify(lines)) {
        void savePlanHighlights(plan.id, lines).then(() => {
          void qc.invalidateQueries({ queryKey: ["library"] });
          void qc.invalidateQueries({ queryKey: ["plan"] });
          void qc.invalidateQueries({ queryKey: ["latestCompleted"] });
        }).catch(error => toast.error(errorMessage(error)));
      }
    }
    setOpen(value);
  };
  return <>
    <Button variant="outline" onClick={() => changeOpen(true)}><Moon />{t("Your full moon card")}</Button>
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent aria-describedby={undefined} className="max-h-[92dvh] max-w-[calc(100%-1.5rem)] overflow-y-auto rounded-lg p-4 sm:max-w-3xl sm:p-6">
        <DialogTitle className="pr-8">{t("Your full moon card")}</DialogTitle>
        <div className="grid min-w-0 gap-5 sm:grid-cols-[1fr_1fr]">
          <div className="flex justify-center">
            {url ? <img src={url} width={1080} height={1350} alt={t("Your full moon card")} className="aspect-[4/5] w-full max-w-[208px] object-contain shadow-soft sm:max-w-none" /> : <div className="flex aspect-[4/5] w-full max-w-[208px] items-center justify-center bg-secondary text-sm text-muted-foreground sm:max-w-none">{t("Loading…")}</div>}
          </div>
          <div className="min-w-0 space-y-4">
            <div className="space-y-1.5"><Label htmlFor={`card-name-${plan.id}`}>{t("Name")}</Label><Input id={`card-name-${plan.id}`} value={name} onChange={e => { nameEdited.current = true; setFile(null); setName(e.target.value); }} /></div>
            <fieldset className="space-y-2"><legend className="mb-1 text-sm font-medium">{t("What I learned")}</legend>
              {[0, 1, 2].map(i => <Input key={i} aria-label={`${t("Highlight")} ${i + 1}`} value={highlights[i] ?? ""} maxLength={90} onChange={e => { setFile(null); setHighlights(lines => lines.map((s, j) => j === i ? e.target.value : s)); }} />)}
            </fieldset>
            <div className="flex flex-wrap gap-2">
              <Button disabled={!file} onClick={() => { if (file) downloadCard(file); }}><Download />{t("Download image")}</Button>
              {canShare && <Button variant="outline" disabled={!file} onClick={() => {
                if (!file) return;
                void navigator.share({ files: [file], title: "Keemoon" }).catch(error => {
                  if (error instanceof DOMException && error.name === "AbortError") return;
                  downloadCard(file);
                });
              }}><Share2 />{t("Share")}</Button>}
            </div>
            <div className="border-t border-border pt-4"><SharePlan plan={plan} /></div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  </>;
}