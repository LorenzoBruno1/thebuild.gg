"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

type Champ = { id: string; name: string };
/** "{q}" and "{c}" are replaced by the query and the champion name (functions cannot cross to a client component). */
type Labels = { title: string; pick: string; search: string; none: string; remove: string; close: string; vs: string; suggest: string; /** "{n}" is replaced by the number of games. */ games: string };
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");

/**
 * The matchup line of a champion page, centred: the champion, VS, and a "?" tile. The tile opens the whole
 * champion list with a search field; picking one is a plain navigation (the server recomputes the page for
 * that matchup). One opponent only: the whole enemy team is analysed on the live game page.
 */
export function MatchupPicker({ me, enemies, champions, suggestions = [], hrefTemplate, labels }: {
  /** The matchups we have analysed the most games of, most games first: offered as shortcuts. */
  suggestions?: (Champ & { games: string })[];
  me: Champ; enemies: (Champ & { removeHref: string })[]; champions: Champ[];
  /** Link that adds a champion: "{id}" is replaced by its id. */
  hrefTemplate: string; labels: Labels;
}) {
  const router = useRouter();
  const dlg = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const foe = enemies[0];
  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (open && !d.open) { d.showModal(); input.current?.focus(); }
    if (!open && d.open) d.close();
  }, [open]);
  const taken = useMemo(() => new Set([me.id, ...enemies.map((e) => e.id)]), [me.id, enemies]);
  const shown = useMemo(() => {
    const k = norm(q);
    const pool = champions.filter((c) => !taken.has(c.id));
    if (!k) return pool;
    // Names that start with the query first, then the ones that contain it.
    return [...pool.filter((c) => norm(c.name).startsWith(k)), ...pool.filter((c) => !norm(c.name).startsWith(k) && (norm(c.name).includes(k) || norm(c.id).includes(k)))];
  }, [q, champions, taken]);
  const hrefOf = (id: string) => hrefTemplate.replace("{id}", id);
  const close = () => { setOpen(false); setQ(""); };
  const face = (c: Champ, size: number) => (
    // eslint-disable-next-line @next/next/no-img-element
    <span className="pt mu-face" style={{ width: size, height: size }}><img src={`/dd/champion/${c.id}.webp`} alt="" width={size} height={size} /></span>
  );

  return (
    <section id="comp" className="card mu scroll-mt-20">
      <h2 className="cap text-[11px] font-bold tracking-wider text-label">{labels.title}</h2>
      <div className="mu-duel">
        <div className="mu-side is-me"><b>{me.name}</b>{face(me, 44)}</div>
        <span className="mu-vs" aria-hidden>{labels.vs}</span>
        <div className="mu-side">
          {foe ? (
            <>
              <Link href={foe.removeHref} scroll={false} className="mu-foe" aria-label={labels.remove.replace("{c}", foe.name)} title={labels.remove.replace("{c}", foe.name)}>
                {face(foe, 44)}<i aria-hidden>×</i>
              </Link>
              <b>{foe.name}</b>
            </>
          ) : (
            <button type="button" className="mu-ask" onClick={() => setOpen(true)}>
              <span className="mu-q" aria-hidden>?</span>
              <span>{labels.pick}</span>
            </button>
          )}
        </div>
      </div>

      {/* No opponent yet: the matchups we know best, one click away. Anything else goes through the "?" tile. */}
      {!foe && suggestions.length > 0 && (
        <div className="mu-sugg">
          <span className="text-mute">{labels.suggest}</span>
          <ul>
            {suggestions.map((c) => (
              <li key={c.id}>
                <Link href={hrefOf(c.id)} scroll={false} className="mu-chip" title={labels.games.replace("{n}", c.games)}>
                  <span className="mu-pair">{face(me, 26)}{face(c, 26)}</span>
                  <span><b>{me.name} <em>{labels.vs.toLowerCase()}</em> {c.name}</b><small>{labels.games.replace("{n}", c.games)}</small></span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <dialog ref={dlg} className="mu-dlg" onClose={close} onClick={(e) => { if (e.target === dlg.current) close(); }}>
        {open && (
          <>
            <div className="mu-dlg-head">
              <div className="mu-search">
                <svg aria-hidden viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="7" cy="7" r="4.5" /><path d="m10.500 10.500 3 3" /></svg>
                <input ref={input} type="search" value={q} placeholder={labels.search} autoComplete="off" spellCheck={false}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && shown[0] && q) { e.preventDefault(); router.push(hrefOf(shown[0].id), { scroll: false }); close(); } }} />
              </div>
              <button type="button" onClick={close} aria-label={labels.close} className="mu-x">
                <svg aria-hidden viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m3.500 3.500 9 9M12.500 3.500l-9 9" /></svg>
              </button>
            </div>
            {shown.length === 0 ? (
              <p className="py-10 text-center text-sm text-mute">{labels.none.replace("{q}", q)}</p>
            ) : (
              <ul className="mu-grid">
                {shown.map((c) => (
                  <li key={c.id}>
                    <Link href={hrefOf(c.id)} scroll={false} onClick={close} className="mu-tile">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <span className="pt"><img src={`/dd/champion/${c.id}.webp`} alt="" width={48} height={48} loading="lazy" decoding="async" /></span>
                      <span>{c.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </dialog>
    </section>
  );
}
