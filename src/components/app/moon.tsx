import { useId } from "react";
import { useT } from "@/lib/i18n";
import { moonFraction, moonLitPath } from "@/lib/moon-phase";

export const CRESCENT_PATH = "M27 4a14 14 0 1 0 1 23A12 12 0 0 1 27 4Z";

export function MoonMark({ className }: { className?: string }) {
  return <svg viewBox="0 0 36 36" className={className} aria-hidden="true" fill="currentColor"><path d={CRESCENT_PATH} /></svg>;
}

export function MoonPhase({ fraction, label, className = "size-12" }: { fraction: number; label: string; className?: string }) {
  const id = useId();
  const path = moonLitPath(fraction);
  return <svg viewBox="0 0 64 64" role="img" aria-labelledby={id} className={`shrink-0 ${className}`}>
    <title id={id}>{label}</title>
    <circle cx="32" cy="32" r="28" className="fill-secondary stroke-primary" strokeWidth="1.5" />
    {path && <path d={path} className="fill-primary" />}
  </svg>;
}

export function MoonProgress({ done, total }: { done: number; total: number }) {
  const { t, number } = useT();
  const fraction = moonFraction(done, total);
  const phase = fraction === 0 ? t("New moon") : fraction === 1 ? t("Full moon") : fraction < 0.5 ? t("Waxing crescent") : fraction === 0.5 ? t("First quarter") : t("Waxing gibbous");
  const count = `${number(done)} / ${number(total)} ${t("bits")}`;
  const phases = ["Waxing crescent", "First quarter", "Waxing gibbous", "Full moon"] as const;
  return <div className="min-w-0 space-y-3">
    <div className="flex items-center gap-3">
      <MoonPhase fraction={fraction} label={`${t("Progress")}: ${count} · ${phase}`} />
      <div className="min-w-0"><p className="text-xs text-muted-foreground">{t("Progress")}</p><p className="text-sm font-medium">{count}</p></div>
    </div>
    <ol className="grid grid-cols-4 gap-2 border-t border-border pt-3">
      {phases.map((name, index) => <li key={name} className="flex flex-col items-center gap-1 text-muted-foreground">
        <MoonPhase fraction={(index + 1) / 4} label={`${t("Week")} ${number(index + 1)} · ${t(name)}`} className="size-5" />
        <span className="whitespace-nowrap text-xs">{t("Week")} {number(index + 1)}</span>
      </li>)}
    </ol>
  </div>;
}