import Link from "next/link";
import { GoldIcon } from "@/components/GoldIcon";
import { Icon } from "@/components/Icon";
import { itemText } from "@/lib/items";
import type { Lang } from "@/lib/i18n";

/**
 * The support item quest (patch 26.x, checked against the League wiki and Rift Patch Notes): World Atlas is bought at
 * 400 gold, upgrades by itself twice as its owner earns gold beside an ally, then the support picks one of five free
 * upgrades from a menu in the HUD or the shop (not in combat). Thresholds: 400 gold, then 800 more (wiki, unchanged since 14.6). None of the five is ever bought, so our games don't count
 * them yet: the page explains the choice instead of showing empty numbers.
 */
export const ATLAS = 3865;
export const UPGRADES = [3876, 3869, 3870, 3871, 3877] as const;
export const isQuestItem = (id: number) => id === ATLAS || (UPGRADES as readonly number[]).includes(id);

/** Who each upgrade is for, what it does in a sentence, and typical picks (champion Data Dragon ids). */
const PICK: Record<number, { k: string; fr: [string, string]; en: [string, string]; champs: string[] }> = {
  3876: { k: "#7fd3ff", fr: ["Engage et contrôle", "Ralentir ou immobiliser un champion donne à toi et à l'allié le plus blessé de la vitesse et un bouclier de PV."],
    en: ["Engage and crowd control", "Slowing or stunning a champion gives you and your most wounded ally speed and bonus health."], champs: ["Thresh", "Rakan", "Blitzcrank", "Rell", "Alistar"] },
  3869: { k: "#e8c46a", fr: ["Tank de première ligne", "Tu subis 35 % de dégâts en moins (25 % à distance) ; quand ça s'arrête, une onde ralentit les ennemis autour."],
    en: ["Frontline tank", "You take 35% less damage (25% ranged); when it ends, a shockwave slows nearby enemies."], champs: ["Leona", "Nautilus", "Braum", "Taric", "Poppy"] },
  3870: { k: "#9a8cff", fr: ["Enchanteur", "Chaque soin ou bouclier sur un allié lui donne une bulle qui réduit le prochain coup reçu et une qui ajoute des dégâts magiques."],
    en: ["Enchanter", "Each heal or shield on an ally gives them a bubble that blocks some of the next hit and one that adds magic damage."], champs: ["Soraka", "Janna", "Nami", "Lulu", "Milio"] },
  3871: { k: "#d46cff", fr: ["Mage et poke", "Toucher un champion avec une compétence crée une explosion du Néant : dégâts magiques selon ta puissance et ses PV max."],
    en: ["Mage and poke", "Hitting a champion with an ability sets off a Void explosion: magic damage from your AP and their max health."], champs: ["Lux", "Xerath", "Zyra", "Brand", "Velkoz"] },
  3877: { k: "#ff6b6b", fr: ["Dégâts à l'attaque", "Après une compétence, ta prochaine attaque frappe plus fort et la cible subit plus de dégâts de toute ton équipe pendant 4 s."],
    en: ["Attack damage", "After an ability, your next attack hits harder and the target takes more damage from your whole team for 4 s."], champs: ["Senna", "Pyke", "Bard", "Ashe", "Karma"] },
};

const T = {
  fr: {
    quest: "La quête", total: "à gagner", how: "Avec Atlas : tuer des sbires ou toucher un ennemi près d'un allié.",
    q: [["400", "1re amélioration, des balises"], ["+800", "version finale, +200 PV"], ["Gratuit", "tu choisis 1 des 5, hors combat"]],
    pick: "Lequel choisir", pickSub: "selon ton champion", typical: "Pour", you: "Cet objet",
    note: "Ces objets ne s'achètent jamais : nos parties ne les comptent pas encore, d'où l'absence de chiffres mesurés ici.",
  },
  en: {
    quest: "The quest", total: "to earn", how: "With World Atlas: kill minions or hit an enemy next to an ally.",
    q: [["400", "first upgrade, wards"], ["+800", "final form, +200 health"], ["Free", "pick 1 of the 5, out of combat"]],
    pick: "Which one to pick", pickSub: "by champion", typical: "For", you: "This item",
    note: "These items are never bought: our games don't count them yet, hence no measured numbers here.",
  },
};

export function SupportQuest({ id, lang, Bar }: { id: number; lang: Lang; Bar: (p: { label: string; sub?: string }) => React.ReactNode }) {
  const t = T[lang];
  const name = (x: number) => itemText(x, lang)?.name ?? "";
  return (
    <>
      <section>
        <Bar label={t.pick} sub={t.pickSub} />
        <ul className="sq-picks mt-4">
          {UPGRADES.map((u) => {
            const p = PICK[u], [kind, what] = p[lang];
            return (
              <li key={u} style={{ "--k": p.k } as React.CSSProperties} className={u === id ? "is-self" : ""}>
                <Link href={`/item/${u}`} className="sq-card">
                  <span className="sq-top">
                    <img src={`/items-hd/${u}.webp`} alt="" width={44} height={44} />
                    <span className="min-w-0">
                      <b className="sq-name">{name(u)}</b>
                      <small className="sq-kind">{u === id ? `${t.you} · ${kind}` : kind}</small>
                    </span>
                  </span>
                  <p className="sq-what">{what}</p>
                  <span className="sq-champs" aria-label={`${t.typical} ${p.champs.join(", ")}`}>
                    {p.champs.map((c) => <Icon key={c} kind="champion" id={c} alt={c} size={26} />)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-xs text-mute">{t.note}</p>
      </section>
    </>
  );
}

/** In the hero's right column: the gold the quest asks, step by step, the total first. */
export function QuestKeys({ id, lang, f }: { id: number; lang: Lang; f: { n: (x: number) => string } }) {
  const t = T[lang];
  // Ringed and tinted in the colour of this upgrade, the same as its card below.
  return (
    <div className="sq-keys" style={{ "--k": PICK[id]?.k ?? "#c49cff" } as React.CSSProperties}>
      <p className="sq-keys-h"><span>{t.quest}</span><b className="inline-flex items-center gap-1.5"><GoldIcon size={20} />{f.n(1200)}</b><small>{t.total}</small></p>
      <ol>
        {t.q.map(([a, b], i) => <li key={a} className={i === 2 ? "is-end" : ""}><b className="inline-flex items-center gap-1.5">{i < 2 && <GoldIcon size={13} />}{a}</b><span>{b}</span></li>)}
      </ol>
      <p className="sq-keys-how">{t.how}</p>
    </div>
  );
}
