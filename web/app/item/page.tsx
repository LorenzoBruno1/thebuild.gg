import type { Metadata } from "next";
import { starterGames } from "./[id]/insights";
import { ItemBrowser, type BrowserItem, type CatGroup } from "@/components/ItemBrowser";
import { Header } from "@/components/Header";
import { item as ddItem } from "@/lib/dd";
import { dict, fmt } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { Byline } from "@/components/Byline";
import { Faq } from "@/components/Faq";
import { JsonLd, SITE, author, breadcrumb } from "@/lib/seo";
import { allItemIds, isFinished, itemGuide, itemInfo, itemText } from "@/lib/items";

const T = dict(
  {
    title: "Items", sub: "Every item, wards and potions included: what it does, who to buy it against and who builds it. Most bought first.",
    guide: "Guide", games: (n: string) => `${n} games`, filter: "Sort by effect", all: "All", search: "Search an item",
    none: "No item matches.", one: "item", many: "items",
    groups: { dmg: "Damage", surv: "Survival", util: "Utility", shop: "Other" },
    cats: {
      ad: "Attack damage", ap: "Ability power", crit: "Critical strike", as: "Attack speed", pen: "Penetration",
      hp: "Health", armor: "Armor", mr: "Magic resist", heal: "Healing and lifesteal", shield: "Shields",
      haste: "Ability haste", mana: "Mana", ms: "Movement", antiheal: "Anti-heal", support: "Support", boots: "Boots", wards: "Wards and trinkets", potions: "Potions and elixirs", jungle: "Jungle pets",
    },
  },
  {
    fr: {
      title: "Objets", sub: "Tous les objets, balises et potions comprises : ce qu'ils font, contre qui les acheter et qui les construit. Les plus achetés d'abord.",
      guide: "Guide", games: (n: string) => `${n} parties`, filter: "Trier par effet", all: "Tous", search: "Rechercher un objet",
      none: "Aucun objet ne correspond.", one: "objet", many: "objets",
      groups: { dmg: "Dégâts", surv: "Survie", util: "Utilité", shop: "Autre" },
      cats: {
        ad: "Dégâts physiques", ap: "Puissance", crit: "Coups critiques", as: "Vitesse d'attaque", pen: "Pénétration",
        hp: "PV", armor: "Armure", mr: "Résistance magique", heal: "Soins et vol de vie", shield: "Boucliers",
        haste: "Hâte", mana: "Mana", ms: "Déplacement", antiheal: "Anti-soins", support: "Support", boots: "Bottes", wards: "Balises", potions: "Potions et élixirs", jungle: "Familiers de jungle",
      },
    },
  },
);
type Cat = keyof (typeof T)["en"]["cats"];
const GROUPS: { key: keyof (typeof T)["en"]["groups"]; cats: Cat[] }[] = [
  { key: "dmg", cats: ["ad", "ap", "crit", "as", "pen"] },
  { key: "surv", cats: ["hp", "armor", "mr", "heal", "shield"] },
  { key: "util", cats: ["haste", "mana", "ms", "antiheal", "support"] },
  { key: "shop", cats: ["boots", "wards", "potions", "jungle"] },
];
/** Wards, trinkets and potions: cheap and never "finished", listed anyway. */
const isShop = (tags: string[]) => tags.includes("Trinket") || tags.includes("Consumable");

/** What an item does, read from its Data Dragon stats, tags and effect texts (English). */
function catsOf(id: number): Cat[] {
  const d = ddItem(id), tags = itemInfo(id)?.tags ?? [];
  if (!d) return [];
  const stat = (re: RegExp) => d.stats.some((x) => re.test(x));
  const fx = d.effects.map((e) => e.text).join(" ");
  if (tags.includes("Boots")) return ["boots"];
  if (tags.includes("Trinket") || (tags.includes("Consumable") && tags.includes("Vision"))) return ["wards"];
  if (tags.includes("Consumable")) return ["potions"];
  // Jungle pets give no stat: they have their own place.
  if (tags.includes("Jungle") && !d.stats.length) return ["jungle"];
  const out: [Cat, boolean][] = [
    ["ad", stat(/Attack Damage/)], ["ap", stat(/Ability Power/)], ["crit", stat(/Critical Strike/)], ["as", stat(/Attack Speed/)],
    ["pen", stat(/Lethality|Penetration/)],
    ["hp", stat(/^[\d.%+ ]+Health$/)], ["armor", stat(/^[\d.%+ ]+Armor$/)], ["mr", stat(/Magic Resist/)],
    ["heal", stat(/Life Steal|Omnivamp|Heal and Shield Power/) || /\bheal(s|ing)?\b|restore[s]? .*Health/i.test(fx)],
    ["shield", /shield/i.test(fx)],
    ["haste", stat(/Ability Haste/)], ["mana", stat(/Mana/) || tags.includes("ManaRegen") || tags.includes("Mana")], ["ms", stat(/Move Speed/) || tags.includes("NonbootsMovement")],
    ["antiheal", /\bWounds\b/.test(fx)], ["support", tags.includes("GoldPer") || stat(/Heal and Shield Power/)],
  ];
  return out.filter(([, on]) => on).map(([c]) => c);
}

