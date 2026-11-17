import { Heart, EyeOff, Eye } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setLike, setSharedHidden, type SharedCard } from "@/lib/api";
import { useT } from "@/lib/i18n";

export function languageName(code: string) {
  return code === "es" ? "Español" : code === "en" ? "English" : code.toUpperCase();
}

export function useSize() {
  const { t, number } = useT();
  return (p: Pick<SharedCard, "weeks" | "bits">) => `${number(p.weeks)} ${t("weeks")} · ${number(p.bits)} ${t("bits")}`;
}

export function LikeButton({ plan }: { plan: Pick<SharedCard, "id" | "liked"> }) {
  const { t, errorMessage } = useT();
  const qc = useQueryClient();
  return <Button variant="ghost" size="icon" aria-label={t("Like")} aria-pressed={plan.liked} onClick={async (e) => {
    e.preventDefault(); e.stopPropagation();
    try { await setLike(plan.id, !plan.liked); void qc.invalidateQueries({ queryKey: ["explore"] }); } catch (err) { toast.error(errorMessage(err)); }
  }}><Heart className={plan.liked ? "size-5 fill-primary text-primary" : "size-5 text-muted-foreground"} /></Button>;
}

export function HideButton({ plan }: { plan: Pick<SharedCard, "id" | "hidden"> }) {
  const { t, errorMessage } = useT();
  const qc = useQueryClient();
  return <Button variant="ghost" size="sm" onClick={async (e) => {
    e.preventDefault(); e.stopPropagation();
    try { await setSharedHidden(plan.id, !plan.hidden); void qc.invalidateQueries({ queryKey: ["explore"] }); } catch (err) { toast.error(errorMessage(err)); }
  }}>{plan.hidden ? <><Eye />{t("Unhide")}</> : <><EyeOff />{t("Hide")}</>}</Button>;
}
