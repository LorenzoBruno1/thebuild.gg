"use client";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { moveTo, type LaneState } from "@/lib/adapt";

export type CoachItem = { id: number; name: string; gold: number; parts: { id: number; name: string; gold: number }[] };
/** One "this happens, so do that" line. `so`: the item it brings in (none: the build stays). */
export type CoachNote = { cause: string; so?: number; tail?: string; why: string; /** The reason without the description of one enemy: used when the line answers several. */ plain?: string };
export type CoachFoe = { id: string; name: string; notes: CoachNote[]; items: number[]; boots?: number };
export type CoachLabels = {
  ask: string; states: Record<LaneState, string>; who: string; nobody: string; so: string;
  /** "{n}" is replaced by the names. */ fedOne: string; fedMany: string; and: string; /** Said of an answer that is not the very next purchase. */ after: string;
  now: string; nowBuy: string; done: string; then: string; here: string; boots: string; gold: string;
  clock: string; /** "{m}" is replaced by the minute. */ ready: string; instead: string; already: string; total: string; order: string; finish: string;
};

const STATES: LaneState[] = ["behind", "even", "ahead"];
const icon = (kind: string, id: string | number) => `/dd/${kind}/${id}.webp`;

/**
 * The build that follows the game. The player says, in one click each, how the lane goes and which enemy is taking over;
 * (several can be chosen: top and mid, say); the build reorders itself and says why. The game clock tells which item is being bought now; a click on an item corrects it.
 * Every build and sentence is prepared on the server: this only chooses between them.
 */
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
/** Outside a live game nobody is known on the other side: the reader adds the enemies themselves. "{q}" and "{c}" are replaced by the query and the champion's name. */
export type CoachPick = { added: string[]; champions: { id: string; name: string }[]; labels: { add: string; hint: string; search: string; none: string; close: string; remove: string } };

