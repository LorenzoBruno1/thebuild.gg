import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import { ItemIcon } from "@/components/BuildView";
import { ChampionNav, dayLabel } from "@/components/ChampionNav";
import { loadAram } from "@/lib/aram";
import { championById, rune, shard, spell } from "@/lib/dd";
import { fmt } from "@/lib/i18n";
import { itemText } from "@/lib/items";
import { JsonLd, SITE, breadcrumb, riotPatch } from "@/lib/seo";

type Props = { params: Promise<{ champion: string }> };
const { n, pct } = fmt("en");
const item = (id: number) => itemText(id, "en")?.name ?? String(id);

async function load(props: Props) {
  const c = championById((await props.params).champion);
  const a = c && (await loadAram(c.id));
  return c && a ? { c, a } : null;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const x = await load(props);
  if (!x) return {};
  const { c, a } = x, core = a.items.slice(0, 3).map((i) => item(i.item)).join(" → ");
  return {
    title: { absolute: `${c.name} ARAM Build ${riotPatch(a.patch)}: Items, Runes & Spells` },
    description: `Best ${c.name} ARAM build on patch ${riotPatch(a.patch)}: ${core}, ${rune(a.runes[0]?.keystone ?? 0)?.name ?? ""}. ${pct(a.winRate)} win rate over ${n(a.games)} ARAM games.`,
    alternates: { canonical: `/aram/${c.id}` },
  };
}

export default async function AramChampionPage(props: Props) {
  const x = await load(props);
  if (!x) notFound();
  const { c, a } = x;
  const patch = riotPatch(a.patch), r = a.runes[0];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-8 px-3 pb-16 pt-6 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], ["ARAM tier list", "/tier-list/aram"], [c.name, `/aram/${c.id}`]]),
          { "@type": "WebPage", "@id": `${SITE}/aram/${c.id}`, url: `${SITE}/aram/${c.id}`, name: `${c.name} ARAM build`, dateModified: a.updated, isPartOf: { "@id": `${SITE}/#website` } }]} />
        <ChampionNav id={c.id} name={c.name} tab="aram" title={`${c.name} ARAM build`}
          facts={`Patch ${patch} · ${n(a.games)} ARAM games · ${pct(a.winRate)} win rate · Updated ${dayLabel(a.updated)}`} />
        <p className="max-w-3xl text-[15px] leading-relaxed text-ink/90">
          On patch {patch}, {c.name} wins {pct(a.winRate)} of {n(a.games)} ARAM games. The most built items are {a.items.slice(0, 3).map((i) => item(i.item)).join(", ")}
          {r && <>; the most played runes start with {rune(r.keystone)?.name}</>}{a.spells[0] && <>, with {a.spells[0].spells.map((s) => spell(s)?.name).join(" and ")}</>}.
        </p>

        <section className="space-y-3">
          <h2 className="font-cond text-xl font-bold uppercase tracking-[0.04em]">Most built items</h2>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {[...a.boots.slice(0, 1), ...a.items.slice(0, 8)].map((i) => (
              <li key={i.item} className="flex items-center gap-3 bg-night px-3 py-2.5 ring-1 ring-line">
                <ItemIcon id={i.item} size={36} />
                <span className="min-w-0 flex-1 truncate font-semibold">{item(i.item)}</span>
                <span className="text-right text-xs text-mute"><span className="block text-sm font-semibold text-ink">{pct(i.winRate)}</span>{n(i.games)} games</span>
              </li>
            ))}
          </ul>
        </section>

        {r && (
          <section className="space-y-3">
            <h2 className="font-cond text-xl font-bold uppercase tracking-[0.04em]">Runes</h2>
            <div className="flex flex-wrap items-center gap-3 bg-night p-4 ring-1 ring-line">
              {[r.keystone, ...r.perks, ...r.perks2].map((id) => (
                <span key={id} className="flex items-center gap-1.5 text-sm"><Icon link kind="rune" id={id} alt={rune(id)?.name ?? ""} size={id === r.keystone ? 40 : 28} className="!rounded-full !bg-transparent" />{rune(id)?.name}</span>
              ))}
              <span className="text-xs text-mute">{r.shards.map((s) => shard(s)).join(" · ")} · {pct(r.winRate)} · {n(r.games)} games</span>
            </div>
          </section>
        )}
      </main>
    </>
  );
}
