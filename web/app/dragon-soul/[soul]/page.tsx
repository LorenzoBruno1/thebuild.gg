import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { SOUL_KEYS, type Soul } from "@/components/DragonSouls";
import { SOUL_PAGE_T, SoulAtlas, soulStats } from "@/components/SoulAtlas";
import { championById } from "@/lib/dd";
import { fmt } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { JsonLd, SITE, breadcrumb } from "@/lib/seo";

type Props = { params: Promise<{ soul: string }> };
const pick = async (props: Props) => { const k = (await props.params).soul; return (SOUL_KEYS as string[]).includes(k) ? (k as Soul) : null; };

export function generateStaticParams() {
  return SOUL_KEYS.map((soul) => ({ soul }));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const k = await pick(props), lang = await getLang();
  if (!k) return {};
  const t = SOUL_PAGE_T[lang], s = soulStats(k), { pct } = fmt(lang);
  const top = s.users.slice(0, 3).flatMap((u) => championById(u.id)?.name ?? []).join(", ");
  return {
    title: lang === "fr" ? `${t.name[k]} : ce qu'elle fait et à qui elle va le mieux` : `${t.name[k]}: What It Does and Who It Suits Best`,
    description: lang === "fr"
      ? `${t.does[k]} ${pct(s.winRate)} de victoires quand ton équipe la prend${top ? `. Meilleure âme pour ${top}` : ""}.`
      : `${t.does[k]} ${pct(s.winRate)} win rate when your team takes it${top ? `. Best soul for ${top}` : ""}.`,
    alternates: { canonical: `/dragon-soul/${k}` },
  };
}

export default async function SoulPage(props: Props) {
  const k = await pick(props);
  if (!k) notFound();
  const lang = await getLang();
  const name = SOUL_PAGE_T.en.name[k];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] px-3 pb-16 pt-6 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], [name, `/dragon-soul/${k}`]]),
          { "@type": "WebPage", "@id": `${SITE}/dragon-soul/${k}`, url: `${SITE}/dragon-soul/${k}`, name, isPartOf: { "@id": `${SITE}/#website` } }]} />
        <SoulAtlas soul={k} lang={lang} />
      </main>
    </>
  );
}
