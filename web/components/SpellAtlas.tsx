import Link from "next/link";
import { Icon } from "@/components/Icon";
import { championById } from "@/lib/dd";
import { COMMON, fmt, type Lang } from "@/lib/i18n";
import { riotPatch } from "@/lib/seo";
import { SPELL_IDS, spellData, spellInfo } from "@/lib/spellAtlas";

/**
 * The summoner spell pages' body, in the manner of the rune pages: the nine spells on one line (each a link),
 * then a close-up of one: what it does, how often it is taken, the spell it is paired with and the champions who take it most.
 */
export function SpellAtlas({ id, lang }: { id: number; lang: Lang }) {
  const fr = lang === "fr";
  const { pct, n } = fmt(lang);
  const s = spellInfo(id, lang);
  const all = SPELL_IDS.map((x) => spellInfo(x, lang));
  const roleName = COMMON[lang].roles;
  const mates = s.mates.map((m) => ({ ...m, info: all.find((x) => x.id === m.id) })).filter((m) => m.info && m.share >= 0.005);
  const byMax = Math.max(...s.by.map((b) => b.share), 0.0001);
  const img = (icon: string, size: number) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/dd/spell/${icon}.webp`} alt="" width={size} height={size} />
  );

  return (
    <div className="rn spl" style={{ ["--rn" as string]: s.color }}>
      <header className="rn-top">
        <h1>{fr ? "Sorts d'invocateur" : "Summoner spells"}</h1>
        <p>{fr ? `Les ${all.length} sorts de la Faille. Clique sur un sort pour voir ce qu'il fait et qui le joue · patch ${riotPatch(spellData.patch)}, nos parties high-elo.` : `The ${all.length} spells of Summoner's Rift. Click a spell to see what it does and who plays it · patch ${riotPatch(spellData.patch)}, our high-elo games.`}</p>
      </header>

      <nav className="sp-row" aria-label={fr ? "Tous les sorts" : "All spells"}>
        {all.map((x) => (
          <Link key={x.id} href={`/spell/${x.slug}`} scroll={false} aria-current={x.id === id ? "page" : undefined} style={{ ["--rn" as string]: x.color }}>
            {img(x.icon, 52)}
            <b>{x.name}</b>
            <small>{pct(x.share, 0)}</small>
          </Link>
        ))}
      </nav>

      <article className="rn-focus is-key">
        <div className="rn-hero">
          <div className="rn-medal sp-medal" aria-hidden><i /><i /><i />{img(s.icon, 104)}</div>
          <div className="rn-text">
            <div className="rn-head">
              <p className="rn-kicker">{fr ? "Sort d'invocateur" : "Summoner spell"}</p>
              <h2>{s.name}</h2>
            </div>
            <div className="rn-long"><p className="sp-desc">{s.desc}</p></div>
          </div>
        </div>

        <dl className="rn-stats">
          <div><dt>{fr ? "Pris dans" : "Taken in"}</dt><dd>{pct(s.share)}</dd><small>{fr ? "des parties, au moins" : "of games, at least"}</small></div>
          <div><dt>{fr ? "Victoires avec" : "Wins with"}</dt><dd className={s.wr >= 0.51 ? "is-good" : s.wr < 0.49 ? "is-bad" : ""}>{pct(s.wr)}</dd><small>{fr ? "tous champions confondus" : "all champions together"}</small></div>
          <div><dt>{fr ? "Délai" : "Cooldown"}</dt><dd>{s.cd} <span className="sp-unit">s</span></dd><small>{fr ? "de récupération" : "between uses"}</small></div>
        </dl>

        <section className="rn-mates">
          <h3>{fr ? "Pris avec" : "Taken with"}<small>{fr ? `l'autre sort des joueurs qui prennent ${s.name}` : `the other spell of players who take ${s.name}`}</small></h3>
          <p className="rn-legend"><span>{fr ? "part des parties" : "share of games"}</span></p>
          <ul>
            {mates.map((m) => (
              <li key={m.id}>
                <Link href={`/spell/${m.info!.slug}`} scroll={false} className="sp-mate">
                  {img(m.info!.icon, 36)}
                  <span>{m.info!.name}</span>
                  <span className="rn-bar" aria-hidden><i style={{ width: `${Math.max(3, (m.share / (mates[0]?.share || 1)) * 100)}%` }} /></span>
                  <b>{pct(m.share, 0)}</b>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="rn-users">
          <h3>{fr ? "Joué par" : "Played by"}<small>{fr ? `part de leurs parties avec ce sort · ${n(spellData.minRole)} parties minimum au rôle` : `share of their games with this spell · ${n(spellData.minRole)}+ games in the role`}</small></h3>
          {s.by.length === 0 ? <p className="rn-none">{fr ? "Aucun champion ne le prend assez souvent dans nos parties." : "No champion takes it often enough in our games."}</p> : (
            <ol>
              {s.by.map((b) => {
                const c = championById(b.champ);
                return c && (
                  <li key={`${b.champ}-${b.role}`}>
                    <Link href={`/runes/${c.id}?role=${b.role.toLowerCase()}`} title={fr ? `Runes et sorts de ${c.name}` : `${c.name} runes and spells`}>
                      <Icon kind="champion" id={c.id} alt="" size={52} className="rounded-xl" />
                      <span className="rn-user-name">
                        <b>{c.name}</b>
                        <span>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={`/dd/position/${b.role}.svg`} alt="" width={11} height={11} />
                          {roleName[b.role]}
                        </span>
                      </span>
                      <span className="rn-user-num"><b>{pct(b.share, 0)}</b><em className={b.wr >= 0.51 ? "is-good" : b.wr < 0.49 ? "is-bad" : ""}>{pct(b.wr)} {fr ? "vict." : "wins"}</em></span>
                      <span className="rn-bar" aria-hidden><i style={{ width: `${Math.max(3, (b.share / byMax) * 100)}%` }} /></span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </article>
    </div>
  );
}
