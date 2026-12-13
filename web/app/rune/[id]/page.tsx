import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { RuneAtlas } from "@/components/RuneAtlas";
import { getLang } from "@/lib/lang";
import { resolveRune, runeInfo } from "@/lib/runeAtlas";
import { JsonLd, breadcrumb } from "@/lib/seo";

type Props = { params: Promise<{ id: string }> };
/** A rune id shows that rune; a tree id (8000, 8100…) shows the tree's most taken keystone. */
const pick = async (props: Props) => resolveRune(Number((await props.params).id));

export async function generateMetadata(props: Props): Promise<Metadata> {
  const id = await pick(props), lang = await getLang();
  if (!id) return {};
  const r = runeInfo(id, lang);
  return {
    title: lang === "fr" ? `${r.name} : ce que fait la rune et qui la prend` : `${r.name}: What the Rune Does and Who Takes It`,
    description: (r.short || r.long).slice(0, 160),
    alternates: { canonical: `/rune/${id}` },
  };
}

export default async function RunePage(props: Props) {
  const id = await pick(props);
  if (!id) notFound();
  const lang = await getLang();
  const r = runeInfo(id, lang);
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] px-3 pb-16 pt-6 sm:px-6">
        <JsonLd data={breadcrumb([["Home", "/"], ["Runes", "/runes"], [r.name, `/rune/${id}`]])} />
        <RuneAtlas id={id} lang={lang} />
      </main>
    </>
  );
}
