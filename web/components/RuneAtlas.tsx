import Link from "next/link";
import { Icon } from "@/components/Icon";
import { RuneChampSearch } from "@/components/RuneChampSearch";
import { allChampions, championById, rune } from "@/lib/dd";
import { COMMON, fmt, type Lang } from "@/lib/i18n";
import { TREES, rowsOf, runeData, runeInfo, useOf } from "@/lib/runeAtlas";
import { riotPatch } from "@/lib/seo";

// The five tree emblems are 32 px pictures at Riot: drawn from the client's vector shapes instead (public/rune-trees), sharp at any size.
const hd = (id: number) => (id >= 8000 && id <= 8400 && id % 100 === 0 ? `/rune-trees/${id}.svg` : `/dd/rune-hd/${id}.webp`);
/** A rune text with its figures set in bold, in the tree's colour: "3 - 12", "+2.5%", "75%", "4 sec". */
const NUM = /(\+?\d+(?:[.,]\d+)?(?:\s?[-–]\s?\d+(?:[.,]\d+)?)?\s?%?(?:\s?sec\b)?)/g;
const figures = (text: string) => text.split(NUM).map((part, i) => (i % 2 ? <b key={i} className="rn-num">{part}</b> : part));

/**
 * A rune text as paragraphs, except a short heading ("Durée :") followed by short "label : value" lines,
 * which become one row of facts instead of a stack of one-word lines.
 */
type Facts = { title: string; facts: [string, string][] };
function blocks(text: string): (string | Facts)[] {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const fact = (l: string) => (l.length <= 44 ? l.match(/^(.+?)\s?:\s?(.+?)\.?$/) : null);
  const out: (string | Facts)[] = [];
  for (let i = 0; i < lines.length; i++) {
    const head = lines[i].length <= 24 ? lines[i].match(/^(.+?)\s?:$/) : null;
    const facts: [string, string][] = [];
    if (head) for (let j = i + 1, m; j < lines.length && (m = fact(lines[j])); j++) facts.push([m[1], m[2]]);
    if (head && facts.length >= 2) { out.push({ title: head[1], facts }); i += facts.length; } else out.push(lines[i]);
  }
  return out;
}

/**
 * The rune pages' body: the five trees laid out side by side (every rune is a link), then a close-up of one rune:
 * what it does in Riot's full words, how often it is taken, the other choices of its row and the champions who take it most.
 */
