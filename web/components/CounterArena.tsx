import Link from "next/link";
import { fmt, type Lang } from "@/lib/i18n";
import { splashSrc } from "@/lib/skins";

type Opp = { id: string; name: string; wr: number; g: number; k: number; d: number; a: number };

/** The field is laid out in a virtual 1000-unit width, then drawn in container units so it scales with the page. */
const W = 1000, SIDE = 52, GAP = 8, TOP = 84, BOTTOM = 22;
const FOE = [232, 135, 124], ALLY = [134, 185, 232];

/**
 * Every lane opponent as a glass bubble on one line of win rate: left of the middle, the champions that beat this one;
 * right, the ones it beats. Further from the middle, the more lopsided; bigger, the more games. Bubbles that would
 * overlap are pushed up or down (a beeswarm), the most played first so they keep the middle of their column.
 */
function layout(list: Opp[]) {
  // The scale fits most opponents (85 % of them), not the one freak sample: the rare ones beyond it sit on the edge, their number on them.
  const devs = list.map((o) => Math.abs(o.wr - 0.5)).sort((a, b) => a - b);
  const span = Math.min(0.3, Math.max(0.1, Math.ceil(devs[Math.floor(0.85 * (devs.length - 1))] * 20) / 20));
  const x = (wr: number) => SIDE + ((Math.max(-span, Math.min(span, wr - 0.5)) + span) / (2 * span)) * (W - 2 * SIDE);
  const gs = list.map((o) => o.g), lo = Math.min(...gs), hi = Math.max(...gs);
  const place = (k: number) => {
    const placed: { o: Opp; x: number; y: number; r: number }[] = [];
    for (const o of [...list].sort((a, b) => b.g - a.g)) {
      const b = { o, x: x(o.wr), y: 0, r: k * (19 + 17 * Math.sqrt((o.g - lo) / (hi - lo || 1))) };
      const clear = (y: number) => placed.every((p) => Math.hypot(p.x - b.x, p.y - y) >= p.r + b.r + GAP);
      for (let s = 0; ; s++) {
        if (clear(-s * 2)) { b.y = -s * 2; break; }
        if (clear(s * 2)) { b.y = s * 2; break; }
      }
      placed.push(b);
    }
    return placed;
  };
  // Many opponents: smaller bubbles, so the field stays about as tall as it is wide / 2.3.
  let k = Math.min(1, Math.max(0.6, Math.sqrt(26 / list.length))), placed = place(k);
  const height = (ps: typeof placed) => Math.max(...ps.map((p) => p.y + p.r)) - Math.min(...ps.map((p) => p.y - p.r));
  for (let i = 0; i < 6 && height(placed) > W / 2.3; i++) placed = place((k *= 0.92));
  const up = -Math.min(...placed.map((p) => p.y - p.r)), down = Math.max(...placed.map((p) => p.y + p.r));
  return { placed, span, x, H: TOP + up + down + BOTTOM, mid: TOP + up };
}

const T = {
  fr: { beat: (c: string) => `Battent ${c}`, beaten: (c: string) => `${c} les bat`, even: "Égal", wins: (c: string, p: string) => `${c} gagne ${p}`, games: (n: string) => `${n} parties`, open: "Voir le duel", n: (k: number) => `${k} champion${k > 1 ? "s" : ""}`, label: (c: string) => `Les adversaires de ${c} selon son taux de victoire contre eux` },
  en: { beat: (c: string) => `Beat ${c}`, beaten: (c: string) => `${c} beats them`, even: "Even", wins: (c: string, p: string) => `${c} wins ${p}`, games: (n: string) => `${n} games`, open: "Open the duel", n: (k: number) => `${k} champion${k > 1 ? "s" : ""}`, label: (c: string) => `${c}'s lane opponents by ${c}'s win rate against them` },
};

