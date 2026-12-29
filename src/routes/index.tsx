import { useT, LanguageSwitcher } from "@/lib/i18n";
import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MoonMark, MoonPhase } from "@/components/app/moon";
import { ArrowRight, BookOpen } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { createOAuthReturnHandler, oauthReturnPath, oauthSignInRedirectUri } from "@/lib/oauth-return-path";

const NEXT_KEY = "keemoon:next";
const BLOG_DESCRIPTION = "Articles written by Keemoon learners after a month with one topic.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Keemoon — one topic a month, a little every day" },
      { name: "description", content: "Keemoon: one topic each moon, a little every day. Read the short daily bits Claude or ChatGPT writes for your learning plan." },
      { property: "og:title", content: "Keemoon" },
      { property: "og:description", content: "One topic each moon, in small daily bits." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { next?: string; authorization_id?: string; auth_return?: boolean } => ({
    ...(typeof s["next"] === "string" ? { next: s["next"] } : {}),
    ...(typeof s["authorization_id"] === "string" ? { authorization_id: s["authorization_id"] } : {}),
    ...(s["auth_return"] === 1 || s["auth_return"] === "1" || s["auth_return"] === true ? { auth_return: true } : {}),
  }),
  beforeLoad: ({ search }) => {
    // The authorization server sends reconnects to the Site URL with this id.
    // Hand them to consent instead of dropping the request on the homepage.
    if (search.authorization_id) {
      throw redirect({
        to: "/.lovable/oauth/consent",
        search: { authorization_id: search.authorization_id },
        replace: true,
      });
    }
  },
  component: Index,
});

function Index() {
  const { t } = useT();
  const navigate = useNavigate();
  const { next, auth_return } = Route.useSearch();
  const [busy, setBusy] = useState(auth_return === true);
  useEffect(() => {
    let disposed = false;
    let returning = false;
    // Remember where to return (e.g. the Claude connection page) across the Google round trip.
    const wanted = oauthReturnPath(next);
    if (wanted !== "/") sessionStorage.setItem(NEXT_KEY, wanted);
    const go = createOAuthReturnHandler(
      () => sessionStorage.getItem(NEXT_KEY),
      () => sessionStorage.removeItem(NEXT_KEY),
      (dest) => {
        returning = true;
        setBusy(true);
        if (dest !== "/") navigate({ href: dest, replace: true });
        else navigate({ to: "/home", replace: true });
      },
    );
    const finishWithoutSession = () => {
      if (!disposed && !returning) setBusy(false);
    };
    supabase.auth.getSession().then(({ data }) => {
      if (disposed) return;
      if (data.session) go();
      else finishWithoutSession();
    }).catch(finishWithoutSession);
    const { data } = supabase.auth.onAuthStateChange((e, s) => { if (!disposed && e === "SIGNED_IN" && s) go(); });
    return () => { disposed = true; data.subscription.unsubscribe(); };
  }, [navigate, next]);

  const signIn = async () => {
    setBusy(true);
    const returnPath = oauthReturnPath(next ?? sessionStorage.getItem(NEXT_KEY));
    const redirectUri = oauthSignInRedirectUri(window.location.origin, returnPath);
    try {
      const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: redirectUri });
      if (r.error) throw r.error;
    } catch {
      toast.error(t("Sign-in failed. Please try again."));
      setBusy(false);
    }
  };

  const steps = [
    ["Plan with Claude or ChatGPT", "Tell your assistant what you want to learn. Together you shape a 4-week plan, one topic per moon.", 0],
    ["A bit every morning", "Monday to Friday, a short lesson arrives in your chat at the time you choose. Saturday brings a review.", 0.25],
    ["Ask, practice, remember", "Ask questions in the same chat. Your assistant saves your notes, answers and progress here.", 0.5],
    ["Watch your moon fill", "Follow your plan, lessons and sources in Keemoon as your moon grows from new to full.", 1],
  ] as const;

  if (busy) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div role="status" className="text-center">
          <MoonMark className="mx-auto size-10 text-primary" />
          <p className="mt-4 text-sm text-muted-foreground">{t("Loading…")}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-x-hidden px-6 pb-10 pt-14 lg:flex lg:items-center lg:justify-center lg:py-12">
      <div className="absolute right-4 top-4"><LanguageSwitcher /></div>
      <div className="mx-auto grid w-full max-w-[560px] gap-8 lg:max-w-5xl lg:grid-cols-2 lg:items-center lg:gap-20">
        <div className="mx-auto w-full max-w-sm text-center">
          <MoonMark className="mx-auto size-10 text-primary lg:size-12" />
          <h1 className="mt-3 text-3xl font-semibold leading-tight lg:mt-6 lg:text-4xl">Keemoon</h1>
          <p className="mt-2 font-serif text-sm leading-relaxed text-muted-foreground lg:mt-3 lg:text-base">{t("From")} <em>kimün</em>{t(", 'knowledge' in Mapudungun. One topic each moon, a little every day.")}</p>
          <Button variant="google" className="mt-5 w-full lg:mt-10" disabled={busy} onClick={signIn}>
            <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.540-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.090 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.450 1.16-4.070 1.16-3.13 0-5.78-2.110-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
            {t("Continue with Google")}
          </Button>
          <p className="mt-3 text-xs text-muted-foreground">{t("Your lessons are private to you.")}</p>
          <Link
            to="/blog"
            className="mt-6 flex items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-soft transition-transform hover:-translate-y-0.5"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <BookOpen className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{t("Read the blog")}</span>
              <span className="mt-0.5 block font-serif text-xs leading-relaxed text-muted-foreground">{t(BLOG_DESCRIPTION)}</span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
          </Link>
          <p className="mt-4 text-center text-xs text-muted-foreground">
            <Link to="/privacy" className="underline underline-offset-4">{t("Privacy policy")}</Link>
          </p>
        </div>
        <section aria-labelledby="how-it-works" className="min-w-0 border-t border-border pt-6 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
          <h2 id="how-it-works" className="text-xl font-semibold">{t("How it works")}</h2>
          <ol className="mt-4 space-y-4 lg:mt-6 lg:space-y-6">
            {steps.map(([title, body, f], i) => (
              <li key={title} className="flex gap-3">
                <MoonPhase fraction={f} label={t(title)} className="mt-0.5 size-6" />
                <div className="min-w-0">
                  <h3 className="text-sm font-medium">{i + 1}. {t(title)}</h3>
                  <p className="mt-1 font-serif text-sm leading-relaxed text-muted-foreground">{t(body)}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-xs leading-relaxed text-muted-foreground">{t("You'll need a Claude or ChatGPT account. Once in, the Setup page connects it in a few minutes.")}</p>
        </section>
      </div>
    </main>
  );
}
