import type { Metadata } from "next";
import { Coins, GoldIcon } from "@/components/GoldIcon";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import { championById, item as ddItem } from "@/lib/dd";
import { COMMON, dict, fmt, type Lang } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { Byline } from "@/components/Byline";
import { Faq } from "@/components/Faq";
import { JsonLd, SITE, author, breadcrumb } from "@/lib/seo";
import { championsWith, itemGuide, itemInfo, itemText, type ItemInfo } from "@/lib/items";
import { QuestKeys, SupportQuest, isQuestItem } from "./SupportQuest";
import { JunglePets, isJunglePet } from "./JunglePets";
import { Model3D } from "@/components/Model3D";
import { ITEM_MODEL, LOCAL_3D } from "@/components/models3d";
import { goldValue, itemInsights, starterInfo, type Combo, type Insights } from "./insights";

type Props = { params: Promise<{ id: string }> };

const T = dict(
  {
    back: "All items",
    cost: (g: string) => `${g} gold`,
    free: "Free",
    winRate: "Win rate when built", games: "Games with it", builders: "Champions building it",
    noData: "Not enough high-elo games with this item yet.",
    what: "What it does", stats: "Stats", passive: "Passive", active: "Active",
    guide: "Guide", role: "What it is for", strongVs: "Strong against", broken: "When it is broken", avoid: "Skip it when", tips: "Tips",
    data: "What our games say", dataSub: "who players buy it against",
    more: "Bought more often", less: "Bought less often",
    your: "With your team",
    noDrivers: "Players buy it the same way whatever the enemy comp: it is a core item, not a reaction.",
    who: "Who builds it", whoSub: "most games first",
    share: (p: string) => `${p} of their games`,
    left: (g: React.ReactNode): React.ReactNode => <>{g} more to finish</>, recipe: "Recipe", buildsFrom: "Built from", buildsInto: "Builds into",
    sources: "Sources", sourcesNote: "Official stats: Riot Data Dragon, patch",
    ourData: (games: string) => `Measured data: our ${games} high-elo games.`,
    dataNote: "From our comp model: how much each trait of the enemy team changes how often players finish this item, all champions together.",
    tag: {} as Record<string, string>,
    feature: {
      enemyAPShare: ["magic damage", "physical damage"], healers: ["healers", "healers"], tanks: ["tanks", "tanks"],
      assassins: ["assassins", "assassins"], heavyCC: ["heavy crowd control", "heavy crowd control"], ranged: ["ranged champions", "melee champions"],
      allyAPShare: ["a team dealing magic damage", "a team dealing physical damage"], allyTanks: ["a tank on your team", "a tank on your team"],
      allyHeavyCC: ["crowd control on your team", "crowd control on your team"],
    } as Record<string, [string, string]>,
    against: "Against",
    value: "Stats for the price", pay: "You pay", get: "You get", ofStats: "of stats", valueNote: "Its stats bought separately, passive not counted",
    when: "When to buy it", whenSub: "which completed item it is, and when",
    nth: ["1st item", "2nd item", "3rd item"] as string[], mostly: (n: string, m: string) => `Mostly as ${n}${m}`, around: (m: number) => `, around ${m} min`,
    ofBuys: "of its buys", rare: "Almost never", wins: "wins", minute: (m: number) => `${m} min`,
    state: "By gold lead when bought", states: ["Ahead", "Even", "Behind"] as string[],
    with: "Goes with", withSub: "its 3-item cores",
    nGames: (n: string) => `${n} games`,
    whoCard: (p: string) => `${p} of their games`, seeBuild: "Build",
    starter: "Starting item", quest: "Support quest", startWin: "Win rate as a start", startGames: "Games started with it", startWho: "Champions starting with it",
    starts: "Most played starts", startsSub: "the whole first purchase", startShare: (p: string) => `${p} of their starts`,
  },
  {
    fr: {
      back: "Tous les objets",
      cost: (g: string) => `${g} PO`,
      free: "Gratuit",
      winRate: "Victoires quand acheté", games: "Parties avec l'objet", builders: "Champions qui l'achètent",
      noData: "Pas encore assez de parties high-elo avec cet objet.",
      what: "Ce que fait l'objet", stats: "Statistiques", passive: "Passif", active: "Actif",
      guide: "Guide", role: "À quoi il sert", strongVs: "Fort contre", broken: "Quand il est broken", avoid: "À éviter quand", tips: "Conseils",
      data: "Ce que disent nos parties", dataSub: "contre qui les joueurs l'achètent",
      more: "Acheté plus souvent", less: "Acheté moins souvent",
      your: "Avec ton équipe",
      noDrivers: "Les joueurs l'achètent de la même façon quelle que soit la compo adverse : c'est un objet de base, pas une réaction.",
      who: "Qui l'achète", whoSub: "les plus joués d'abord",
      share: (p: string) => `${p} de leurs parties`,
      left: (g) => <>encore {g}</>, recipe: "Recette", buildsFrom: "Se construit avec", buildsInto: "Mène à",
      sources: "Sources", sourcesNote: "Statistiques officielles : Riot Data Dragon, patch",
      ourData: (games: string) => `Données mesurées : nos ${games} parties high-elo.`,
      dataNote: "D'après notre modèle de compo : à quel point chaque trait de l'équipe adverse change la fréquence d'achat de cet objet, tous champions confondus.",
      tag: {
        Damage: "Dégâts", CriticalStrike: "Coup critique", AttackSpeed: "Vitesse d'attaque", OnHit: "Effets à l'impact", ArmorPenetration: "Pénétration d'armure",
        SpellDamage: "Puissance", Mana: "Mana", ManaRegen: "Régén. de mana", MagicPenetration: "Pénétration magique", Health: "PV", HealthRegen: "Régén. de PV",
        Armor: "Armure", SpellBlock: "Résistance magique", LifeSteal: "Vol de vie", SpellVamp: "Omnivampirisme", AbilityHaste: "Accélération de compétence",
        CooldownReduction: "Accélération de compétence", NonbootsMovement: "Vitesse de déplacement", Boots: "Bottes", Active: "Actif", Slow: "Ralentissement",
        Tenacity: "Ténacité", Aura: "Aura", Stealth: "Furtivité", Vision: "Vision", Lane: "Lane", Jungle: "Jungle", GoldPer: "Revenus",
      },
      feature: {
        enemyAPShare: ["dégâts magiques", "dégâts physiques"], healers: ["healers", "healers"], tanks: ["tanks", "tanks"],
        assassins: ["assassins", "assassins"], heavyCC: ["gros contrôles", "gros contrôles"], ranged: ["champions à distance", "champions de mêlée"],
        allyAPShare: ["une équipe à dégâts magiques", "une équipe à dégâts physiques"], allyTanks: ["un tank dans ton équipe", "un tank dans ton équipe"],
        allyHeavyCC: ["du contrôle dans ton équipe", "du contrôle dans ton équipe"],
      },
      against: "Contre les",
      value: "Stats pour le prix", pay: "Tu paies", get: "Tu reçois", ofStats: "de stats", valueNote: "Ses stats achetées séparément, passif non compté",
      when: "Quand l'acheter", whenSub: "en quel objet fini, et à quelle minute",
      nth: ["1er objet", "2e objet", "3e objet"], mostly: (n: string, m: string) => `Surtout en ${n}${m}`, around: (m: number) => `, vers ${m} min`,
      ofBuys: "de ses achats", rare: "Presque jamais", wins: "victoires", minute: (m: number) => `${m} min`,
      state: "Selon ton avance en or à l'achat", states: ["En avance", "À égalité", "En retard"],
      with: "Ça va avec", withSub: "ses trios d'objets",
      nGames: (n: string) => `${n} parties`,
      whoCard: (p: string) => `${p} de leurs parties`, seeBuild: "Build",
      starter: "Objet de départ", quest: "Quête du support", startWin: "Victoires en départ", startGames: "Parties commencées avec", startWho: "Champions qui le prennent",
      starts: "Les départs les plus joués", startsSub: "le premier achat complet", startShare: (p: string) => `${p} de leurs départs`,
    },
  },
);
const TAG_EN: Record<string, string> = {
  Damage: "Damage", CriticalStrike: "Critical strike", AttackSpeed: "Attack speed", OnHit: "On-hit", ArmorPenetration: "Armor penetration",
  SpellDamage: "Ability power", Mana: "Mana", ManaRegen: "Mana regen", MagicPenetration: "Magic penetration", Health: "Health", HealthRegen: "Health regen",
  Armor: "Armor", SpellBlock: "Magic resist", LifeSteal: "Life steal", SpellVamp: "Omnivamp", AbilityHaste: "Ability haste", CooldownReduction: "Ability haste",
  NonbootsMovement: "Move speed", Boots: "Boots", Active: "Active", Slow: "Slow", Tenacity: "Tenacity", Aura: "Aura", Stealth: "Stealth", Vision: "Vision",
  Lane: "Lane", Jungle: "Jungle", GoldPer: "Gold income",
};