export function CounterArena({ me, list, lang, href }: { me: { id: string; name: string }; list: Opp[]; lang: Lang; href: (id: string) => string }) {
  if (list.length < 3) return null;
  const t = T[lang], f = fmt(lang);
  const { placed, span, x, H, mid } = layout(list);
  // The three hardest and three easiest wear their number, so the page reads without hovering anything.
  const marked = new Set([...list.slice(0, 3), ...list.slice(-3)].map((o) => o.id));
  const step = span <= 0.15 ? 0.05 : 0.1;
  const ticks = Array.from({ length: Math.round((2 * span) / step) + 1 }, (_, i) => 0.5 - span + i * step);
  const foes = list.filter((o) => o.wr < 0.5).length;
  const beyond = { lo: list.some((o) => o.wr < 0.5 - span), hi: list.some((o) => o.wr > 0.5 + span) };
  // Bubbles near the middle appear first, then the field opens out toward both ends.
  const order = [...placed].sort((a, b) => Math.abs(a.x - W / 2) - Math.abs(b.x - W / 2)).map((p) => p.o.id);
  const pc = (v: number) => `${(v * 100).toFixed(3)}%`;

  return (
    <section className="ca" aria-label={t.label(me.name)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img aria-hidden alt="" src={splashSrc(me.id)} className="ca-art" />
      <div className="ca-head">
        <p className="ca-side is-foe"><b>{t.beat(me.name)}</b><span>{t.n(foes)}</span></p>
        <p className="ca-side is-ally"><b>{t.beaten(me.name)}</b><span>{t.n(list.length - foes)}</span></p>
      </div>
      <div className="ca-field" style={{ aspectRatio: `${W} / ${H}` }}>
        <span aria-hidden className="ca-beam" />
        {/* The referee: the mascot in its bubble, on the line where the lane is even. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img aria-hidden alt="" src="/mascot/poussin-bulle-256.webp" className="ca-chick" style={{ top: pc((TOP - 40) / H) }} />
        <ol>
          {placed.map((b) => {
            const dev = Math.min(1, Math.abs(b.o.wr - 0.5) / span), rgb = b.o.wr < 0.5 ? FOE : ALLY;
            const glow = `rgb(${rgb.join(" ")} / ${(0.12 + 0.6 * dev).toFixed(2)})`;
            return (
              <li key={b.o.id} className="ca-b" style={{
                left: pc(b.x / W), top: pc((mid + b.y) / H),
                "--d": `${((2 * b.r) / W) * 100}cqw`, "--dx": `${((W / 2 - b.x) / W) * 100}cqw`, "--i": order.indexOf(b.o.id),
                "--t": `${6 + (order.indexOf(b.o.id) % 5) * 0.9}s`, "--glow": glow, "--ring": `rgb(${rgb.join(" ")} / ${(0.25 + 0.6 * dev).toFixed(2)})`,
              } as React.CSSProperties}>
                <Link href={href(b.o.id)} className="ca-float" aria-label={`${b.o.name} · ${t.wins(me.name, f.pct(b.o.wr))} · ${t.games(f.n(b.o.g))}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <span className="ca-orb orb"><img src={`/dd/champion/${b.o.id}.webp`} alt="" /></span>
                  {marked.has(b.o.id) && <span className={`ca-pct ${b.o.wr < 0.5 ? "is-foe" : "is-ally"}`}>{f.pct(b.o.wr, 0)}</span>}
                </Link>
                <span aria-hidden className="ca-tip">
                  <b>{b.o.name}</b>
                  <span className={b.o.wr < 0.5 ? "ink-loss" : "ink-win"}>{t.wins(me.name, f.pct(b.o.wr))}</span>
                  <span>{t.games(f.n(b.o.g))} · KDA {b.o.k} / {b.o.d} / {b.o.a}</span>
                  <i>{t.open} →</i>
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      {/* The scale: red where the opponents win, blue where this champion does, the middle line at 50 %. */}
      <div aria-hidden className="ca-axis">
        <span className="ca-bar" />
        {ticks.map((v, i) => (
          <span key={v} className={`ca-tick ${Math.abs(v - 0.5) < 1e-6 ? "is-mid" : ""}`} style={{ left: pc(x(v) / W) }}>
            {Math.abs(v - 0.5) < 1e-6 ? t.even : `${i === 0 && beyond.lo ? "≤ " : i === ticks.length - 1 && beyond.hi ? "≥ " : ""}${f.pct(v, 0)}`}
          </span>
        ))}
      </div>
    </section>
  );
}
