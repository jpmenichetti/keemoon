import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { fetchSettings, saveSettings, fetchPreferences, addPreference, updatePreference, removePreference } from "@/lib/api";
import { Pencil, Trash2, Check, X } from "lucide-react";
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

      <Preferences />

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

function Preferences() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["preferences"], queryFn: fetchPreferences });
  const [text, setText] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const run = async (fn: () => Promise<void>, msg: string) => {
    try { await fn(); toast.success(msg); qc.invalidateQueries({ queryKey: ["preferences"] }); } catch (e) { toast.error((e as Error).message); }
  };
  return (
    <section className="mt-8 rounded-2xl bg-card p-5 shadow-soft">
      <h2 className="text-lg font-semibold">My preferences</h2>
      <p className="mt-1 text-sm text-muted-foreground">You can also just tell Claude, e.g. 'from now on, make my bits shorter'.</p>
      <ul className="mt-4 divide-y divide-border">
        {(q.data ?? []).map((p) => (
          <li key={p.id} className="flex items-center gap-2 py-2">
            {editing === p.id ? (
              <>
                <Input value={draft} onChange={(e) => setDraft(e.target.value)} className="flex-1" aria-label="Edit preference" />
                <Button size="icon" variant="ghost" aria-label="Save" disabled={!draft.trim()} onClick={() => run(async () => { await updatePreference(p.id, draft); setEditing(null); }, "Preference updated")}><Check /></Button>
                <Button size="icon" variant="ghost" aria-label="Cancel" onClick={() => setEditing(null)}><X /></Button>
              </>
            ) : (
              <>
                <span className="flex-1 text-sm">{p.text}</span>
                <Button size="icon" variant="ghost" aria-label={`Edit ${p.text}`} onClick={() => { setEditing(p.id); setDraft(p.text); }}><Pencil /></Button>
                <Button size="icon" variant="ghost" aria-label={`Delete ${p.text}`} onClick={() => run(() => removePreference(p.id), "Preference deleted")}><Trash2 /></Button>
              </>
            )}
          </li>
        ))}
        {q.data?.length === 0 && <li className="py-2 text-sm text-muted-foreground">No preferences yet.</li>}
      </ul>
      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) run(async () => { await addPreference(text); setText(""); }, "Preference added"); }}>
        <Input placeholder="e.g. Assume I'm a beginner" value={text} onChange={(e) => setText(e.target.value)} maxLength={300} />
        <Button type="submit">Add</Button>
      </form>
    </section>
  );
}
