import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { toast } from "sonner";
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
  beforeLoad: ({ search }) => {
    if (!search.authorization_id) throw new MissingRequest();
  },
  // Assistants open this page in a fresh browser with no Keemoon session.
  // Sign in right here (returning to this same address) instead of bouncing to
  // the landing page, which looks like the flow broke. The root auth listener
  // re-runs this loader once the session lands.
  loader: async ({ deps }) => {
    const { data: s } = await supabase.auth.getSession();
    if (!s.session) return null;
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
  const loaded = Route.useLoaderData();
  if (!loaded) return <SignIn />;
  return <Approve details={loaded} />;
}

function SignIn() {
  const { t } = useT();
  const [busy, setBusy] = useState(false);
  async function signIn() {
    setBusy(true);
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.href });
    if (r.error) { toast.error(t("Sign-in failed. Please try again.")); setBusy(false); }
  }
  return (
    <Shell>
      <h1 className="text-2xl font-semibold">{t("Sign in to connect")}</h1>
      <p className="mt-3 font-serif leading-relaxed">{t("Claude or ChatGPT wants to connect to your Keemoon account. Sign in with Google to continue.")}</p>
      <Button variant="google" className="mt-6 w-full" disabled={busy} onClick={signIn}>
        <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.310 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
        {t("Continue with Google")}
      </Button>
      <a href="/privacy" target="_blank" rel="noreferrer" className="mt-4 inline-block text-xs text-muted-foreground underline underline-offset-4">{t("Privacy policy")}</a>
    </Shell>
  );
}

type Details = NonNullable<ReturnType<typeof Route.useLoaderData>>;

function Approve({ details }: { details: Details }) {
  const { t } = useT();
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
