import { useT } from "@/lib/i18n";
import { BookOpen, Search, PenLine, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

export const typeMeta = {
  concept: { icon: BookOpen, label: "Concept" },
  research: { icon: Search, label: "Research" },
  practice: { icon: PenLine, label: "Practice" },
  review: { icon: RotateCcw, label: "Review" },
} as const;

export function TypeIcon({ type, className }: { type: keyof typeof typeMeta; className?: string }) {
  const { t, label, date, number, dayLabel } = useT();
  const Icon = typeMeta[type].icon;
  return (
    <span
      className={cn(
        "inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground",
        className,
      )}
      aria-label={label(typeMeta[type].label)}
    >
      <Icon className="size-4" />
    </span>
  );
}

const statusStyle: Record<string, string> = {
  pending: "bg-muted text-muted-foreground",
  presented: "bg-accent text-accent-foreground",
  done: "bg-primary text-primary-foreground",
  skipped: "bg-warn-soft text-foreground",
};

export function StatusBadge({ status }: { status: string }) {
  const { t, label, date, number, dayLabel } = useT();
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize",
        statusStyle[status],
      )}
    >
      {label(status === "presented" ? "in progress" : status)}
    </span>
  );
}

export function PageTitle({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: React.ReactNode }) {
  
  return (
    <header className="mb-6">
      {eyebrow && <p className="text-xs font-semibold uppercase tracking-widest text-primary">{eyebrow}</p>}
      <h1 className="mt-1 text-3xl font-semibold text-foreground">{title}</h1>
      {children && <div className="mt-2 text-muted-foreground">{children}</div>}
    </header>
  );
}
