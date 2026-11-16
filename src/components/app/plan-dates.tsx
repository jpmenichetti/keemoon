import { useT } from "@/lib/i18n";
import type { Plan } from "@/lib/api";

// Plans are self-paced: end_date is only an estimate; completed plans show the real date.
export function PlanDates({ plan, className }: { plan: Pick<Plan, "start_date" | "end_date" | "status" | "completed_at">; className?: string }) {
  const { t, date } = useT();
  const parts: string[] = [];
  if (plan.start_date) parts.push(`${t("Started")} ${date(plan.start_date)}`);
  if (plan.status === "completed" && plan.completed_at) parts.push(`${t("Completed on")} ${date(plan.completed_at)}`);
  else if (plan.end_date) parts.push(`${t("Est. end")} ${date(plan.end_date)}`);
  if (!parts.length) return null;
  return <p className={className}>{parts.join(" · ")}</p>;
}
