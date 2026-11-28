import { useT } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { Copy } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { PageTitle } from "@/components/app/bits";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/setup")({
  head: () => ({ meta: [{ title: "Connect Claude or ChatGPT · Keemoon" }, { name: "description", content: "How to connect Claude or ChatGPT to Keemoon." }, { property: "og:title", content: "Connect Claude or ChatGPT · Keemoon" }, { property: "og:description", content: "How to connect Claude or ChatGPT to Keemoon." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: SetupPage,
});

function ConnectorAddress() {
  const { t, errorMessage } = useT();
  const [origin, setOrigin] = useState("");
  useEffect(() => { setOrigin(window.location.origin); }, []);
  const url = origin ? `${origin}/api/mcp` : "";
  return (
    <div className="mt-2 space-y-2">
      <p>{t("In Claude, open Settings \u2192 Connectors \u2192 Add custom connector. In ChatGPT, open Apps in the sidebar and create a new one. Name it \"Keemoon\", paste this address and choose OAuth. You'll be asked to sign in with Google and allow access.")}</p>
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