export function RuneAtlas({ id, lang }: { id: number; lang: Lang }) {
  const fr = lang === "fr";
  const { pct, n } = fmt(lang);
  const r = runeInfo(id, lang), u = useOf(id);
  const roleName = COMMON[lang].roles;
  const rowLabel = (row: number) => row === 0 ? (fr ? "Rune clé" : "Keystone") : fr ? `Rangée ${row}` : `Row ${row}`;
  const mates = r.mates.map((m) => ({ id: m, name: rune(m, lang)?.name ?? "", share: useOf(m).share, wr: useOf(m).wr }));
  const mateMax = Math.max(...mates.map((m) => m.share), 0.0001);
  const byMax = Math.max(...u.by.map((b) => b.share), 0.0001);

  return (
    <div className="rn" style={{ ["--rn" as string]: r.tree.color }}>
      <header className="rn-top">
        <h1>{fr ? "Runes" : "Runes"}</h1>
        <p>{fr ? `Les 62 runes, arbre par arbre. Clique sur une rune pour voir ce qu'elle fait et qui la prend · patch ${riotPatch(runeData.patch)}, nos parties high-elo.` : `All 62 runes, tree by tree. Click a rune to see what it does and who takes it · patch ${riotPatch(runeData.patch)}, our high-elo games.`}</p>
      </header>

      <nav className="rn-atlas" aria-label={fr ? "Toutes les runes" : "All runes"}>
        {TREES.map((t) => (
          <section key={t.id} className={`rn-tree ${t.id === r.tree.id ? "is-on" : ""}`} style={{ ["--rn" as string]: t.color }}>
            <Link href={`/rune/${t.id}`} scroll={false} className="rn-tree-head">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={hd(t.id)} alt="" width={26} height={26} />
              <span><b>{rune(t.id, lang)?.name}</b><small>{t.pitch[lang]}</small></span>
            </Link>
            {rowsOf(t.id).map((row, i) => (
              <div key={i} className={`rn-row ${i === 0 ? "is-key" : ""}`}>
                {row.map((rid) => {
                  const name = rune(rid, lang)?.name ?? "";
                  return (
                    <Link key={rid} href={`/rune/${rid}`} scroll={false} title={name} aria-label={name} aria-current={rid === id ? "page" : undefined} className="rn-dot">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={hd(rid)} alt="" width={i === 0 ? 46 : 34} height={i === 0 ? 46 : 34} loading="lazy" />
                    </Link>
                  );
                })}
              </div>
            ))}
          </section>
        ))}
      </nav>

      <article className={`rn-focus ${r.row === 0 ? "is-key" : ""}`}>
        <div className="rn-hero">
          <div className="rn-medal" aria-hidden>
            <i /><i /><i />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={hd(id)} alt="" width={r.row === 0 ? 168 : 112} height={r.row === 0 ? 168 : 112} />
          </div>
          <div className="rn-text">
            <div className="rn-head">
            <p className="rn-kicker">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={hd(r.tree.id)} alt="" width={18} height={18} />
              {r.treeName} · {rowLabel(r.row)}
            </p>
            <h2>{r.name}</h2>
            {r.short && <p className="rn-short">{r.short}</p>}
            </div>
            {r.long !== r.short && (
              <div className="rn-long">
                {blocks(r.long).map((b, i) => typeof b === "string" ? <p key={i}>{figures(b)}</p> : (
                  <dl key={i} className="rn-facts">
                    <dt>{b.title}</dt>
                    {b.facts.map(([label, value]) => <dd key={label}><span>{label}</span><b className="rn-num">{value}</b></dd>)}
                  </dl>
                ))}
              </div>
            )}
          </div>
        </div>

        <dl className="rn-stats">
          <div><dt>{fr ? "Prise dans" : "Taken in"}</dt><dd>{pct(u.share)}</dd><small>{fr ? `des parties · ${n(u.games)} fois` : `of games · ${n(u.games)} times`}</small></div>
          <div><dt>{fr ? "Victoires avec" : "Win rate with"}</dt><dd className={u.wr >= 0.51 ? "is-good" : u.wr < 0.49 ? "is-bad" : ""}>{pct(u.wr)}</dd><small>{fr ? "tous champions confondus" : "all champions together"}</small></div>
          <div><dt>{fr ? "Habituelle sur" : "A habit on"}</dt><dd>{u.users}</dd><small>{fr ? "champions et rôles" : "champions and roles"}</small></div>
        </dl>

        <section className="rn-mates">
          <h3>{r.row === 0 ? (fr ? `Les runes clés de ${r.treeName}` : `${r.treeName}'s keystones`) : fr ? "Le choix de cette rangée" : "This row's choice"}<small>{fr ? "une seule par page de runes" : "only one per rune page"}</small></h3>
          <p className="rn-legend"><span>{fr ? "part des parties" : "share of games"}</span><span>{fr ? "victoires" : "win rate"}</span></p>
          <ul>
            {mates.map((m) => (
              <li key={m.id} className={m.id === id ? "is-on" : ""}>
                <Link href={`/rune/${m.id}`} scroll={false}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={hd(m.id)} alt="" width={36} height={36} loading="lazy" />
                  <span className="rn-mate-name">{m.name}</span>
                  <span className="rn-bar" aria-hidden><i style={{ width: `${Math.max(2, (m.share / mateMax) * 100)}%` }} /></span>
                  <b>{pct(m.share)}</b>
                  <em className={m.wr >= 0.51 ? "is-good" : m.wr < 0.49 ? "is-bad" : ""}>{pct(m.wr)}</em>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="rn-users">
          <h3>{fr ? "Utilisée par" : "Used by"}<small>{fr ? `part de leurs parties avec cette rune · ${runeData.minRole} parties minimum au rôle` : `share of their games with this rune · ${runeData.minRole}+ games in the role`}</small></h3>
          {u.by.length === 0 ? <p className="rn-none">{fr ? "Aucun champion ne la prend assez souvent dans nos parties." : "No champion takes it often enough in our games."}</p> : (
            <ol>
              {u.by.map((b) => {
                const c = championById(b.champ);
                return c && (
                  <li key={`${b.champ}-${b.role}`}>
                    <Link href={`/runes/${c.id}?role=${b.role.toLowerCase()}`} title={fr ? `Runes de ${c.name}` : `${c.name} runes`}>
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

      <RuneChampSearch fr={fr} champions={allChampions().map((c) => ({ id: c.id, name: c.name }))} />
    </div>
  );
}
