import type { ReactNode } from "react";
import { Header } from "./Header";
import { CONTACT, LEGAL_UPDATED } from "@/lib/brand";
import { dict, localeOf } from "@/lib/i18n";
import { getLang } from "@/lib/lang";

const T = dict(
  { updated: "Last updated:", contact: "Contact", questions: "Questions or requests:" },
  { fr: { updated: "Dernière mise à jour :", contact: "Contact", questions: "Questions ou demandes :" } },
);

/** Shared frame of the privacy policy and the terms: plain text, readable line length. */
export async function Legal({ title, children, updated: when = LEGAL_UPDATED }: { title: string; children: ReactNode; /** "20 December 2026": a page changed on its own. */ updated?: string }) {
  const lang = await getLang();
  const t = T[lang];
  const date = new Date(`${when} UTC`);
  const updated = Number.isNaN(date.getTime()) ? when : date.toLocaleDateString(localeOf(lang), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-4 pb-16 pt-10 sm:px-6">
        <h1 className="font-display text-4xl font-bold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-mute">{t.updated} {updated}</p>
        <div className="mt-8 space-y-4 text-[15px] leading-relaxed text-ink/85 [&_a]:text-label [&_a]:underline [&_h2]:mt-9 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
          {children}
          <h2>{t.contact}</h2>
          <p>{t.questions} <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p>
        </div>
      </main>
    </>
  );
}
