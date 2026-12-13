import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { RuneAtlas } from "@/components/RuneAtlas";
import { getLang } from "@/lib/lang";
import { resolveRune } from "@/lib/runeAtlas";
import { JsonLd, breadcrumb } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const fr = (await getLang()) === "fr";
  return {
    title: fr ? "Runes de LoL : toutes les runes expliquées" : "LoL Runes: Every Rune Explained, and Who Takes It",
    description: fr ? "Les 62 runes de League of Legends, arbre par arbre : ce que fait chaque rune, à quelle fréquence elle est prise et quels champions la prennent le plus." : "All 62 League of Legends runes, tree by tree: what each rune does, how often it is taken and which champions take it most.",
    alternates: { canonical: "/runes" },
  };
}

export default async function RunesPage() {
  const lang = await getLang();
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] px-3 pb-16 pt-6 sm:px-6">
        <JsonLd data={breadcrumb([["Home", "/"], ["Runes", "/runes"]])} />
        <RuneAtlas id={resolveRune()!} lang={lang} />
      </main>
    </>
  );
}
