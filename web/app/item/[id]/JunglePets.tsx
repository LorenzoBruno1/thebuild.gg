import Link from "next/link";
import { Icon } from "@/components/Icon";
import { championById } from "@/lib/dd";
import { itemText } from "@/lib/items";
import { fmt, type Lang } from "@/lib/i18n";
import { starterInfo } from "./insights";

/**
 * The three jungle companions. Every jungler buys one of them, at the same price and with the same quest: the only
 * choice is the bonus the grown companion gives. So the page compares the three side by side instead of treating each
 * as an ordinary starting item. Effects are worded from Riot's own item text (no numbers: they change between patches).
 */
export const PETS = [1101, 1102, 1103] as const;
export const isJunglePet = (id: number) => (PETS as readonly number[]).includes(id);

/** Colour (Riot's own, lightened), what the grown companion gives, who it suits. */
const PET: Record<number, { k: string; fr: [string, string, string]; en: [string, string, string] }> = {
  1101: { k: "#ff7a5c",
    fr: ["Dégâts et ralentissement", "Ta prochaine attaque ou compétence brûle la cible et la ralentit. Se recharge tout seul, et tout de suite après un grand monstre.", "Pour coller à ta cible et gagner les duels"],
    en: ["Damage and slow", "Your next attack or ability burns the target and slows it. It recharges by itself, and at once after a large monster.", "To stick to your target and win duels"] },
  1102: { k: "#5cc4ff",
    fr: ["Vitesse", "Tu gagnes de la vitesse de déplacement en entrant dans les hautes herbes, encore plus après avoir tué un grand monstre.", "Pour traverser la carte et arriver vite sur une voie"],
    en: ["Speed", "You gain move speed when you enter a brush, even more after killing a large monster.", "To cross the map and reach a lane fast"] },
  1103: { k: "#5fd97a",
    fr: ["Bouclier", "Tu reçois un bouclier dès que tu n'es plus en combat, et après chaque grand monstre.", "Pour encaisser et entrer le premier dans le combat"],
    en: ["Shield", "You get a shield whenever you are out of combat, and after each large monster.", "To take hits and walk in first"] },
};

const T = {
  fr: {
    pick: "Lequel choisir", pickSub: "les trois compagnons de jungle", you: "Cet objet", win: "de victoires", takenBy: "Surtout pris par",
    same: "Les trois coûtent le même prix, renforcent ton Châtiment et grandissent quand tu tues des monstres. Seul change le bonus que tu gagnes une fois le compagnon adulte.",
  },
  en: {
    pick: "Which one to pick", pickSub: "the three jungle companions", you: "This item", win: "win rate", takenBy: "Mostly taken by",
    same: "All three cost the same, empower your Smite and grow as you kill monsters. Only the bonus you get once the companion is fully grown changes.",
  },
};

export async function JunglePets({ id, lang, Bar }: { id: number; lang: Lang; Bar: (p: { label: string; sub?: string }) => React.ReactNode }) {
  const t = T[lang], f = fmt(lang);
  const data = await Promise.all(PETS.map((p) => starterInfo(p)));
  return (
    <section>
      <Bar label={t.pick} sub={t.pickSub} />
      <ul className="sq-picks jp-picks mt-4">
        {PETS.map((p, i) => {
          const pet = PET[p], [kind, what, why] = pet[lang], d = data[i];
          // The champions for whom this companion is the usual one, most played first. When hardly any champion takes it
          // more than half the time, fall back to those who take it the most often.
          const known = (d?.champions ?? []).filter((c) => championById(c.id));
          const usual = known.filter((c) => c.share >= 0.5).sort((a, b) => b.games - a.games);
          const fans = (usual.length >= 3 ? usual : [...known].filter((c) => c.games >= 50).sort((a, b) => b.share - a.share)).slice(0, 6);
          return (
            <li key={p} style={{ "--k": pet.k } as React.CSSProperties} className={p === id ? "is-self" : ""}>
              <Link href={`/item/${p}`} className="sq-card">
                <span className="sq-top">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/items-hd/${p}.webp`} alt="" width={56} height={56} />
                  <span className="min-w-0">
                    <b className="sq-name">{itemText(p, lang)?.name}</b>
                    <small className="sq-kind">{p === id ? `${t.you} · ${kind}` : kind}</small>
                  </span>
                  {d && <span className="jp-win"><b className={d.winRate >= 0.5 ? "text-ally" : "text-enemy"}>{f.pct(d.winRate)}</b><small>{t.win}</small></span>}
                </span>
                <b className="jp-why">{why}</b>
                <p className="sq-what">{what}</p>
                {fans.length > 0 && (
                  <span className="jp-fans">
                    <small>{t.takenBy}</small>
                    <span className="sq-champs" aria-label={fans.map((c) => championById(c.id)?.name).join(", ")}>
                      {fans.map((c) => { const ch = championById(c.id)!; return <Icon key={`${c.id}-${c.role}`} kind="champion" id={ch.id} alt={ch.name} size={30} />; })}
                    </span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-mute">{t.same}</p>
    </section>
  );
}