async function load(params: Props["params"]) {
  const id = Number((await params).id);
  const lang = await getLang();
  const text = Number.isInteger(id) ? itemText(id, lang) : undefined;
  if (!text) notFound();
  return { id, lang, text, info: itemInfo(id) };
}

/** "A, B and C". */
const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : xs[0] ?? "");
const sentence = (s: string) => s.trim().replace(/[.!]?$/, ".");
/** What the item does in English: the guide's line, else Riot's, else its first effect, then its stats. */
const doesText = (text: { plaintext: string; stats: string[]; effects: { text: string }[] }, role?: string) =>
  [role || text.plaintext || text.effects[0]?.text, text.stats.length ? `It gives ${list(text.stats)}` : ""].filter((x): x is string => !!x).map(sentence).join(" ");
const isWard = (info?: ItemInfo) => !!info && (info.tags.includes("Trinket") || (info.tags.includes("Consumable") && info.tags.includes("Vision")));
const champName = (c: { id: string }) => championById(c.id)?.name;
/** A meta description of at most `max` characters: each part, in order, joins when one of its versions still fits. */
const fill = (parts: (string | string[] | false | null | undefined)[], max = 155) => parts.reduce<string>((out, p) =>
  [p].flat().filter((x): x is string => !!x).map((x) => (out ? `${out} ${x}` : x)).find((x) => x.length <= max) ?? out, "");
