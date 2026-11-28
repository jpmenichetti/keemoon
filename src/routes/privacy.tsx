import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { MoonMark } from "@/components/app/moon";
import { LanguageSwitcher, useT } from "@/lib/i18n";
import { privacyContent } from "@/lib/privacy-content";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy policy · Keemoon" },
      { name: "description", content: "How Keemoon handles account, learning, connector, sharing, and visitor analytics data." },
      { property: "og:title", content: "Privacy policy · Keemoon" },
      { property: "og:description", content: "How Keemoon handles account, learning, connector, sharing, and visitor analytics data." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  const { language } = useT();
  const content = privacyContent[language];

  return (
    <main className="min-h-screen px-5 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-2xl">
        <header className="flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 font-serif text-lg font-semibold" aria-label="Keemoon">
            <MoonMark className="size-6 text-primary" />
            Keemoon
          </Link>
          <LanguageSwitcher />
        </header>

        <article className="pb-12 pt-12 sm:pt-16">
          <p className="text-sm text-muted-foreground">{content.effective}</p>
          <h1 className="mt-2 text-4xl font-semibold">{content.title}</h1>
          <p className="mt-5 font-serif text-lg leading-relaxed text-muted-foreground">{content.intro}</p>

          <div className="mt-10 space-y-9">
            {content.sections.map((section) => (
              <section key={section.id} aria-labelledby={`privacy-${section.id}`}>
                <h2 id={`privacy-${section.id}`} className="text-2xl font-semibold">{section.title}</h2>
                <div className="mt-3 space-y-3 font-serif text-[1.05rem] leading-relaxed text-foreground">
                  {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                  {section.id === "analytics" && (
                    <p>
                      {content.analyticsProviderPrefix}
                      <a href="https://lovable.dev/privacy" target="_blank" rel="noreferrer" className="text-primary underline underline-offset-4">
                        {content.analyticsProviderLink}
                      </a>
                      {content.analyticsProviderSuffix}
                    </p>
                  )}
                  {section.id === "contact" && (
                    <p><a href={`mailto:${content.contactEmail}`} className="break-all text-primary underline underline-offset-4">{content.contactEmail}</a>.</p>
                  )}
                  {section.bullets && (
                    <ul className="list-disc space-y-2 pl-5">
                      {section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
                    </ul>
                  )}
                </div>
              </section>
            ))}
          </div>

          <Link to="/" className="mt-12 inline-flex items-center gap-2 text-sm font-medium text-primary underline underline-offset-4">
            <ArrowLeft className="size-4" />
            {content.back}
          </Link>
        </article>
      </div>
    </main>
  );
}
