import { createFileRoute } from "@tanstack/react-router";
import { Copy, Download, KeyRound, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { regenerateMcpKey } from "@/lib/mcp-keys.functions";
import { toast } from "sonner";
import { PageTitle } from "@/components/app/bits";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/setup")({
  head: () => ({ meta: [{ title: "Connect Claude · Learning Agent" }, { name: "description", content: "How to connect Claude to Learning Agent." }] }),
  component: SetupPage,
});

function ConnectorUrl() {
  const qc = useQueryClient();
  const regen = useServerFn(regenerateMcpKey);
  const [key, setKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const existing = useQuery({
    queryKey: ["mcpKey"],
    queryFn: async () => (await supabase.from("mcp_keys").select("created_at, last_used_at").maybeSingle()).data,
  });
  const url = key ? `${window.location.origin}/api/mcp?key=${key}` : null;
  const generate = async () => {
    if (existing.data && !confirm("Regenerate? Your current connector URL will stop working.")) return;
    setBusy(true);
    try { const r = await regen(); setKey(r.key); qc.invalidateQueries({ queryKey: ["mcpKey"] }); }
    catch (e) { toast.error((e as Error).message); }
    setBusy(false);
  };
  return (
    <div className="mt-2 space-y-2">
      {url ? (
        <div className="flex items-center gap-2 rounded-lg border border-border bg-background p-2 pl-3">
          <code className="flex-1 truncate text-sm">{url}</code>
          <Button size="sm" variant="secondary" onClick={() => { navigator.clipboard.writeText(url); toast.success("Copied"); }}>
            <Copy /> Copy
          </Button>
        </div>
      ) : existing.data ? (
        <p className="text-sm">You already have a connector URL (created {new Date(existing.data.created_at).toLocaleDateString()}{existing.data.last_used_at ? `, last used ${new Date(existing.data.last_used_at).toLocaleString()}` : ", not used yet"}). It's only shown once — regenerate if you lost it.</p>
      ) : null}
      {url && <p className="text-xs font-medium text-foreground">Copy it now — it won't be shown again.</p>}
      <Button size="sm" variant={existing.data ? "outline" : "default"} disabled={busy} onClick={generate}>
        <KeyRound /> {existing.data ? "Regenerate URL" : "Generate my URL"}
      </Button>
      <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
        <ShieldAlert className="mt-0.5 size-3.5 shrink-0" /> Keep it private: anyone with this URL can read and change your learning data.
      </p>
    </div>
  );
}

function SetupPage() {
  return (
    <div>
      <PageTitle title="Connect Claude">Claude plans your month and writes each lesson. Set it up once.</PageTitle>
      <ol className="space-y-4">
        <Step n={1} title="Your personal connector URL">
          <ConnectorUrl />
        </Step>
        <Step n={2} title="Add it as a custom connector in Claude">
          In Claude, open Settings → Connectors → Add custom connector, give it a name like "Learning Agent", and paste your URL.
        </Step>
        <Step n={3} title="Save the two Claude skills">
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" asChild>
              <a href="/skills/start-learning-month.zip" download><Download /> Planner skill</a>
            </Button>
            <Button size="sm" variant="outline" asChild>
              <a href="/skills/daily-learning-bit.zip" download><Download /> Daily tutor skill</a>
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">In Claude, go to the Skills section in Settings and upload each zip.</p>
        </Step>
        <Step n={4} title='Say "start a new learning month"'>
          Claude will ask about your topic and goal, build a 4-week plan, and it will appear here.
        </Step>
      </ol>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-4 rounded-2xl bg-card p-5 shadow-soft">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground">{n}</span>
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold">{title}</h2>
        <div className="mt-1 text-sm text-muted-foreground">{children}</div>
      </div>
    </li>
  );
}