/** The first sentence of a text, cut at a word past `n` characters. */
const lead = (s: string, n = 80) => {
  const x = s.split(/\.\s+|\.(?=[A-Z])/)[0].trim().replace(/\.$/, "");
  return x.length <= n ? `${x}.` : `${x.slice(0, x.lastIndexOf(" ", n - 1)).replace(/[,;:]$/, "")}…`;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, lang, text, info } = await load(params);
  const meta = { alternates: { canonical: `/item/${id}` } };
  if (lang === "fr") return { ...meta, title: text.name, description: `${text.name} : ce que fait l'objet, contre qui l'acheter et qui le construit en high-elo.` };
  const f = fmt("en"), gold = ddItem(id)?.gold ?? 0, name = text.name;
  const measured = !!info && info.games > 0;
  const starter = !measured && !isWard(info) ? await starterInfo(id) : null;
  const top = [...new Set((measured ? info.champions : starter?.champions ?? []).slice(0, 4).map(champName).filter((x) => !!x))].slice(0, 3) as string[];
  const by = [3, 2, 1, 0].map((k) => (k && top.length >= k ? `, most by ${list(top.slice(0, k))}` : ""));
  const use = measured ? by.map((b) => `Built in ${f.n(info.games)} high-elo games (${f.pct(info.winRate ?? 0)} win rate)${b}.`)
    : starter ? by.map((b) => `Started in ${f.n(starter.games)} high-elo games (${f.pct(starter.winRate)} win rate)${b}.`) : null;
  const names = (xs: number[]) => [3, 2, 1].map((k) => list(xs.slice(0, k).map((x) => itemText(x, "en")?.name ?? "").filter(Boolean)));
  const said = (await itemGuide(id))?.en.role || text.plaintext || text.effects[0]?.text;
  return {
    ...meta,
    // The layout adds " · thebuild.gg" (14 characters): the title stays within 60.
    title: [`${name}: Stats & Who Builds It`, `${name}: Stats & Builds`, name].find((x) => x.length <= 46) ?? name,
    description: fill([`${name}: ${said ? lead(said) : text.stats.length ? sentence(`It gives ${list(text.stats)}`) : ""}`.trim(), use, said && text.stats.length > 0 && `It gives ${list(text.stats)}.`,
      gold > 0 && !(isQuestItem(id) && id !== 3865) && `Costs ${f.n(gold)} gold.`,
      !!info?.into.length && names(info.into).map((x) => `Builds into ${x}.`), !!info?.from.length && names(info.from).map((x) => `Built from ${x}.`)]),
  };
}

/** Section header, same as the home page: a dot, a label, a muted context, a hairline. */
function Bar({ label, sub }: { label: string; sub?: string }) {
  return (
    <div className="flex items-center gap-3">
      <h2 className="flex items-baseline gap-2.5 font-cond text-base font-bold uppercase tracking-[0.08em]">
        <span aria-hidden className="size-1.5 -translate-y-0.5 self-center rounded-full bg-accent" />
        <span>{label}</span>
        {sub && <span className="text-sm text-mute">{sub}</span>}
      </h2>
      <span aria-hidden className="h-px flex-1 bg-line" />
    </div>
  );
}

function ItemChip({ id, lang }: { id: number; lang: Lang }) {
  const t = itemText(id, lang);
  const gold = ddItem(id)?.gold ?? 0;
  return (
    <Link href={`/item/${id}`} className="group flex items-center gap-2.5 rounded-lg bg-white/[0.03] p-1.5 pr-3 ring-1 ring-line transition hover:ring-white/25">
      <Icon kind="item" id={id} alt="" size={36} className="rounded-md" />
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-sm font-semibold group-hover:text-ink">{t?.name ?? id}</span>
        <Coins value={fmt(lang).n(gold)} size={11} className="text-xs text-mute" />
      </span>
    </Link>
  );
}

