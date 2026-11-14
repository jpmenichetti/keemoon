import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { fetchSettings, saveSettings } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { resolveLanguage, spanish, translate, type Language, type TranslationKey } from "./translations";

const KEY = "learning-agent-ui-language";
const Context = createContext({ language: "en" as Language, setLanguage: async (_language: Language) => {} });

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setState] = useState<Language>("en");
  const current = useRef<Language>("en");
  const userId = useRef<string | null>(null);
  const generation = useRef(0);
  const apply = (value: Language) => {
    current.current = value;
    setState(value);
    localStorage.setItem(KEY, value);
    document.documentElement.lang = value;
  };
  useEffect(() => {
    apply(resolveLanguage(localStorage.getItem(KEY), navigator.language));
    const sync = async () => {
      const version = ++generation.current;
      const { data } = await supabase.auth.getUser();
      if (version !== generation.current) return;
      userId.current = data.user?.id ?? null;
      if (!data.user) return;
      try {
        const settings = await fetchSettings();
        if (version !== generation.current) return;
        if (settings?.ui_language === "en" || settings?.ui_language === "es") apply(settings.ui_language);
        else await saveSettings({ ui_language: current.current });
      } catch {
        // Uninvited users cannot write settings; retain their local choice.
      }
    };
    void sync();
    const { data } = supabase.auth.onAuthStateChange(() => { setTimeout(() => void sync(), 0); });
    const onFocus = () => void sync();
    const onStorage = (event: StorageEvent) => { if (event.key === KEY) apply(resolveLanguage(event.newValue, navigator.language)); };
    window.addEventListener("focus", onFocus);
    window.addEventListener("storage", onStorage);
    return () => { generation.current++; data.subscription.unsubscribe(); window.removeEventListener("focus", onFocus); window.removeEventListener("storage", onStorage); };
  }, []);
  const setLanguage = async (value: Language) => {
    ++generation.current;
    apply(value);
    if (!userId.current) return;
    try {
      const { data: invited } = await supabase.rpc("is_invited");
      if (invited) await saveSettings({ ui_language: value });
    } catch { toast.error(translate(value, "Could not save language. Please try again.")); }
  };
  return <Context.Provider value={{ language, setLanguage }}>{children}</Context.Provider>;
}

export function useT() {
  const context = useContext(Context);
  const t = (key: TranslationKey) => translate(context.language, key);
  const label = (value: string | null | undefined) => value && value in spanish ? t(value as TranslationKey) : value ?? "";
  const date = (value: string | null | undefined) => {
    if (!value) return "";
    const parsed = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value);
    return Number.isNaN(parsed.getTime()) ? value : new Intl.DateTimeFormat(context.language === "es" ? "es-CL" : "en-US", { day: "numeric", month: "short", year: "numeric" }).format(parsed);
  };
  const number = (value: number) => new Intl.NumberFormat(context.language === "es" ? "es-CL" : "en-US").format(value);
  const dayLabel = (value: string | null) => (value ?? "").replace(/Week (\d+)/g, (_, n) => `${t("Week")} ${number(Number(n))}`).replace(/Day (\d+)/g, (_, n) => `${t("Day")} ${number(Number(n))}`).replace("Saturday review", t("Saturday review"));
  const errorMessage = (error: unknown) => {
    const message = error && typeof error === "object" && "message" in error ? String(error.message) : "";
    return message in spanish ? label(message) : t("Something went wrong. Please try again.");
  };
  return { ...context, t, label, date, number, dayLabel, errorMessage };
}

export function LanguageSwitcher() {
  const { language, setLanguage } = useT();
  return <div role="group" aria-label={language === "es" ? "Idioma" : "Language"} className="flex shrink-0 gap-0.5 rounded-md border border-border bg-background p-0.5">
    {(["en", "es"] as const).map((value) => <Button key={value} size="sm" variant={language === value ? "secondary" : "ghost"} aria-label={value === "en" ? "English" : "Español"} aria-pressed={language === value} onClick={() => void setLanguage(value)} className="h-7 px-2 text-xs">{value.toUpperCase()}</Button>)}
  </div>;
}