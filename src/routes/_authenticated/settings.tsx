import { useT } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { fetchSettings, saveSettings, fetchPreferences, addPreference, updatePreference, removePreference } from "@/lib/api";
import { Pencil, Trash2, Check, X } from "lucide-react";
import { loadDemoPlan } from "@/lib/demo";
import { useServerFn } from "@tanstack/react-start";
import { changePlan } from "@/lib/plan-lifecycle.functions";
import { PageTitle } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGate } from "./route";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { deleteAccount } from "@/lib/account.functions";
import { deleteConfirmWord, isDeleteConfirmed } from "@/lib/account";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings · Keemoon" }, { name: "description", content: "Timezone, daily time and research window." }, { property: "og:title", content: "Settings · Keemoon" }, { property: "og:description", content: "Timezone, daily time and research window." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { t, label, date, number, dayLabel, errorMessage, language, setLanguage } = useT();
  const qc = useQueryClient();
  const change = useServerFn(changePlan);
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
    try { await fn(); toast.success(msg); qc.invalidateQueries(); } catch (e) { toast.error(errorMessage(e)); }
    setBusy(false);
  };

  return (
    <div>
      <PageTitle title={t("Settings")} />
      <form
        className="space-y-5 rounded-2xl bg-card p-5 shadow-soft"
        onSubmit={(e) => { e.preventDefault(); act(() => saveSettings({ timezone: tz || null, daily_run_time: time || null, default_research_window_months: months }), t("Settings saved")); }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="ui-language">{t("UI language")}</Label>
          <select id="ui-language" value={language} onChange={(e) => void setLanguage(e.target.value as "en" | "es")} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="en">{t("English")}</option><option value="es">{t("Spanish")}</option></select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tz">{t("Timezone")}</Label>
          <select id="tz" value={tz} onChange={(e) => setTz(e.target.value)} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
            {zones.map((z) => <option key={z} value={z}>{z}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="time">{t("Daily run time")}</Label>
          <Input id="time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          <p className="text-xs text-muted-foreground">{t("When your assistant should prepare your daily bit.")}</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="months">{t("Default research window (months)")}</Label>
          <Input id="months" type="number" min={1} max={36} value={months} onChange={(e) => setMonths(Number(e.target.value))} />
          <p className="text-xs text-muted-foreground">{t("How recent sources should be for research bits.")}</p>
        </div>
        <Button type="submit" disabled={busy}>{t("Save")}</Button>
      </form>

      <Preferences />

      {gate.data?.isOwner && (
        <section className="mt-8 rounded-2xl border border-dashed border-border p-5">
          <h2 className="text-lg font-semibold">{t("Demo data")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("Load a sample \"Surgical robotics fundamentals\" month to try the dashboard.")}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" disabled={busy} onClick={() => act(loadDemoPlan, t("Demo plan loaded"))}>{t("Load demo plan")}</Button>
            <Button variant="ghost" disabled={busy} onClick={() => act(() => change({ data: { action: "delete_demo" } }), t("Demo plan deleted"))}>{t("Delete demo plan")}</Button>
          </div>
        </section>
      )}

      <DeleteAccount />
    </div>
  );
}

function DeleteAccount() {
  const { t, language, errorMessage } = useT();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const remove = useServerFn(deleteAccount);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      await remove();
      await qc.cancelQueries();
      qc.clear();
      await supabase.auth.signOut();
      toast.success(t("Your account was deleted"));
      navigate({ to: "/", replace: true });
    } catch (e) { toast.error(errorMessage(e)); setBusy(false); }
  };
  return (
    <section className="mt-8 rounded-2xl border border-destructive/40 p-5">
      <h2 className="text-lg font-semibold text-destructive">{t("Delete account")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t("Permanently delete your account and all your data: plans, lessons, notes, preferences, likes, plans you shared in Explore and articles you published on the blog. Claude or ChatGPT will lose access. This cannot be undone.")}</p>
      <AlertDialog onOpenChange={(open) => { if (!open) setText(""); }}>
        <AlertDialogTrigger asChild><Button variant="destructive" className="mt-4">{t("Delete account")}</Button></AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Delete your account?")}</AlertDialogTitle>
            <AlertDialogDescription>{t("Permanently delete your account and all your data: plans, lessons, notes, preferences, likes, plans you shared in Explore and articles you published on the blog. Claude or ChatGPT will lose access. This cannot be undone.")}</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="delete-confirm">{t("Type DELETE to confirm")}</Label>
            <Input id="delete-confirm" value={text} onChange={(e) => setText(e.target.value)} placeholder={deleteConfirmWord(language)} autoComplete="off" />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>{t("Cancel")}</AlertDialogCancel>
            <Button variant="destructive" disabled={busy || !isDeleteConfirmed(text, language)} onClick={run}>{t("Delete permanently")}</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function Preferences() {
  const { t, label, errorMessage } = useT();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["preferences"], queryFn: fetchPreferences });
  const [text, setText] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const run = async (fn: () => Promise<void>, msg: string) => {
    try { await fn(); toast.success(msg); qc.invalidateQueries({ queryKey: ["preferences"] }); } catch (e) { toast.error(errorMessage(e)); }
  };
  return (
    <section className="mt-8 rounded-2xl bg-card p-5 shadow-soft">
      <h2 className="text-lg font-semibold">{t("My preferences")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t("You can also just tell your assistant, e.g. 'from now on, make my bits shorter'.")}</p>
      <ul className="mt-4 divide-y divide-border">
        {(q.data ?? []).map((p) => (
          <li key={p.id} className="flex items-center gap-2 py-2">
            {editing === p.id ? (
              <>
                <Input value={draft} onChange={(e) => setDraft(e.target.value)} className="flex-1" aria-label={t("Edit preference")} />
                <Button size="icon" variant="ghost" aria-label={t("Save")} disabled={!draft.trim()} onClick={() => run(async () => { await updatePreference(p.id, draft); setEditing(null); }, t("Preference updated"))}><Check /></Button>
                <Button size="icon" variant="ghost" aria-label={t("Cancel")} onClick={() => setEditing(null)}><X /></Button>
              </>
            ) : (
              <>
                <span className="flex-1 text-sm">{p.text}</span>
                <Button size="icon" variant="ghost" aria-label={`${t("Edit")} ${p.text}`} onClick={() => { setEditing(p.id); setDraft(p.text); }}><Pencil /></Button>
                <Button size="icon" variant="ghost" aria-label={`${t("Delete")} ${p.text}`} onClick={() => run(() => removePreference(p.id), t("Preference deleted"))}><Trash2 /></Button>
              </>
            )}
          </li>
        ))}
        {q.data?.length === 0 && <li className="py-2 text-sm text-muted-foreground">{t("No preferences yet.")}</li>}
      </ul>
      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) run(async () => { await addPreference(text); setText(""); }, t("Preference added")); }}>
        <Input placeholder={t("e.g. Assume I'm a beginner")} value={text} onChange={(e) => setText(e.target.value)} maxLength={300} />
        <Button type="submit">{t("Add")}</Button>
      </form>
    </section>
  );
}
