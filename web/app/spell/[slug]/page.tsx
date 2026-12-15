import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { SpellAtlas } from "@/components/SpellAtlas";
import { getLang } from "@/lib/lang";
import { resolveSpell, spellInfo } from "@/lib/spellAtlas";
import { JsonLd, breadcrumb } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };
const pick = async (props: Props) => resolveSpell((await props.params).slug);

export async function generateMetadata(props: Props): Promise<Metadata> {
  const id = await pick(props), lang = await getLang();
  if (!id) return {};
  const s = spellInfo(id, lang);
  return {
    title: lang === "fr" ? `${s.name} : ce que fait le sort et qui le joue` : `${s.name}: What the Spell Does and Who Plays It`,
    description: s.desc.slice(0, 160),
    alternates: { canonical: `/spell/${s.slug}` },
  };
}

export default async function SpellPage(props: Props) {
  const id = await pick(props);
  if (!id) notFound();
  const lang = await getLang();
  const s = spellInfo(id, lang);
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] px-3 pb-16 pt-6 sm:px-6">
        <JsonLd data={breadcrumb([["Home", "/"], ["Summoner spells", "/spells"], [s.name, `/spell/${s.slug}`]])} />
        <SpellAtlas id={id} lang={lang} />
      </main>
    </>
  );
}
