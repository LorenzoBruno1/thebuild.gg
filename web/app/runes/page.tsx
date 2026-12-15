import type { Metadata } from "next";
import { Byline } from "@/components/Byline";
import { Faq } from "@/components/Faq";
import { Header } from "@/components/Header";
import { RuneAtlas } from "@/components/RuneAtlas";
import { rune } from "@/lib/dd";
import { fmt } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { TREES, allRuneIds, resolveRune, rowsOf, runeData, useOf } from "@/lib/runeAtlas";
import { JsonLd, SITE, author, breadcrumb, riotPatch } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const fr = (await getLang()) === "fr";
  return {
    title: fr ? "Runes de LoL : toutes les runes expliquées" : "LoL Runes: Every Rune and Who Takes It",
    description: fr ? "Les 62 runes de League of Legends, arbre par arbre : ce que fait chaque rune, à quelle fréquence elle est prise et quels champions la prennent le plus." : "All 62 League of Legends runes, tree by tree: what each rune does, how often it is taken and which champions take it most.",
    alternates: { canonical: "/runes" },
  };
}

export default async function RunesPage() {
  const lang = await getLang();
  const f = fmt("en"), patch = riotPatch(runeData.patch);
  // English only: the keystone questions, from the same counts as the rune pages. Win rates only over 1,000 picks.
  const keys = TREES.flatMap((t) => rowsOf(t.id)[0]).map((id) => ({ id, name: rune(id)?.name ?? "", ...useOf(id) })).filter((k) => k.name && k.games > 0);
  const most = [...keys].sort((a, b) => b.games - a.games)[0], best = keys.filter((k) => k.games >= 1000).sort((a, b) => b.wr - a.wr)[0];
  const faq = lang === "en" ? [
    { q: "How many runes are there in League of Legends?", a: `There are ${allRuneIds.length} runes in ${TREES.length} trees (${TREES.map((t) => rune(t.id)?.name).join(", ")}), ${keys.length} of them keystones.` },
    most && { q: "What is the most taken keystone?", a: `${most.name}, taken in ${f.pct(most.share)} of our high-elo games on patch ${patch} (${f.n(most.games)} times, ${f.pct(most.wr)} win rate).` },
    best && { q: "Which keystone has the highest win rate?", a: `${best.name} wins ${f.pct(best.wr)} of the ${f.n(best.games)} times it was taken in our high-elo games on patch ${patch}, all champions together. Only keystones taken 1,000 times or more are compared.` },
  ].filter((x): x is { q: string; a: string } => !!x) : [];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] px-3 pb-16 pt-6 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], ["Runes", "/runes"]]),
          { "@type": "WebPage", "@id": `${SITE}/runes`, url: `${SITE}/runes`, name: "League of Legends runes", author, isPartOf: { "@id": `${SITE}/#website` } }]} />
        <RuneAtlas id={resolveRune()!} lang={lang} />
        {lang === "en" && <div className="mt-12 space-y-6"><Byline source={`Patch ${patch}, our high-elo games`} /><Faq title="Runes: questions" items={faq} /></div>}
      </main>
    </>
  );
}
