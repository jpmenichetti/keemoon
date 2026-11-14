import { useT, LanguageSwitcher } from "@/lib/i18n";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MoonMark } from "@/components/app/moon";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Keemoon — one topic a month, a little every day" },
      { name: "description", content: "Keemoon: one topic each moon, a little every day. Read the short daily bits Claude writes for your learning plan." },
      { property: "og:title", content: "Keemoon" },
      { property: "og:description", content: "One topic each moon, in small daily bits." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const { t } = useT();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { if (data.session) navigate({ to: "/home" }); });
    const { data } = supabase.auth.onAuthStateChange((e, s) => { if (e === "SIGNED_IN" && s) navigate({ to: "/home" }); });
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  const signIn = async () => {
    setBusy(true);
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (r.error) { toast.error(t("Sign-in failed. Please try again.")); setBusy(false); }
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="absolute right-4 top-4"><LanguageSwitcher /></div>
      <div className="w-full max-w-sm text-center">
        <MoonMark className="mx-auto size-12 text-primary" />
        <h1 className="mt-6 text-4xl font-semibold leading-tight">Keemoon</h1>
        <p className="mt-3 font-serif text-base leading-relaxed text-muted-foreground">{t("From")} <em>kimün</em>{t(", 'knowledge' in Mapudungun. One topic each moon, a little every day.")}</p>
        <Button variant="google" className="mt-10 w-full" disabled={busy} onClick={signIn}>
          <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
          {t("Continue with Google")}
        </Button>
        <p className="mt-4 text-xs text-muted-foreground">{t("Invite-only. Your lessons are private to you.")}</p>
      </div>
    </main>
  );
}
