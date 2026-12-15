import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Byline } from "@/components/Byline";
import { Faq } from "@/components/Faq";
import { Header } from "@/components/Header";
import { SpellAtlas } from "@/components/SpellAtlas";
import { championById } from "@/lib/dd";
import { COMMON, fmt } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { resolveSpell, spellData, spellInfo } from "@/lib/spellAtlas";
import { JsonLd, SITE, author, breadcrumb, riotPatch } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };
const pick = async (props: Props) => resolveSpell((await props.params).slug);

const f = fmt("en");
/** A meta description of at most `max` characters: each part, in order, joins when one of its versions still fits. */
const fill = (parts: (string | string[] | false | null | undefined)[], max = 155) => parts.reduce<string>((out, p) =>
  [p].flat().filter((x): x is string => !!x).map((x) => (out ? `${out} ${x}` : x)).find((x) => x.length <= max) ?? out, "");
/** The first sentence of a text, cut at a word past `n` characters. */
const lead = (s: string, n = 80) => {
  const x = s.split(/\.\s+|\.(?=[A-Z])/)[0].trim().replace(/\.$/, "");
  return x.length <= n ? `${x}.` : `${x.slice(0, x.lastIndexOf(" ", n - 1)).replace(/[,;:]$/, "")}…`;
};
const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : xs[0] ?? "");
/** The champions who take the spell most, in English: "Elise Jungle (100% of their games)". */
const takers = (id: number, detail: boolean) => spellInfo(id, "en").by.slice(0, 3).flatMap((b) => {
  const c = championById(b.champ)?.name;
  return c ? [detail ? `${c} ${COMMON.en.roles[b.role] ?? b.role} (${f.pct(b.share, 0)} of their games)` : c] : [];
});

export async function generateMetadata(props: Props): Promise<Metadata> {
  const id = await pick(props), lang = await getLang();
  if (!id) return {};
  const s = spellInfo(id, lang), top = [...new Set(takers(id, false))];
  const by = [3, 2, 1, 0].map((k) => (k && top.length >= k ? `, most by ${list(top.slice(0, k))}` : ""));
  const mate = s.mates.find((m) => m.share >= 0.005);
  return {
    title: lang === "fr" ? `${s.name} : ce que fait le sort et qui le joue` : `${s.name}: What the Spell Does and Who Plays It`,
    description: lang === "fr" ? s.desc.slice(0, 160)
      : fill([`${s.name}: ${lead(s.desc)}`, s.games > 0 && by.map((b) => `Taken in ${f.pct(s.share)} of high-elo games (${f.pct(s.wr)} win rate)${b}.`),
        `${s.cd} s cooldown.`, mate && `Most often paired with ${spellInfo(mate.id, "en").name}.`]),
    alternates: { canonical: `/spell/${s.slug}` },
  };
}

export default async function SpellPage(props: Props) {
  const id = await pick(props);
  if (!id) notFound();
  const lang = await getLang();
  const s = spellInfo(id, lang), patch = riotPatch(spellData.patch), who = takers(id, true);
  // Paired spells as the page lists them: half a percent of its games at least.
  const mates = s.mates.filter((m) => m.share >= 0.005).slice(0, 2).map((m) => `${spellInfo(m.id, "en").name} (${f.pct(m.share, 0)} of its games)`);
  // English only: what the spell does, who takes it, what it goes with and how it does, from the numbers the page shows.
  const faq = lang === "en" ? [
    { q: `What does ${s.name} do?`, a: `${s.desc} Its cooldown is ${s.cd} seconds.` },
    who.length > 0 && { q: `Who takes ${s.name}?`, a: `In our high-elo games on patch ${patch}, the champions who take ${s.name} most are ${list(who)}.` },
    mates.length > 0 && { q: `What summoner spell goes with ${s.name}?`, a: `${s.name} is most often paired with ${list(mates)}, in our high-elo games on patch ${patch}.` },
    s.games > 0 && { q: `Is ${s.name} good?`, a: `${s.name} wins ${f.pct(s.wr)} of the ${f.n(s.games)} times it was taken in our high-elo games on patch ${patch}, all champions together. It is taken in ${f.pct(s.share)} of games.` },
  ].filter((x): x is { q: string; a: string } => !!x) : [];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] px-3 pb-16 pt-6 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], ["Summoner spells", "/spells"], [s.name, `/spell/${s.slug}`]]),
          { "@type": "WebPage", "@id": `${SITE}/spell/${s.slug}`, url: `${SITE}/spell/${s.slug}`, name: s.name, author, isPartOf: { "@id": `${SITE}/#website` } }]} />
        <SpellAtlas id={id} lang={lang} />
        {lang === "en" && <div className="mt-12 space-y-6"><Byline source={`Patch ${patch}, our high-elo games`} /><Faq title={`${s.name}: questions`} items={faq} /></div>}
      </main>
    </>
  );
}
