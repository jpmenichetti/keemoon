import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useT, LanguageSwitcher } from "@/lib/i18n";
import { MoonMark } from "@/components/app/moon";
import { Button } from "@/components/ui/button";

class MissingRequest extends Error {}

export const Route = createFileRoute("/.lovable/oauth/consent")({
  // The session lives in browser storage; SSR would redirect signed-in users.
  ssr: false,
  head: () => ({ meta: [
    { title: "Connect to Keemoon" },
    { name: "description", content: "Allow an app such as Claude or ChatGPT to use your Keemoon account." },
    { property: "og:title", content: "Connect to Keemoon" },
    { property: "og:description", content: "Allow an app such as Claude or ChatGPT to use your Keemoon account." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  validateSearch: (s: Record<string, unknown>) => ({
    authorization_id: typeof s["authorization_id"] === "string" ? s["authorization_id"] : "",
  }),
  loaderDeps: ({ search }) => ({ id: search.authorization_id }),
  beforeLoad: async ({ search, location }) => {
    if (!search.authorization_id) throw new MissingRequest();
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/", search: { next: location.pathname + location.searchStr } });
  },
  loader: async ({ deps }) => {
    const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(deps.id);
    if (error || !data) throw new MissingRequest();
    if (!("authorization_id" in data)) throw redirect({ href: data.redirect_url });
    return data;
  },
  component: Consent,
  errorComponent: () => {
    const { t } = useT();
    return <Shell><p role="alert" className="text-sm text-muted-foreground">{t("This connection request is missing or has expired. Start again from Claude or ChatGPT.")}</p></Shell>;
  },
});

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center px-6 py-12">
      <div className="absolute right-4 top-4"><LanguageSwitcher /></div>
      <div className="w-full max-w-sm rounded-2xl bg-card p-6 text-center shadow-soft">
        <MoonMark className="mx-auto size-10 text-primary" />
        <div className="mt-4">{children}</div>
      </div>
    </main>
  );
}

function Consent() {
  const { t } = useT();
  const details = Route.useLoaderData();
  const { authorization_id } = Route.useSearch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const client = details.client?.name || t("An app");
  let host = details.redirect_uri;
  try { host = new URL(details.redirect_uri).host; } catch { /* keep raw */ }

  async function decide(approve: boolean) {
    setBusy(true); setError(false);
    const opts = { skipBrowserRedirect: true };
    const { data, error } = approve
      ? await supabase.auth.oauth.approveAuthorization(authorization_id, opts)
      : await supabase.auth.oauth.denyAuthorization(authorization_id, opts);
    if (error || !data?.redirect_url) { setBusy(false); setError(true); return; }
    window.location.href = data.redirect_url;
  }

  return (
    <Shell>
      <h1 className="text-2xl font-semibold">{t("Connect an app to Keemoon")}</h1>
      <p className="mt-3 font-serif leading-relaxed"><strong>{client}</strong> {t("wants to use Keemoon as you.")}</p>
      <p className="mt-3 text-sm text-muted-foreground">{t("It will be able to read your plans and lessons and save your notes and progress. Your privacy rules still apply.")}</p>
      <dl className="mt-4 space-y-1 text-left text-xs text-muted-foreground">
        <div><dt className="inline">{t("Signed in as")}: </dt><dd className="inline font-medium text-foreground">{details.user.email}</dd></div>
        <div><dt className="inline">{t("Returns to")}: </dt><dd className="inline break-all">{host}</dd></div>
      </dl>
      {error && <p role="alert" className="mt-4 text-sm text-destructive">{t("Could not complete the connection. Please try again.")}</p>}
      <div className="mt-6 flex flex-col gap-2">
        <Button disabled={busy} onClick={() => decide(true)}>{t("Allow")}</Button>
        <Button variant="outline" disabled={busy} onClick={() => decide(false)}>{t("Cancel connection")}</Button>
      </div>
      <a href="/privacy" target="_blank" rel="noreferrer" className="mt-4 inline-block text-xs text-muted-foreground underline underline-offset-4">{t("Privacy policy")}</a>
    </Shell>
  );
}
