import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { fetchSettings, saveSettings } from "@/lib/api";
import { loadDemoPlan, deleteDemoPlans } from "@/lib/demo";
import { PageTitle } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGate } from "./route";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings · Learning Agent" }, { name: "description", content: "Timezone, daily time and research window." }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const qc = useQueryClient();
  const gate = useGate();
  const q = useQuery({ queryKey: ["settings"], queryFn: fetchSettings });
  const [tz, setTz] = useState("");
  const [time, setTime] = useState("");
  const [months, setMonths] = useState(3);
  const [busy, setBusy] = useState(false);
  const zones = useMemo(() => (Intl as unknown as { supportedValuesOf(k: string): string[] }).supportedValuesOf("timeZone"), []);

  useEffect(() => {
    if (!q.data && q.isLoading) return;
    setTz(q.data?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone);
    setTime(q.data?.daily_run_time?.slice(0, 5) ?? "");
    setMonths(q.data?.default_research_window_months ?? 3);
  }, [q.data, q.isLoading]);

  const act = async (fn: () => Promise<unknown>, msg: string) => {
    setBusy(true);
    try { await fn(); toast.success(msg); qc.invalidateQueries(); } catch (e) { toast.error((e as Error).message); }
    setBusy(false);
  };

  return (
    <div>
      <PageTitle title="Settings" />
      <form
        className="space-y-5 rounded-2xl bg-card p-5 shadow-soft"
        onSubmit={(e) => { e.preventDefault(); act(() => saveSettings({ timezone: tz || null, daily_run_time: time || null, default_research_window_months: months }), "Settings saved"); }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="tz">Timezone</Label>
          <select id="tz" value={tz} onChange={(e) => setTz(e.target.value)} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
            {zones.map((z) => <option key={z} value={z}>{z}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="time">Daily run time</Label>
          <Input id="time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          <p className="text-xs text-muted-foreground">When Claude should prepare your daily bit.</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="months">Default research window (months)</Label>
          <Input id="months" type="number" min={1} max={36} value={months} onChange={(e) => setMonths(Number(e.target.value))} />
          <p className="text-xs text-muted-foreground">How recent sources should be for research bits.</p>
        </div>
        <Button type="submit" disabled={busy}>Save</Button>
      </form>

      {gate.data?.isOwner && (
        <section className="mt-8 rounded-2xl border border-dashed border-border p-5">
          <h2 className="text-lg font-semibold">Demo data</h2>
          <p className="mt-1 text-sm text-muted-foreground">Load a sample "Surgical robotics fundamentals" month to try the dashboard.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" disabled={busy} onClick={() => act(loadDemoPlan, "Demo plan loaded")}>Load demo plan</Button>
            <Button variant="ghost" disabled={busy} onClick={() => act(deleteDemoPlans, "Demo plan deleted")}>Delete demo plan</Button>
          </div>
        </section>
      )}
    </div>
  );
}