/** One card per team trait that moves the purchase: arrow, what, how strongly, and well-known champions with that trait. */
/** Damage type and range: the sign of the slope picks the side, not the direction. */
const side = (f: string) => f === "enemyAPShare" || f === "ranged" || f === "allyAPShare";
function Drivers({ info, lang }: { info: ItemInfo; lang: Lang }) {
  const t = T[lang];
  const label = (f: string, w: number) => {
    const [a, b] = t.feature[f] ?? [f, f];
    return side(f) && w < 0 ? b : a;
  };
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {info.drivers.map((d) => {
        const ally = d.feature.startsWith("ally");
        const up = side(d.feature) || d.w > 0; // for damage type and range the sign picks the side, bought more against it
        const champs = ally || !up ? [] : championsWith(d.feature, side(d.feature) ? d.w > 0 : true, 5);
        return (
          <li key={d.feature} className="flex flex-col rounded-xl bg-night p-4 ring-1 ring-line">
            <span className={`text-xs ${up ? "text-accent" : "text-mute"}`}>{ally ? t.your : up ? t.more : t.less}</span>
            <span className="mt-1 text-[15px] font-semibold leading-snug">{ally ? label(d.feature, d.w).replace(/^./, (c) => c.toUpperCase()) : `${t.against} ${label(d.feature, d.w)}`}</span>
            <span aria-hidden className="mt-3 block h-1 overflow-hidden rounded-full bg-white/[0.06]">
              <span className={`block h-full rounded-full ${up ? "bg-accent/70" : "bg-mute/50"}`} style={{ width: `${Math.max(8, Math.min(100, Math.round(Math.abs(d.w) * 250)))}%` }} />
            </span>
            {champs.length > 0 && (
              <span className="mt-3 flex gap-1.5">
                {champs.map((id) => {
                  const c = championById(id);
                  return c && <Icon link key={id} kind="champion" id={c.id} alt={c.name} size={30} className="rounded-md ring-1 ring-white/10" />;
                })}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}


/** When players buy it: a 0 to 40 minute line with a mark where it is mostly finished, then the three item slots. */
function When({ ins, lang }: { ins: Insights; lang: Lang }) {
  const t = T[lang], f = fmt(lang);
  const total = ins.slots.reduce((n, s) => n + s.games, 0);
  const main = ins.main!;
  const at = (m: number) => `${Math.max(2, Math.min(98, (m / 40) * 100))}%`;
  const bestState = ins.states.filter((s) => s.games >= 30);
  return (
    <div className="ip-when">
      <p className="ip-head">{t.mostly(t.nth[main.n - 1].toLowerCase(), main.minute ? t.around(Math.round(main.minute)) : "")}</p>
      {/* The game from 0 to 40 minutes, a glowing mark per slot (the main one larger). */}
      <div className="ip-line" aria-hidden>
        {[0, 10, 20, 30, 40].map((m) => <span key={m} className="ip-tick" style={{ left: `${(m / 40) * 100}%` }}><em>{m}′</em></span>)}
        {ins.slots.filter((s) => s.minute && total && s.games / total >= 0.02).map((s) => (
          <span key={s.n} className={`ip-mark${s.n === main.n ? " is-main" : ""}`} style={{ left: at(s.minute!), opacity: 0.35 + 0.65 * (s.games / main.games) }}><b>{s.n}</b></span>
        ))}
      </div>
      <ul className="ip-slots">
        {ins.slots.map((s) => {
          const share = total ? s.games / total : 0;
          return (
            <li key={s.n} className={s.n === main.n ? "is-main" : share < 0.02 ? "is-rare" : ""}>
              <span className="ip-slot-n">{t.nth[s.n - 1]}</span>
              <span className="ip-slot-share"><b>{f.pct(share, 0)}</b> {t.ofBuys}</span>
              <span className="ip-bar"><i style={{ width: `${Math.max(3, share * 100)}%` }} /></span>
              <span className="ip-slot-foot">
                {share >= 0.02 ? <><b className={s.winRate >= 0.5 ? "text-ally" : "text-enemy"}>{f.pct(s.winRate)}</b> {t.wins}{s.minute ? <span> · {t.minute(Math.round(s.minute))}</span> : null}</> : <span>{t.rare}</span>}
              </span>
            </li>
          );
        })}
      </ul>
      {bestState.length >= 2 && (
        <div className="ip-states">
          <p>{t.state}</p>
          <ul>
            {ins.states.map((s, i) => s.games >= 30 && (
              <li key={s.state} className={`is-${s.state}`}>
                <span>{t.states[i]}</span>
                <span className="ip-bar"><i style={{ width: `${s.winRate * 100}%` }} /></span>
                <b>{f.pct(s.winRate)}</b>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** The three-item cores it is part of: the item first, the two others after a plus, the cores' win rate big. */
function Combos({ list, lang }: { list: Combo[]; lang: Lang }) {
  const t = T[lang], f = fmt(lang);
  return (
    <ul className="ip-combos">
      {list.map((c) => (
        <li key={c.items.join("-")}>
          <span className="ip-combo-items">
            {c.items.map((x, i) => (
              <span key={`${x}-${i}`} className="contents">{/* a start can hold the same item twice (Doran's Ring + 2 potions) */}
                {i > 0 && <span className="ip-plus" aria-hidden>+</span>}
                <Link href={`/item/${x}`} title={itemText(x, lang)?.name} className={i === 0 ? "is-self" : ""}><Icon kind="item" id={x} alt={itemText(x, lang)?.name ?? ""} size={44} className="rounded-lg" /></Link>
              </span>
            ))}
          </span>
          <span className="ip-combo-num">
            <b className={c.winRate >= 0.5 ? "text-ally" : "text-enemy"}>{f.pct(c.winRate)}</b>
            <small>{t.nGames(f.n(c.games))}</small>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Gold value as a ring: full at 100 %, green above, amber below. */
function Value({ v, lang }: { v: { worth: number; ratio: number }; lang: Lang }) {
  const t = T[lang], f = fmt(lang);
  // Two bars on one scale: the price, and what its stats would cost bought one by one. The gap between them is the whole point.
  const price = Math.round(v.worth / v.ratio), diff = Math.round((v.ratio - 1) * 100), top = Math.max(price, v.worth);
  return (
    <div className={`ip-value ${diff >= 0 ? "is-up" : "is-low"}`} title={t.valueNote}>
      <p><small>{t.value}</small><b>{diff >= 0 ? "+" : "−"}{Math.abs(diff)} %</b></p>
      <ul>
        <li><em>{t.pay}</em><i style={{ width: `${(price / top) * 100}%` }} /><span><Coins value={f.n(price)} size={11} /></span></li>
        <li className="is-get"><em>{t.get}</em><i style={{ width: `${(v.worth / top) * 100}%` }} /><span><Coins value={f.n(v.worth)} size={11} /> {t.ofStats}</span></li>
      </ul>
    </div>
  );
}

export default async function ItemPage({ params }: Props) {
  const { id, lang, text, info } = await load(params);
  const t = T[lang];
  const f = fmt(lang);
  const roles = COMMON[lang].roles;
  const gold = ddItem(id)?.gold ?? 0;
  const guide = await itemGuide(id);
  const g = guide?.[lang];
  const tagName = (x: string) => (lang === "fr" ? t.tag[x] : TAG_EN[x]) ?? x;
  const tags = [...new Set((info?.tags ?? []).map(tagName))].slice(0, 5);
  const measured = !!info && info.games > 0;
  const recipe = !!info && (info.from.length > 0 || info.into.length > 0);
  // A component nobody keeps (no games of its own): the page is about what it builds into, shown right in the hero instead of an empty "who builds it".
  // A starting item (Doran's, potions, jungle pets…): never in the finished-item totals, measured from the champions' starts instead.
  const ward = isWard(info);
  const starter = !measured && !ward ? await starterInfo(id) : null;
  const model3d = LOCAL_3D ? ITEM_MODEL[id] : undefined;
  const component = !!info && !measured && !starter && info.into.length > 0;
  const ins = measured ? await itemInsights(id, info) : null;
  const value = goldValue(id);
  const who = measured ? info.champions : starter?.champions ?? [];
  // The support quest items: World Atlas and the five free upgrades it ends with (never bought, so never counted).
  const quest = isQuestItem(id), upgrade = quest && id !== 3865;
  const card = "rounded-xl bg-night p-4 ring-1 ring-line";
  const h3 = "font-cond text-sm font-bold uppercase tracking-[0.08em]";

  // English only: the questions searched about the item, answered from the numbers shown above them.
  const en = lang === "en", N = text.name;
  const names = (xs: number[]) => list(xs.map((x) => itemText(x, "en")?.name ?? "").filter(Boolean));
  const top = who.slice(0, 3).flatMap((c) => { const n = champName(c); return n ? [`${n} ${roles[c.role] ?? c.role} (${f.pct(Math.min(1, c.share), 0)} of their ${starter ? "starts" : "games"})`] : []; });
  const slotTotal = ins ? ins.slots.reduce((n, s) => n + s.games, 0) : 0;
  const against = (info?.drivers ?? []).filter((d) => !d.feature.startsWith("ally") && (side(d.feature) || d.w > 0))
    .sort((a, b) => Math.abs(b.w) - Math.abs(a.w)).slice(0, 2).map((d) => T.en.feature[d.feature]?.[side(d.feature) && d.w < 0 ? 1 : 0]).filter((x) => !!x);
  const faq = en ? [
    { q: `What does ${N} do?`, a: doesText(text, g?.role) },
    gold > 0 && !upgrade && { q: `How much does ${N} cost?`, a: `${N} costs ${f.n(gold)} gold${info?.from.length ? `, built from ${names(info.from)}` : ""}.`
      + (value ? ` Its stats alone are worth ${f.n(value.worth)} gold bought separately, passive not counted.` : "") },
    component && { q: `What does ${N} build into?`, a: `${N} builds into ${names(info.into.slice(0, 6))}.` },
    !component && !upgrade && top.length > 0 && { q: starter ? `Who starts with ${N}?` : `Who builds ${N}?`, a: `In our high-elo games, the champions who ${starter ? "start with" : "build"} it most are ${list(top)}.` },
    measured && info.winRate != null && { q: `What is ${N}'s win rate?`, a: `${N} wins ${f.pct(info.winRate)} of the ${f.n(info.games)} high-elo games where it is built.` },
    starter && { q: `What is ${N}'s win rate?`, a: `Games started with ${N} are won ${f.pct(starter.winRate)} of the time, over ${f.n(starter.games)} high-elo games.` },
    ins?.main && slotTotal > 0 && { q: `When should you buy ${N}?`, a: `Most players finish it as their ${T.en.nth[ins.main.n - 1]}${ins.main.minute ? `, around minute ${Math.round(ins.main.minute)}` : ""} (${f.pct(ins.main.games / slotTotal, 0)} of its buys).`
      + (against.length ? ` They buy it more often against ${list(against)}.` : "") },
  ].filter((x): x is { q: string; a: string } => !!x) : [];

  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-12 px-3 pb-20 pt-6 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], ["Items", "/item"], [text.name, `/item/${id}`]]),
          { "@type": "WebPage", "@id": `${SITE}/item/${id}`, url: `${SITE}/item/${id}`, name: text.name, author, isPartOf: { "@id": `${SITE}/#website` } }]} />
        <div>
          <Link href="/item" className="font-cond text-sm font-bold uppercase tracking-[0.08em] text-mute transition-colors hover:text-ink">← {t.back}</Link>

          {/* ───────── Hero: name, then what the item does, first thing on the page ───────── */}
          <section className="relative mt-3 overflow-hidden rounded-2xl bg-night ring-1 ring-line">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img aria-hidden src={`/items-hd/${id}.webp`} alt="" className="pointer-events-none absolute -left-24 -top-32 size-[28rem] opacity-20 blur-3xl" />
            <div className={`relative grid gap-6 p-5 sm:p-7 lg:gap-10 ${component ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]" : "lg:grid-cols-[minmax(0,1fr)_22rem]"}`}>
              {/* With a 3D model on the right, that column is the taller one: the name and the text, kept together, sit in the
                  middle of the block's height instead of at its top with a hole under them. */}
              <div className={`min-w-0 ${model3d ? "lg:flex lg:flex-col lg:justify-center" : ""}`}>
                <div className="flex items-center gap-4">
                  {/* The 256px art from /items-hd: big enough to show at 108px on a retina screen. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <span className="ip-icon" style={{ "--art": `url(/items-hd/${id}.webp)` } as React.CSSProperties}><img src={`/items-hd/${id}.webp`} alt={text.name} width={108} height={108} /></span>
                  <div className="min-w-0">
                    <h1 className="font-cond text-3xl font-bold uppercase leading-none tracking-[0.01em] sm:text-4xl">{text.name}</h1>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="flex items-center gap-1.5 rounded-md bg-white/[0.06] px-2 py-0.5 text-sm font-semibold">
                        {gold > 0 && !upgrade && <GoldIcon size={14} />}
                        {gold > 0 && !upgrade ? f.n(gold) : t.free}
                      </span>
                      {quest ? <span className="ip-start is-quest">{t.quest}</span> : starter && <span className="ip-start">{t.starter}</span>}
                      {tags.map((x) => <span key={x} className="rounded-md px-2 py-0.5 text-xs text-mute ring-1 ring-line">{x}</span>)}
                    </div>
                  </div>
                </div>

                <p className="mt-5 max-w-2xl text-lg leading-snug text-ink">{g?.role ?? text.plaintext}</p>
                {en && <div className="mt-2"><Byline /></div>}

                <div className="mt-4 space-y-2.5">
                  {text.stats.length > 0 && (
                    <ul className="flex flex-wrap gap-1.5" aria-label={t.stats}>
                      {text.stats.map((s) => <li key={s} className="rounded-md bg-white/[0.05] px-2.5 py-1 text-sm font-semibold ring-1 ring-line">{s}</li>)}
                    </ul>
                  )}
                  {text.effects.map((e, i) => (
                    <p key={i} className="max-w-3xl text-[15px] leading-relaxed text-ink/85">
                      {e.name && (
                        <span className="mr-2 inline-flex items-center gap-1.5 align-[1px]">
                          <span className={`rounded px-1.5 py-0.5 font-cond text-[11px] font-bold uppercase tracking-[0.06em] ${e.kind === "Active" ? "bg-ally/15 text-ally" : "bg-white/[0.07] text-mute"}`}>{e.kind === "Active" ? t.active : t.passive}</span>
                          {e.name !== e.kind && <span className="font-semibold text-ink">{e.name}</span>}
                        </span>
                      )}
                      {e.text}
                    </p>
                  ))}
                </div>
                {component && info.from.length > 0 && (
                  <div className="mt-6">
                    <h3 className="text-xs text-mute">{t.buildsFrom}</h3>
                    <div className="mt-2 flex flex-wrap gap-2">{info.from.map((x, i) => <ItemChip key={`${x}-${i}`} id={x} lang={lang} />)}</div>
                  </div>
                )}
              </div>

              {component && (
                <div className="min-w-0">
                  <h3 className={`${h3} text-ink`}>{t.buildsInto}</h3>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {info.into.slice(0, 10).map((x) => {
                      const big = itemInfo(x), cost = ddItem(x)?.gold ?? 0;
                      const top = (big?.champions ?? []).slice(0, 3).map((c) => championById(c.id)).filter((c) => !!c);
                      return (
                        <li key={x}>
                          <Link href={`/item/${x}`} className="group flex h-full items-center gap-3 rounded-xl bg-black/25 p-2 pr-3 ring-1 ring-line transition hover:ring-white/25">
                            <Icon kind="item" id={x} alt="" size={44} className="rounded-lg" />
                            <span className="min-w-0 flex-1 leading-tight">
                              <span className="block truncate text-sm font-semibold">{itemText(x, lang)?.name ?? x}</span>
                              <span className="mt-0.5 flex items-center gap-1.5 text-xs text-mute">
                                <Coins value={f.n(cost)} size={11} />
                                {cost > gold && <span className="inline-flex items-center gap-1">· {t.left(<Coins value={f.n(cost - gold)} size={11} />)}</span>}
                              </span>
                              {big && big.games > 0 && (
                                <span className="mt-1 flex items-center gap-1.5">
                                  <span className={`text-xs font-semibold ${(big.winRate ?? 0) >= 0.5 ? "text-ally" : "text-enemy"}`}>{f.pct(big.winRate ?? 0)}</span>
                                  {top.map((c) => <Icon key={c!.id} kind="champion" id={c!.id} alt={c!.name} size={18} className="rounded ring-1 ring-white/10" />)}
                                </span>
                              )}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {(() => {
                const side = (
                  <>
                    {upgrade && <QuestKeys id={id} lang={lang} f={f} />}
                    {starter && !upgrade && (
                      <div className="ip-keys">
                        <dl>
                          <div><dt>{t.startWin}</dt><dd className={starter.winRate >= 0.5 ? "text-ally" : "text-enemy"}>{f.pct(starter.winRate)}</dd></div>
                          <div><dt>{t.startGames}</dt><dd>{f.n(starter.games)}</dd></div>
                          <div><dt>{t.startWho}</dt><dd>{f.n(starter.champions.length)}</dd></div>
                        </dl>
                      </div>
                    )}
                    {measured && (
                      <div className="ip-keys">
                        {value && <Value v={value} lang={lang} />}
                        <dl>
                          <div><dt>{t.winRate}</dt><dd className={(info.winRate ?? 0) >= 0.5 ? "text-ally" : "text-enemy"}>{f.pct(info.winRate ?? 0)}</dd></div>
                          <div><dt>{t.games}</dt><dd>{f.n(info.games)}</dd></div>
                          <div><dt>{t.builders}</dt><dd>{f.n(info.champions.length)}</dd></div>
                        </dl>
                      </div>
                    )}
                  </>
                );
                // The companion or the ward in 3D, on the right above the numbers (this computer only: see components/models3d.ts).
                return model3d ? (
                  <div className="ip-side3d">
                    <Model3D src={model3d.src} orbit={model3d.view.orbit} sway={model3d.view.sway} minHeight={300} />
                    {side}
                  </div>
                ) : side;
              })()}
            </div>
          </section>
        </div>

        {/* ───────── The support quest: how the item is earned and the five upgrades to pick from ───────── */}
        {quest && <SupportQuest id={id} lang={lang} Bar={Bar} />}

        {/* ───────── A jungle companion: the three of them side by side, since the only choice is which one ───────── */}
        {isJunglePet(id) && <JunglePets id={id} lang={lang} Bar={Bar} />}

        {/* ───────── When to buy it, and what it goes with ───────── */}
        {ins?.main && (
          <div className={`grid gap-x-8 gap-y-12 ${ins.combos.length ? "lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]" : ""}`}>
            <section>
              <Bar label={t.when} sub={t.whenSub} />
              <div className="mt-4"><When ins={ins} lang={lang} /></div>
            </section>
            {ins.combos.length > 0 && (
              <section>
                <Bar label={t.with} sub={t.withSub} />
                <div className="mt-4"><Combos list={ins.combos} lang={lang} /></div>
              </section>
            )}
          </div>
        )}

        {/* ───────── A starting item: the whole starts it is part of ───────── */}
        {starter && starter.sets.length > 0 && (
          <section>
            <Bar label={t.starts} sub={t.startsSub} />
            <div className="mt-4 ip-sets"><Combos list={starter.sets} lang={lang} /></div>
          </section>
        )}

        {/* ───────── Who builds it: two full rows of cards ───────── */}
        {!component && !upgrade && <section>
          <Bar label={t.who} sub={t.whoSub} />
          {who.length ? (
            <ul className="ip-who mt-4">
              {who.slice(0, 10).map((c) => {
                const champ = championById(c.id);
                return champ && (
                  <li key={`${c.id}-${c.role}`}>
                    <Link href={`/build/${champ.id}?role=${c.role}`} style={{ "--art": `url(/dd/splash/${champ.id}.webp)` } as React.CSSProperties}>
                      <span className="ip-who-top">
                        <b>{champ.name}</b>
                        <small>{roles[c.role] ?? c.role}</small>
                      </span>
                      <span className="ip-who-num">
                        <b className={c.winRate >= 0.5 ? "text-ally" : "text-enemy"}>{f.pct(c.winRate)}</b>
                        <small>{COMMON[lang].games(f.n(c.games))}</small>
                      </span>
                      <span className="ip-bar"><i style={{ width: `${c.share * 100}%` }} /></span>
                      <small className="ip-who-share">{(starter ? t.startShare : t.whoCard)(f.pct(Math.min(1, c.share), 0))}</small>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className={`mt-4 ${card} text-sm text-mute`}>{t.noData}</p>
          )}
        </section>}

        {/* ───────── Measured: what makes players buy it ───────── */}
        {measured && (
          <section>
            <Bar label={t.data} sub={t.dataSub} />
            <div className="mt-4">{info.drivers.length ? <Drivers info={info} lang={lang} /> : <p className={`${card} text-sm text-mute`}>{t.noDrivers}</p>}</div>
            <p className="mt-2 text-xs text-mute">{t.dataNote}</p>
          </section>
        )}

        {/* ───────── Guide: summary and when it is broken, then three equal cards ───────── */}
        {g && (
          <section>
            <Bar label={t.guide} />
            <div className="mt-4 grid gap-3 lg:grid-cols-3">
              <p className={`${card} text-[15px] leading-relaxed text-ink/90 lg:col-span-2`}>{g.summary}</p>
              <div className="rounded-xl bg-accent/[0.07] p-4 ring-1 ring-accent/25">
                <h3 className={`${h3} text-accent`}>{t.broken}</h3>
                <p className="mt-1.5 text-sm leading-relaxed">{g.broken}</p>
              </div>
              <div className={card}>
                <h3 className={`${h3} text-ink`}>{t.strongVs}</h3>
                <ul className="mt-2 space-y-2 text-sm leading-snug">
                  {g.strongVs.map((x) => <li key={x} className="flex gap-2"><span aria-hidden className="mt-[7px] size-1.5 shrink-0 rounded-full bg-accent" />{x}</li>)}
                </ul>
              </div>
              <div className={card}>
                <h3 className={`${h3} text-ink`}>{t.tips}</h3>
                <ul className="mt-2 space-y-2 text-sm leading-snug">
                  {g.tips.map((x) => <li key={x} className="flex gap-2"><span aria-hidden className="mt-[7px] size-1.5 shrink-0 rounded-full bg-ally" />{x}</li>)}
                </ul>
              </div>
              <div className="rounded-xl bg-enemy/[0.05] p-4 ring-1 ring-enemy/20">
                <h3 className={`${h3} text-enemy`}>{t.avoid}</h3>
                <p className="mt-1.5 text-sm leading-relaxed">{g.avoid}</p>
              </div>
            </div>
          </section>
        )}



        {/* ───────── Recipe and sources, side by side ───────── */}
        <div className={`grid gap-x-8 gap-y-12 ${recipe && !component ? "lg:grid-cols-2" : ""}`}>
          {recipe && !component && (
            <section>
              <Bar label={t.recipe} />
              <div className="mt-4 space-y-4">
                {info.from.length > 0 && (
                  <div>
                    <h3 className="text-xs text-mute">{t.buildsFrom}</h3>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">{info.from.map((x, i) => <ItemChip key={`${x}-${i}`} id={x} lang={lang} />)}</div>
                  </div>
                )}
                {info.into.length > 0 && (
                  <div>
                    <h3 className="text-xs text-mute">{t.buildsInto}</h3>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">{info.into.slice(0, 6).map((x) => <ItemChip key={x} id={x} lang={lang} />)}</div>
                  </div>
                )}
              </div>
            </section>
          )}
          <section>
            <Bar label={t.sources} />
            <ul className={`mt-4 space-y-2 text-sm text-mute ${card}`}>
              <li>{t.sourcesNote} {(await import("@/data/items.json")).default.version}.</li>
              {measured && <li>{t.ourData(f.n(info.games))}</li>}
              {guide?.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-line underline-offset-4 hover:decoration-ink">{s.title}</a>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <Faq title={`${N}: questions`} items={faq} />
      </main>
    </>
  );
}
