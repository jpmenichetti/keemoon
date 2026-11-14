import { createFileRoute } from "@tanstack/react-router";
import { Copy, Download } from "lucide-react";
import { toast } from "sonner";
import { PageTitle } from "@/components/app/bits";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/setup")({
  head: () => ({ meta: [{ title: "Connect Claude · Learning Agent" }, { name: "description", content: "How to connect Claude to Learning Agent." }] }),
  component: SetupPage,
});

// Filled in when the MCP server is added.
const MCP_URL = "https://mcp-url-coming-soon.example";

function SetupPage() {
  return (
    <div>
      <PageTitle title="Connect Claude">Claude plans your month and writes each lesson. Set it up once.</PageTitle>
      <ol className="space-y-4">
        <Step n={1} title="Copy the connector URL">
          <div className="mt-2 flex items-center gap-2 rounded-lg border border-border bg-background p-2 pl-3">
            <code className="flex-1 truncate text-sm">{MCP_URL}</code>
            <Button size="sm" variant="secondary" onClick={() => { navigator.clipboard.writeText(MCP_URL); toast.success("Copied"); }}>
              <Copy /> Copy
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Placeholder — the real address arrives in the next step.</p>
        </Step>
        <Step n={2} title="Add it as a custom connector in Claude">
          In Claude, open Settings → Connectors → Add custom connector, paste the URL, then sign in with the same Google account you use here.
        </Step>
        <Step n={3} title="Save the two Claude skills">
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" disabled><Download /> Planner skill</Button>
            <Button size="sm" variant="outline" disabled><Download /> Daily tutor skill</Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Downloads coming soon.</p>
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