export async function generateMetadata(): Promise<Metadata> {
  const t = T[await getLang()];
  return { title: t.title, description: t.sub, alternates: { canonical: "/item" } };
}

export default async function ItemsPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const lang = await getLang();
  const t = T[lang];
  const f = fmt(lang);
  const start = (await searchParams).kind ?? "all";
  const tagsOf = (id: number) => itemInfo(id)?.tags ?? [];
  // Starting items (Doran's, jungle pets, Dark Seal…) are listed too, from the champions' starts: 300 games at least.
  const starts = await starterGames();
  // Wards and trinkets ride along in every start but are not a starting purchase: left out.
  const ward = (id: number) => tagsOf(id).includes("Trinket") || (tagsOf(id).includes("Consumable") && tagsOf(id).includes("Vision"));
  const isStart = (id: number) => !itemInfo(id)?.games && !ward(id) && (starts.get(id) ?? 0) >= 300;
  const gamesOf = (id: number) => itemInfo(id)?.games || (isStart(id) ? starts.get(id)! : 0);
  const ids = allItemIds()
    .filter((id) => isFinished(id) || tagsOf(id).includes("Boots") || isShop(tagsOf(id)) || isStart(id))
    .sort((a, b) => gamesOf(b) - gamesOf(a) || (itemText(a, lang)?.name ?? "").localeCompare(itemText(b, lang)?.name ?? ""));
  const guides = new Set((await Promise.all(ids.map(async (id) => ((await itemGuide(id)) ? id : null)))).filter((x) => x !== null));
  const items: BrowserItem[] = ids.flatMap((id) => {
    const x = itemText(id, lang), info = itemInfo(id);
    return x ? [{ id, name: x.name, gold: f.n(ddItem(id)?.gold ?? 0), games: gamesOf(id) ? t.games(f.n(gamesOf(id))) : "–", guide: guides.has(id), cats: catsOf(id) }] : [];
  });
  // Each effect shows its three most bought items and how many items it holds.
  // English only: the most bought items, from the same counts the list is sorted by.
  const en = lang === "en";
  const first = (pick: (id: number) => boolean) => ids.find((id) => pick(id) && gamesOf(id) > 0);
  const finished = (cat?: Cat) => first((id) => !!itemInfo(id)?.games && (!cat || catsOf(id).includes(cat)));
  const top = finished(), ap = finished("ap");
  const opener = first(isStart);
  const about = (id: number, verb: string) => {
    const wr = itemInfo(id)?.winRate;
    return `${itemText(id, "en")?.name}, ${verb} in ${f.n(gamesOf(id))} of our high-elo games${wr != null && itemInfo(id)?.games ? ` (${f.pct(wr)} win rate)` : ""}.`;
  };
  const faq = en ? [
    top && { q: "What is the most bought item in League of Legends?", a: about(top, "finished") },
    ap && ap !== top && { q: "What is the most bought AP item?", a: about(ap, "finished") },
    opener && { q: "What is the most played starting item?", a: about(opener, "started") },
  ].filter((x): x is { q: string; a: string } => !!x) : [];
  const groups: CatGroup[] = GROUPS.map((g) => ({ key: g.key, label: t.groups[g.key], cats: g.cats.map((c) => ({ key: c, label: t.cats[c] })) }));

  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] px-3 pb-20 pt-6 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], ["Items", "/item"]]),
          { "@type": "WebPage", "@id": `${SITE}/item`, url: `${SITE}/item`, name: "League of Legends items", author, isPartOf: { "@id": `${SITE}/#website` } }]} />
        <h1 className="font-cond text-3xl font-bold uppercase tracking-[0.02em] sm:text-4xl">{t.title}</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-mute">{t.sub}</p>
        {en && <div className="mt-1.5"><Byline /></div>}
        <ItemBrowser items={items} groups={groups} start={start} t={{ all: t.all, search: t.search, guide: t.guide, none: t.none, one: t.one, many: t.many, filter: t.filter }} />
        <div className="mt-12"><Faq title="Items: questions" items={faq} /></div>
      </main>
    </>
  );
}