export function BuildCoach({ start, pace, items, boots, builds, foes, t, starter, pick }: {
  pick?: CoachPick;
  /** The starting items, shown before the first slot ([item id, how many]) with their win rate; two sets when either start works. */
  starter?: { label: string; or: string; win: string; options: { items: [number, number][]; winRate: string; good: boolean }[] };
  /** Game start (epoch ms) on a live game. */
  start?: number; pace: number[]; items: Record<number, CoachItem>; boots?: number;
  builds: Record<LaneState, { slots: number[]; notes: CoachNote[] }>; foes: CoachFoe[]; t: CoachLabels;
}) {
  const [state, setState] = useState<LaneState>("even");
  const [fed, setFed] = useState<string[]>([]);
  // The enemy picker: a champion list with a search field; the choice goes in the address (?team=), the server prepares that enemy's answers.
  const router = useRouter();
  const dlg = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const shown = useMemo(() => {
    if (!pick) return [];
    const k = norm(q), pool = pick.champions.filter((c) => !foes.some((f) => f.id === c.id));
    return k ? [...pool.filter((c) => norm(c.name).startsWith(k)), ...pool.filter((c) => !norm(c.name).startsWith(k) && norm(c.name).includes(k))] : pool;
  }, [q, pick, foes]);
  const close = () => { setOpen(false); setQ(""); };
  const setTeam = (ids: string[]) => {
    const u = new URL(window.location.href);
    if (ids.length) u.searchParams.set("team", ids.join(",")); else u.searchParams.delete("team");
    router.push(`${u.pathname}${u.search.replace(/%2C/g, ",")}`, { scroll: false });
  };
  const addFoe = (id: string) => { close(); setFed((f) => (f.includes(id) ? f : [...f, id])); setTeam([...(pick?.added ?? []), id]); };
  const dropFoe = (id: string) => { setFed((f) => f.filter((x) => x !== id)); setTeam((pick?.added ?? []).filter((x) => x !== id)); };
  const [here, setHere] = useState<number | null>(null);
  // The clock starts after the page is in the browser: the server does not know the reader's time.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!start) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [start]);

  const secs = start && now ? Math.max(0, Math.floor((now - start) / 1000)) : null;
  const base = builds[state];
  const last = base.slots.length - 1;
  const at = Math.min(last, here ?? (secs === null ? 0 : pace.filter((m) => m * 60 <= secs).length));
  // The enemies taking over, in the order they were chosen. Their answers are pooled: the same item asked for twice is bought once.
  const threats = fed.flatMap((id) => foes.filter((f) => f.id === id));
  const names = (fs: CoachFoe[]) => fs.map((f) => f.name).join(fs.length > 2 ? ", " : ` ${t.and} `);
  const cause = (fs: CoachFoe[]) => (fs.length > 1 ? t.fedMany : t.fedOne).replace("{n}", names(fs));
  // At most three answers enter the build, so its first item and part of its core always stay.
  const wanted = [...new Set(threats.flatMap((f) => f.items))].slice(0, 3);
  // Boots: the pair most of the chosen enemies call for; a tie goes to the first one chosen.
  const votes = new Map<number, number>();
  for (const f of threats) if (f.boots !== undefined) votes.set(f.boots, (votes.get(f.boots) ?? 0) + 1);
  const asked = [...votes].sort((x, y) => y[1] - x[1])[0]?.[0];
  // An answer to a fed enemy is the next purchase; one already bought stays where it is.
  let slots = base.slots;
  const put = Math.max(1, at);
  for (const id of [...wanted].reverse()) if (!slots.slice(0, at).includes(id)) slots = moveTo(slots, id, put);
  const fresh = new Map<number, "foe" | "lane">();
  for (const n of base.notes) if (n.so) fresh.set(n.so, "lane");
  for (const id of wanted) if (!base.slots.slice(0, at).includes(id)) fresh.set(id, "foe");
  const feet = asked ?? boots;
  const cur = items[slots[at]];
  // What is left to pay once every part is bought.
  const rest = cur.gold - cur.parts.reduce((g, p) => g + p.gold, 0);
  // One line per purchase, naming every enemy it answers; an enemy with no answer keeps its own line.
  const lines: (CoachNote & { tone: string })[] = [];
  for (const id of [...wanted, ...(asked !== undefined ? [asked] : [])]) {
    const by = threats.filter((f) => f.notes.some((n) => n.so === id));
    const n = by[0]?.notes.find((x) => x.so === id);
    if (n) lines.push({ ...n, cause: cause(by), why: by.length > 1 ? n.plain ?? n.why : n.why, tail: wanted.indexOf(id) > 0 ? t.after : n.tail, tone: "foe" });
  }
  const idle = threats.filter((f) => f.notes.every((n) => n.so === undefined));
  if (idle.length) lines.push({ cause: cause(idle), why: idle[0].notes[0]?.why ?? "", tone: "foe" });
  const notes = [...base.notes.map((n) => ({ ...n, tone: state as string })), ...lines];

  return (
    <div className="bc" data-state={state}>
      <div className="bc-ask">
        <fieldset className="bc-q">
          <legend>{t.ask}</legend>
          <div className="bc-seg">
            {STATES.map((s) => (
              <button key={s} type="button" className={`bc-opt is-${s}`} aria-pressed={state === s} onClick={() => setState(s)}>{t.states[s]}</button>
            ))}
          </div>
        </fieldset>
        {(foes.length > 0 || pick) && (
          <fieldset className="bc-q">
            <legend>{t.who}</legend>
            <div className="bc-foes">
              {foes.map((f) => (
                <button key={f.id} type="button" className="bc-foe" aria-pressed={fed.includes(f.id)} aria-label={f.name} title={f.name} onClick={() => setFed(fed.includes(f.id) ? fed.filter((x) => x !== f.id) : [...fed, f.id])}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={icon("champion", f.id)} alt="" width={40} height={40} />
                  {pick?.added.includes(f.id) && (
                    <i role="button" tabIndex={0} className="bc-foe-x" aria-label={pick.labels.remove.replace("{c}", f.name)} title={pick.labels.remove.replace("{c}", f.name)}
                      onClick={(e) => { e.stopPropagation(); dropFoe(f.id); }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); dropFoe(f.id); } }}>×</i>
                  )}
                </button>
              ))}
              {pick && foes.length < 5 && (
                <button type="button" className="bc-foe-add" aria-label={pick.labels.add} title={pick.labels.add} onClick={() => setOpen(true)}><svg aria-hidden viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M8 3v10M3 8h10" /></svg></button>
              )}
              <span className={`bc-foe-name ${threats.length ? "is-on" : ""}`}>{threats.length ? names(threats) : pick && foes.length < 2 ? pick.labels.hint : t.nobody}</span>
            </div>
            {pick && (
              <dialog ref={dlg} className="mu-dlg" onClose={close} onClick={(e) => { if (e.target === dlg.current) close(); }}>
                {open && (
                  <>
                    <div className="mu-dlg-head">
                      <div className="mu-search">
                        <svg aria-hidden viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="7" cy="7" r="4.5" /><path d="m10.500 10.500 3 3" /></svg>
                        <input autoFocus type="search" value={q} placeholder={pick.labels.search} autoComplete="off" spellCheck={false}
                          onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && shown[0] && q) { e.preventDefault(); addFoe(shown[0].id); } }} />
                      </div>
                      <button type="button" onClick={close} aria-label={pick.labels.close} className="mu-x">
                        <svg aria-hidden viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m3.500 3.500 9 9M12.500 3.500l-9 9" /></svg>
                      </button>
                    </div>
                    {shown.length === 0 ? <p className="py-10 text-center text-sm text-mute">{pick.labels.none.replace("{q}", q)}</p> : (
                      <ul className="mu-grid">
                        {shown.map((c) => (
                          <li key={c.id}>
                            <button type="button" onClick={() => addFoe(c.id)} className="mu-tile">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <span className="pt"><img src={icon("champion", c.id)} alt="" width={48} height={48} loading="lazy" decoding="async" /></span>
                              <span>{c.name}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </dialog>
            )}
          </fieldset>
        )}
        {secs !== null && (
          <p className="bc-clock"><span>{t.clock}</span><time suppressHydrationWarning>{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}</time></p>
        )}
      </div>

      <ol className="bc-row">
        {starter && (
          <li className={`bc-item is-start ${starter.options.length > 1 ? "is-two" : ""}`}>
            <span className="bc-when">{starter.label}</span>
            {starter.options.map((o, i) => (
              <Fragment key={i}>
                {i > 0 && <span className="bc-or">{starter.or}</span>}
                {/* One starting set: its items over its win rate (a box of its own only on phones, globals.css). */}
                <span className="bc-sopt">
                  <span className="bc-ic">
                    {o.items.map(([id, k]) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <span key={id} className="bc-start"><img src={icon("item", id)} alt={items[id]?.name ?? ""} title={items[id]?.name} width={36} height={36} />{k > 1 && <em>{k}</em>}</span>
                    ))}
                  </span>
                  <span className="bc-wr"><b className={o.good ? "text-ally" : "text-enemy"}>{o.winRate}</b> {starter.win}</span>
                </span>
              </Fragment>
            ))}
          </li>
        )}
        {slots.map((id, i) => {
          const it = items[id], tag = fresh.get(id);
          return (
            <li key={id} className={`bc-item ${i < at ? "is-done" : i === at ? "is-now" : ""} ${tag ? `is-new is-${tag}` : ""}`}>
              <button type="button" onClick={() => setHere(i)} aria-label={`${it.name} · ${t.here}`} title={t.here}>
                <span className="bc-when">{i < at ? t.done : i === at ? t.now : t.ready.replace("{m}", String(Math.round(pace[i] ?? (pace.at(-1) ?? 10) + 6 * (i - pace.length + 1))))}</span>
                <span className="bc-ic">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={icon("item", id)} alt="" width={64} height={64} />
                  <b aria-hidden>{i + 1}</b>
                </span>
                <span className="bc-name">{it.name}</span>
              </button>
            </li>
          );
        })}
        {feet !== undefined && items[feet] && (
          <li className={`bc-item is-boots ${asked !== undefined && asked !== boots ? "is-new is-foe" : ""}`}>
            <span className="bc-when">{t.boots}</span>
            <span className="bc-ic">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={icon("item", feet)} alt="" width={64} height={64} />
            </span>
            <span className="bc-name">{items[feet].name}</span>
          </li>
        )}
      </ol>

      {/* Always the wide shop block (parts side by side); the explanations sit under it, never beside it. */}
      <div className="bc-foot is-solo">
        {/* What to do at the shop right now: the item being built, its parts in buying order. */}
        <div className="bc-buy">
          <p className="bc-cap">{t.nowBuy}</p>
          <div className="bc-goal">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={icon("item", cur.id)} alt="" width={44} height={44} />
            <p>
              <span className="bc-buy-name">{cur.name}</span>
              <span className="bc-total"><b>{cur.gold}</b> {t.gold}{cur.parts.length > 0 && ` ${t.total}`}</span>
            </p>
          </div>
          {cur.parts.length > 0 && (
            <>
              <p className="bc-order">{t.order}</p>
              <ol className="bc-parts">
                {cur.parts.map((p, k) => (
                  <li key={`${p.id}-${k}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={icon("item", p.id)} alt="" width={26} height={26} />
                    <span>{p.name}</span>
                    <em>{p.gold}</em>
                  </li>
                ))}
                {rest > 0 && <li className="is-rest"><span>{t.finish}</span><em>{rest}</em></li>}
              </ol>
            </>
          )}
        </div>
        {notes.length > 0 && (
        <ul className="bc-notes" aria-live="polite">
          {notes.map((n, i) => {
            const bought = n.so !== undefined && n.tone === "foe" && base.slots.slice(0, at).includes(n.so);
            return (
              <li key={`${n.tone}-${i}`} className={`bc-note is-${n.tone}`}>
                <p>
                  {n.cause}
                  {n.so !== undefined && <>, <span className="bc-so">{t.so}</span> <b>{items[n.so]?.name}</b>{n.tail ? ` ${n.tail}` : ""}{bought ? ` (${t.already})` : ""}</>}
                </p>
                <p className="bc-why">{n.why}</p>
              </li>
            );
          })}
        </ul>
        )}
      </div>
    </div>
  );
}
