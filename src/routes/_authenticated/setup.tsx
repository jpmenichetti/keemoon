import { useT } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { Copy, KeyRound, ShieldAlert } from "lucide-react";
import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { regenerateMcpKey } from "@/lib/mcp-keys.functions";
import { toast } from "sonner";
import { PageTitle } from "@/components/app/bits";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/setup")({
  head: () => ({ meta: [{ title: "Connect Claude or ChatGPT · Keemoon" }, { name: "description", content: "How to connect Claude or ChatGPT to Keemoon." }, { property: "og:title", content: "Connect Claude or ChatGPT · Keemoon" }, { property: "og:description", content: "How to connect Claude or ChatGPT to Keemoon." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: SetupPage,
});

function ConnectorUrl() {
  const { t, label, date, number, dayLabel, errorMessage } = useT();
  const qc = useQueryClient();
  const regen = useServerFn(regenerateMcpKey);
  const [key, setKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const existing = useQuery({
    queryKey: ["mcpKey"],
    queryFn: async () => (await supabase.from("mcp_keys").select("created_at, last_used_at").maybeSingle()).data,
  });
  const [origin, setOrigin] = useState("");
  useEffect(() => { setOrigin(window.location.origin); }, []);
  const url = key && origin ? `${origin}/api/mcp?key=${key}` : null;
  const generate = async () => {
    if (existing.data && !confirm(t("Regenerate? Your current connector URL will stop working."))) return;
    setBusy(true);
    try { const r = await regen(); setKey(r.key); qc.invalidateQueries({ queryKey: ["mcpKey"] }); }
    catch (e) { toast.error(errorMessage(e)); }
    setBusy(false);
  };
  return (
    <div className="mt-2 space-y-2">
      {url ? (
        <div className="flex items-center gap-2 rounded-lg border border-border bg-background p-2 pl-3">
          <code className="flex-1 truncate text-sm">{url}</code>
          <Button size="sm" variant="secondary" onClick={() => { navigator.clipboard.writeText(url).then(() => toast.success(t("Copied"))).catch((e) => toast.error(errorMessage(e))); }}>
            <Copy /> {t("Copy")}
          </Button>
        </div>
      ) : existing.data ? (
        <p className="text-sm">{t("Connector created")}: {date(existing.data.created_at)} · {existing.data.last_used_at ? `${t("last used")}: ${date(existing.data.last_used_at)}` : t("not used yet")}. {t("It's only shown once — regenerate if you lost it.")}</p>
      ) : null}
      {url && <p className="text-xs font-medium text-foreground">{t("Copy it now \u2014 it won't be shown again.")}</p>}
      <Button size="sm" variant={existing.data ? "outline" : "default"} disabled={busy} onClick={generate}>
        <KeyRound /> {existing.data ? t("Regenerate URL") : t("Generate my URL")}
      </Button>
      <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
        <ShieldAlert className="mt-0.5 size-3.5 shrink-0" /> {t("Keep it private: anyone with this URL can read and change your learning data.")}
      </p>
    </div>
  );
}

function ConnectorAddress() {
  const { t, errorMessage } = useT();
  const [origin, setOrigin] = useState("");
  useEffect(() => { setOrigin(window.location.origin); }, []);
  const url = origin ? `${origin}/api/mcp` : "";
  return (
    <div className="mt-2 space-y-2">
      <p>{t("In Claude, open Settings \u2192 Connectors \u2192 Add custom connector. In ChatGPT, open Settings \u2192 Apps & Connectors \u2192 Advanced settings, turn on Developer mode, then select Create. Name it \"Keemoon\", paste this address and choose OAuth. You'll be asked to sign in with Google and allow access.")}</p>
      <div className="flex items-center gap-2 rounded-lg border border-border bg-background p-2 pl-3">
        <code className="flex-1 truncate text-sm text-foreground">{url}</code>
        <Button size="sm" variant="secondary" disabled={!url} onClick={() => { navigator.clipboard.writeText(url).then(() => toast.success(t("Copied"))).catch((e) => toast.error(errorMessage(e))); }}>
          <Copy /> {t("Copy")}
        </Button>
      </div>
    </div>
  );
}

function SetupPage() {
  const { t, label, date, number, dayLabel, errorMessage } = useT();
  return (
    <div>
      <PageTitle title={t("Connect Claude or ChatGPT")}>{t("Claude or ChatGPT plans your month and writes each lesson. Set it up once.")}</PageTitle>
      <ol className="space-y-4">
        <Step n={1} title={t("Add Keemoon in Claude or ChatGPT")}>
          <ConnectorAddress />
        </Step>
        <Step n={2} title={t("In any Claude or ChatGPT chat, say \"start a new learning month\"")}>
          {t("Your assistant will ask your time zone and daily time, build your plan with you and create your daily scheduled task.")}
        </Step>
        <Step n={3} title={t("Optional: tell your assistant your preferences")}>
          {t("Say things like \"make my bits shorter\", or add them in Settings under My preferences.")}
        </Step>
      </ol>
      <details className="mt-6 rounded-2xl bg-card p-5 shadow-soft">
        <summary className="cursor-pointer font-semibold">{t("Advanced: personal connector URL")}</summary>
        <div className="mt-2 space-y-2 text-sm text-muted-foreground">
          <p>{t("Use this only if signing in from your assistant doesn't work for you.")} {t("In Claude, open Settings \u2192 Connectors \u2192 Add custom connector. In ChatGPT, create a connector in Developer mode. Name it \"Keemoon\" and paste your URL.")}</p>
          <ConnectorUrl />
        </div>
      </details>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  const { number } = useT();
  return (
    <li className="flex gap-4 rounded-2xl bg-card p-5 shadow-soft">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground">{number(n)}</span>
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold">{title}</h2>
        <div className="mt-1 text-sm text-muted-foreground">{children}</div>
      </div>
    </li>
  );
}
