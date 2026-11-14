// Streak = consecutive learning days with at least one finished bit.
// Sundays are rest days: they never break a streak. Today gets a grace period
// (an unfinished today does not reset the streak yet).
function dayKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

export function computeStreak(completedAt: (string | Date | null)[], today = new Date()): number {
  const done = new Set(
    completedAt.filter(Boolean).map((v) => dayKey(new Date(v as string | Date))),
  );
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let count = 0;
  for (let i = 0; i < 400; i++) {
    const has = done.has(dayKey(d));
    if (has) count++;
    else if (!(d.getDay() === 0 || i === 0)) break;
    d.setDate(d.getDate() - 1);
  }
  return count;
}

export type BitLike = { position: number; status: string };
export function nextBit<T extends BitLike>(bits: T[]): T | undefined {
  return [...bits]
    .sort((a, b) => a.position - b.position)
    .find((b) => b.status === "pending" || b.status === "presented" || b.status === "skipped");
}
