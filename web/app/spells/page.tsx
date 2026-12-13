import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { SpellAtlas } from "@/components/SpellAtlas";
import { getLang } from "@/lib/lang";
import { resolveSpell } from "@/lib/spellAtlas";
import { JsonLd, breadcrumb } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const fr = (await getLang()) === "fr";
  return {
    title: fr ? "Sorts d'invocateur de LoL : ce qu'ils font et qui les joue" : "LoL Summoner Spells: What They Do and Who Plays Them",
    description: fr ? "Les sorts d'invocateur de League of Legends expliqués : ce que fait chaque sort, son délai, à quelle fréquence il est pris et quels champions le jouent le plus." : "League of Legends summoner spells explained: what each spell does, its cooldown, how often it is taken and which champions play it most.",
    alternates: { canonical: "/spells" },
  };
}

export default async function SpellsPage() {
  const lang = await getLang();
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] px-3 pb-16 pt-6 sm:px-6">
        <JsonLd data={breadcrumb([["Home", "/"], ["Summoner spells", "/spells"]])} />
        <SpellAtlas id={resolveSpell()!} lang={lang} />
      </main>
    </>
  );
}
