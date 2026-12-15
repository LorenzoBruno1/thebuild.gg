import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Byline } from "@/components/Byline";
import { Faq } from "@/components/Faq";
import { Header } from "@/components/Header";
import { RuneAtlas } from "@/components/RuneAtlas";
import { championById } from "@/lib/dd";
import { COMMON, fmt } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { resolveRune, runeData, runeInfo, useOf } from "@/lib/runeAtlas";
import { JsonLd, SITE, author, breadcrumb, riotPatch } from "@/lib/seo";

type Props = { params: Promise<{ id: string }> };
/** A rune id shows that rune; a tree id (8000, 8100…) shows the tree's most taken keystone. */
const pick = async (props: Props) => resolveRune(Number((await props.params).id));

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
/** The champions who take the rune most, in English: "Riven Top (98% of their games)". */
const takers = (id: number, detail: boolean) => useOf(id).by.slice(0, 3).flatMap((b) => {
  const c = championById(b.champ)?.name;
  return c ? [detail ? `${c} ${COMMON.en.roles[b.role] ?? b.role} (${f.pct(b.share, 0)} of their games)` : c] : [];
});

export async function generateMetadata(props: Props): Promise<Metadata> {
  const id = await pick(props), lang = await getLang();
  if (!id) return {};
  const r = runeInfo(id, lang), u = useOf(id), top = [...new Set(takers(id, false))];
  const by = [3, 2, 1, 0].map((k) => (k && top.length >= k ? `, most by ${list(top.slice(0, k))}` : ""));
  return {
    // The layout adds " · thebuild.gg" (14 characters): the title stays within 60.
    title: lang === "fr" ? `${r.name} : ce que fait la rune et qui la prend` : [`${r.name}: What It Does & Who Takes It`, `${r.name}: Stats & Who Takes It`, `${r.name} Rune`].find((x) => x.length <= 46) ?? r.name,
    description: lang === "fr" ? (r.short || r.long).slice(0, 160)
      : fill([`${r.name}: ${lead(r.short || r.long)}`, u.games > 0 && by.map((b) => `Taken in ${f.pct(u.share)} of high-elo games (${f.pct(u.wr)} win rate)${b}.`),
        `${r.row === 0 ? "A keystone" : `A row ${r.row} rune`} of the ${r.treeName} tree.`, u.users > 0 && `A habit on ${u.users} champions and roles.`]),
    alternates: { canonical: `/rune/${id}` },
  };
}

export default async function RunePage(props: Props) {
  const id = await pick(props);
  if (!id) notFound();
  const lang = await getLang();
  const r = runeInfo(id, lang), u = useOf(id), patch = riotPatch(runeData.patch), who = takers(id, true);
  // English only: what the rune does, who takes it and how it does, from the numbers the page shows.
  const faq = lang === "en" ? [
    { q: `What does ${r.name} do?`, a: `${r.name} is ${r.row === 0 ? "a keystone" : `a row ${r.row} rune`} of the ${r.treeName} tree. ${r.short}`.trim() },
    who.length > 0 && { q: `Who takes ${r.name}?`, a: `In our high-elo games on patch ${patch}, the champions who take ${r.name} most are ${list(who)}.` },
    u.games > 0 && { q: `Is ${r.name} good?`, a: `${r.name} wins ${f.pct(u.wr)} of the ${f.n(u.games)} times it was taken in our high-elo games on patch ${patch}, all champions together. It is taken in ${f.pct(u.share)} of games.` },
  ].filter((x): x is { q: string; a: string } => !!x) : [];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] px-3 pb-16 pt-6 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], ["Runes", "/runes"], [r.name, `/rune/${id}`]]),
          { "@type": "WebPage", "@id": `${SITE}/rune/${id}`, url: `${SITE}/rune/${id}`, name: r.name, author, isPartOf: { "@id": `${SITE}/#website` } }]} />
        <RuneAtlas id={id} lang={lang} />
        {lang === "en" && <div className="mt-12 space-y-6"><Byline source={`Patch ${patch}, our high-elo games`} /><Faq title={`${r.name}: questions`} items={faq} /></div>}
      </main>
    </>
  );
}
