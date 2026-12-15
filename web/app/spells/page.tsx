import type { Metadata } from "next";
import { Byline } from "@/components/Byline";
import { Faq } from "@/components/Faq";
import { Header } from "@/components/Header";
import { SpellAtlas } from "@/components/SpellAtlas";
import { fmt } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { SPELL_IDS, resolveSpell, spellData, spellInfo } from "@/lib/spellAtlas";
import { JsonLd, SITE, author, breadcrumb, riotPatch } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const fr = (await getLang()) === "fr";
  return {
    title: fr ? "Sorts d'invocateur de LoL : ce qu'ils font et qui les joue" : "Summoner Spells: What They Do & Who Plays Them",
    description: fr ? "Les sorts d'invocateur de League of Legends expliqués : ce que fait chaque sort, son délai, à quelle fréquence il est pris et quels champions le jouent le plus." : "League of Legends summoner spells explained: what each spell does, its cooldown, how often it is taken and which champions play it most.",
    alternates: { canonical: "/spells" },
  };
}

export default async function SpellsPage() {
  const lang = await getLang();
  const f = fmt("en"), patch = riotPatch(spellData.patch);
  // English only, from the same counts as the spell pages (SPELL_IDS is most taken first). Win rates only over 1,000 picks.
  const all = SPELL_IDS.map((id) => spellInfo(id, "en"));
  const best = all.filter((s) => s.games >= 1000).sort((a, b) => b.wr - a.wr)[0];
  const faq = lang === "en" ? [
    { q: "What are the summoner spells in League of Legends?", a: `Summoner's Rift has ${all.length} summoner spells: ${all.map((s) => s.name).join(", ")}, from most to least taken in our high-elo games.` },
    all[0]?.games > 0 && { q: "What is the most taken summoner spell?", a: `${all[0].name}, taken in ${f.pct(all[0].share)} of our high-elo games on patch ${patch} (${f.pct(all[0].wr)} win rate).` },
    best && { q: "Which summoner spell has the highest win rate?", a: `${best.name} wins ${f.pct(best.wr)} of the ${f.n(best.games)} times it was taken in our high-elo games on patch ${patch}, all champions together. Only spells taken 1,000 times or more are compared.` },
  ].filter((x): x is { q: string; a: string } => !!x) : [];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] px-3 pb-16 pt-6 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], ["Summoner spells", "/spells"]]),
          { "@type": "WebPage", "@id": `${SITE}/spells`, url: `${SITE}/spells`, name: "League of Legends summoner spells", author, isPartOf: { "@id": `${SITE}/#website` } }]} />
        <SpellAtlas id={resolveSpell()!} lang={lang} />
        {lang === "en" && <div className="mt-12 space-y-6"><Byline source={`Patch ${patch}, our high-elo games`} /><Faq title="Summoner spells: questions" items={faq} /></div>}
      </main>
    </>
  );
}
