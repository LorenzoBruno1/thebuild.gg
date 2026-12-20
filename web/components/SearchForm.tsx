"use client";
import { ViewTransition, useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { REGIONS, parseRiotId, riotIdSlug } from "@/lib/regions";
import { dict } from "@/lib/i18n";
import { useLang } from "./LangProvider";

const T = dict(
  {
    server: "Server", players: "Players, champions and items", loading: "Loading", lockIn: "Search", go: "Go", champion: "Champion", item: "Item",
    open: "Search", close: "Close the search",
    placeholder: "Riot ID, champion or item",
    error: "Type a champion or item name, or your full Riot ID: name, #, then tag. Example: Faker#KR1",
  },
  {
    fr: {
      server: "Serveur", players: "Joueurs, champions et objets", loading: "Chargement", lockIn: "Rechercher", go: "OK", champion: "Champion", item: "Objet",
      open: "Rechercher", close: "Fermer la recherche",
      placeholder: "Riot ID, champion ou objet",
      error: "Tape un nom de champion ou d'objet, ou ton Riot ID complet : nom, #, puis tag. Exemple : Faker#KR1",
    },
  },
);

const KEY = "pb-region";
const RECENT = "tb-recent";

type Champ = { id: string; name: string };
type Player = { name: string; tag: string; region?: string; tier?: string; division?: string; lp?: number; icon?: string; recent?: boolean };

const norm = (s: string) => s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().trim();
/** Champion names ignore spaces and apostrophes too: "kha", "khazix" and "kha'zix" all find Kha'Zix. */
const cnorm = (s: string) => norm(s).replace(/[^a-z0-9]/g, "").replace(/ph/g, "f"); // "malf" finds Malphite
let champCache: Promise<Champ[]> | null = null;
const loadChamps = () => (champCache ??= fetch("/api/champions").then((r) => (r.ok ? r.json() : [])).catch(() => { champCache = null; return []; }));
type GameItem = { id: number; fr: string; en: string };
let itemCache: Promise<GameItem[]> | null = null;
const loadItems = () => (itemCache ??= fetch("/api/items").then((r) => (r.ok ? r.json() : [])).catch(() => { itemCache = null; return []; }));
const same = (a: Player, b: Player) => norm(a.name) === norm(b.name) && norm(a.tag) === norm(b.tag);
const regionLabel = (slug?: string) => REGIONS.find((r) => r[0] === slug)?.[3];
const APEX = new Set(["MASTER", "GRANDMASTER", "CHALLENGER"]);

function loadRecent(): Player[] {
  try {
    return (JSON.parse(localStorage.getItem(RECENT) ?? "[]") as Player[]).slice(0, 4);
  } catch {
    return [];
  }
}
function saveRecent(p: Player) {
  const list = [p, ...loadRecent().filter((r) => !same(r, p))].slice(0, 4);
  storeRecent(list);
}
/** Recents keep the profile icon and rank last seen, so they show at once on the next visit. */
function storeRecent(list: Player[]) {
  localStorage.setItem(RECENT, JSON.stringify(list.map(({ name, tag, region, tier, division, lp, icon }) => ({ name, tag, region, tier, division, lp, icon }))));
}
const TIER_COLOR: Record<string, string> = {
  IRON: "#8d8a88", BRONZE: "#c08457", SILVER: "#a9bacb", GOLD: "#e6b94f", PLATINUM: "#4fc8bd", EMERALD: "#3ed083",
  DIAMOND: "#86b1ff", MASTER: "#cf8bff", GRANDMASTER: "#ff7a7a", CHALLENGER: "#6ee7ff",
};

/** The typed part in ink, the rest muted: shows why a name matched. */
function Match({ text, q }: { text: string; q: string }) {
  const n = norm(text), k = norm(q.split("#")[0]);
  const i = k ? n.indexOf(k) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      <span className="text-mute">{text.slice(0, i)}</span>
      <span className="text-ink">{text.slice(i, i + k.length)}</span>
      <span className="text-mute">{text.slice(i + k.length)}</span>
    </>
  );
}

// Rough continent outlines as [longitude, latitude] points: enough to read at 15px tall.
const LAND: Record<string, [number, number][][]> = {
  na: [[[-165, 65], [-140, 70], [-95, 72], [-75, 62], [-55, 50], [-75, 35], [-80, 26], [-97, 20], [-90, 15], [-83, 9], [-105, 22], [-120, 34], [-125, 48], [-150, 59]]],
  sa: [[[-80, 9], [-62, 10], [-50, 0], [-35, -7], [-40, -22], [-55, -35], [-68, -54], [-74, -45], [-70, -18], [-80, -5]]],
  eu: [[[-9, 37], [-9, 43], [-1, 44], [-4, 48], [2, 51], [8, 54], [8, 57], [5, 59], [6, 62], [14, 68], [25, 71], [30, 66], [22, 60], [28, 60], [30, 55], [40, 48], [30, 45], [28, 41], [23, 37], [20, 40], [18, 40], [16, 38], [12, 44], [8, 44], [3, 43], [-1, 37]]],
  af: [[[-17, 21], [-6, 35], [10, 37], [32, 31], [43, 11], [51, 11], [40, -15], [32, -28], [20, -35], [13, -12], [8, 4], [-10, 5]]],
  as: [[[40, 47], [40, 66], [70, 73], [110, 76], [170, 68], [160, 58], [140, 50], [128, 36], [120, 24], [108, 10], [100, 5], [95, 18], [80, 8], [72, 20], [60, 25], [48, 13], [35, 31], [36, 40]]],
  oc: [[[114, -22], [130, -12], [142, -11], [153, -27], [146, -39], [131, -32], [116, -34]], [[166, -46], [172, -35], [178, -38], [171, -47]]],
};
// Which continent lights up for each server.
const CONTINENT: Record<string, string> = {
  euw: "eu", eune: "eu", tr: "eu", ru: "eu", me: "as", na: "na", lan: "na", br: "sa", las: "sa",
  kr: "as", jp: "as", tw: "as", vn: "as", sea: "as", oce: "oc",
};
/** One continent as an SVG path fitted to a box 16 units tall (longitudes narrowed by its latitude, so it keeps its real proportions). */
function landShape(shapes: [number, number][][]) {
  const all = shapes.flat();
  const lats = all.map((p) => p[1]);
  const k = Math.cos((((Math.max(...lats) + Math.min(...lats)) / 2) * Math.PI) / 180);
  const xs = all.map((p) => p[0] * k);
  const x0 = Math.min(...xs), y0 = Math.max(...lats);
  const f = 16 / (y0 - Math.min(...lats));
  const d = shapes.map((pts) => `M${pts.map(([lon, lat]) => `${((lon * k - x0) * f).toFixed(1)} ${((y0 - lat) * f).toFixed(1)}`).join("L")}Z`).join("");
  return { d, w: (Math.max(...xs) - x0) * f };
}

/** The server's continent as a small neon outline: Europe for EUW, Asia for KR, and so on. */
function RegionMap({ region, height = 15 }: { region?: string; height?: number }) {
  const lit = CONTINENT[region ?? ""];
  if (!lit) return null;
  const { d, w } = landShape(LAND[lit]);
  return (
    <svg aria-hidden viewBox={`-1 -1 ${(w + 2).toFixed(1)} 18`} height={height} width={(height * (w + 2)) / 18} style={{ flex: "none", overflow: "visible" }}>
      <path d={d} fill="rgb(157 209 140 / 0.16)" stroke="#b9ec9f" strokeWidth="1.1" strokeLinejoin="round"
        style={{ filter: "drop-shadow(0 0 1.5px #9dd18c) drop-shadow(0 0 4px rgb(124 191 110 / 0.75))" }} />
    </svg>
  );
}

/**
 * The server choice as the site's own menu (not the system's): the code in green, then a small grid of servers
 * in the same dark glass as the suggestions. Closes on a choice, a click outside or Escape.
 */
function RegionSelect({ value, onChange, hero, label }: { value: string; onChange: (r: string) => void; hero: boolean; label: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const current = REGIONS.find((r) => r[0] === value)?.[3] ?? value.toUpperCase();
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, [open]);
  return (
    <div ref={box} className="self-stretch" style={{ position: "relative", flex: "none", display: "flex", alignItems: "center", marginRight: 4 }}>
      {/* No box around it: a thin divider, then the code in green, like a plain segment of the bar. */}
      <span aria-hidden className="bg-white/12" style={{ width: 1, height: hero ? 24 : 18 }} />
      <button type="button" aria-haspopup="listbox" aria-expanded={open} aria-controls={menuId} aria-label={`${label}: ${current}`} onClick={() => setOpen((o) => !o)}
        className={`flex h-full cursor-pointer items-center font-semibold uppercase transition-colors hover:text-accent-hi focus:outline-none focus-visible:text-accent-hi ${open ? "text-accent-hi" : "text-accent"}`}
        style={{ gap: 7, padding: hero ? "0 12px 0 16px" : "0 10px 0 12px", fontSize: hero ? 14 : 12, letterSpacing: "0.04em", lineHeight: 1 }}>
        {current}
        <svg aria-hidden viewBox="0 0 10 6" width="9" height="6" className="text-mute" style={{ transition: "transform 160ms var(--ease-out)", transform: open ? "rotate(180deg)" : "none" }}><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
      </button>
      <ul id={menuId} role="listbox" aria-label={label} hidden={!open} className="menu-out rounded-xl bg-night ring-1 ring-white/12"
        style={{ position: "absolute", right: 0, top: "calc(100% + 10px)", zIndex: 80, display: open ? "grid" : "none", gridTemplateColumns: "repeat(3, 1fr)", gap: 4, padding: 6, width: 204, boxShadow: "0 18px 40px -12px rgb(0 0 0 / 0.8)" }}>
        {REGIONS.map(([slug, , , name], i) => (
          // The regions arrive row by row, three to a row.
          <li key={slug} role="option" aria-selected={slug === value} className="menu-row" style={{ "--i": Math.min(Math.floor(i / 3), 5) } as React.CSSProperties}>
            <button type="button" onClick={() => { onChange(slug); setOpen(false); }}
              className={`w-full cursor-pointer rounded-md font-bold uppercase transition-colors ${slug === value ? "bg-accent text-night" : "text-ink hover:bg-white/[0.08] hover:text-accent-hi"}`}
              style={{ padding: "8px 0", fontSize: 12, letterSpacing: "0.06em", lineHeight: 1, textAlign: "center" }}>
              {name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * `fold`: in a header, on a phone, the bar folds into a round magnifier that unrolls into the field when tapped (the
 * rest of the header makes way, globals.css .sf-fold); a tap outside, Escape or the cross folds it back. Wider screens
 * keep the bar.
 */
export function SearchForm({ variant = "hero", defaultValue = "", defaultRegion, morph = true, fold = false }: { variant?: "hero" | "compact"; defaultValue?: string; defaultRegion?: string; morph?: boolean; fold?: boolean }) {
  const router = useRouter();
  const lang = useLang();
  const t = T[lang];
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [region, setRegion] = useState(defaultRegion ?? "euw");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [found, setFound] = useState<Player[]>([]);
  const [recent, setRecent] = useState<Player[]>([]);
  const [active, setActive] = useState(-1);
  const [champs, setChamps] = useState<Champ[]>([]);
  const [gameItems, setGameItems] = useState<GameItem[]>([]);
  const [unrolled, setUnrolled] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const loupeRef = useRef<HTMLButtonElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  // Rendered at once, then focused within the same tap: a phone only opens its keyboard for a focus made by the tap itself.
  // The bar takes the whole row, so the circle it opens from is placed where the magnifier was (--sf-r, globals.css).
  const unroll = () => {
    const from = loupeRef.current?.getBoundingClientRect().right ?? 0;
    flushSync(() => setUnrolled(true));
    const bar = barRef.current;
    if (bar && from) bar.style.setProperty("--sf-r", `${Math.max(0, Math.round(bar.getBoundingClientRect().right - from))}px`);
    inputRef.current?.focus();
  };
  useEffect(() => {
    if (!unrolled) return;
    const fold = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !formRef.current?.contains(e.target as Node)) setUnrolled(false);
    };
    document.addEventListener("pointerdown", fold);
    document.addEventListener("keydown", fold);
    return () => { document.removeEventListener("pointerdown", fold); document.removeEventListener("keydown", fold); };
  }, [unrolled]);

  useEffect(() => {
    const mine = loadRecent();
    setRecent(mine);
    loadChamps().then(setChamps);
    loadItems().then(setGameItems);
    // Profile icon and rank of the recent searches: asked once per page, then kept with the recents.
    if (mine.length) {
      fetch(`/api/players?ids=${encodeURIComponent(mine.map((r) => `${r.name}#${r.tag}@${r.region ?? "euw"}`).join(","))}`)
        .then((r) => (r.ok ? r.json() : []))
        .then((fresh: Player[]) => {
          if (!fresh.length) return;
          const next = loadRecent().map((r) => { const f = fresh.find((x) => same(x, r)); return f ? { ...r, ...f, region: r.region ?? f.region } : r; });
          storeRecent(next);
          setRecent(next);
        })
        .catch(() => {});
    }
    if (defaultRegion) return;
    const saved = localStorage.getItem(KEY);
    if (saved && REGIONS.some((r) => r[0] === saved)) setRegion(saved);
  }, [defaultRegion]);

  // Ask the server while typing, 150 ms after the last key; a newer keystroke cancels the older request.
  useEffect(() => {
    if (norm(q).length < 2) return setFound([]);
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/players?q=${encodeURIComponent(q)}&region=${region}`, { signal: ctl.signal })
        .then((r) => (r.ok ? r.json() : []))
        .then((list: Player[]) => setFound(list))
        .catch(() => {});
    }, 150);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q, region]);

  const k = norm(q);
  const recentHits = recent.filter((r) => !k || norm(`${r.name}#${r.tag}`).startsWith(k) || norm(r.name).includes(k.split("#")[0]));
  const players: Player[] = [
    ...recentHits.map((r) => { const f = found.find((x) => same(x, r)); return { ...r, recent: true, ...f, icon: f?.icon ?? r.icon, tier: f?.tier ?? r.tier, division: f?.division ?? r.division, lp: f?.lp ?? r.lp }; }),
    ...found.filter((f) => !recentHits.some((r) => same(r, f))),
  ];
  // Champions from the first letter: names that start with the text first, then names that contain it.
  const ck = q.includes("#") ? "" : cnorm(q);
  const champHits = ck
    ? [...champs.filter((c) => cnorm(c.name).startsWith(ck)), ...champs.filter((c) => !cnorm(c.name).startsWith(ck) && cnorm(c.name).includes(ck))].slice(0, 6)
    : [];
  // Items from the second letter, by their name in either language: names that start with the text first.
  const itemName = (x: GameItem) => (lang === "fr" ? x.fr : x.en);
  const itemHits = ck.length >= 2
    ? [...gameItems.filter((x) => cnorm(x.fr).startsWith(ck) || cnorm(x.en).startsWith(ck)), ...gameItems.filter((x) => !(cnorm(x.fr).startsWith(ck) || cnorm(x.en).startsWith(ck)) && (cnorm(x.fr).includes(ck) || cnorm(x.en).includes(ck)))]
        .filter((x, i, a) => a.findIndex((y) => itemName(y) === itemName(x)) === i).slice(0, champHits.length ? 3 : 6)
    : [];
  type Item = { champ: Champ } | { gameItem: GameItem } | { player: Player };
  const items: Item[] = [...champHits.map((champ) => ({ champ })), ...itemHits.map((gameItem) => ({ gameItem })), ...players.slice(0, champHits.length || itemHits.length ? 4 : 7).map((player) => ({ player }))];
  const show = open && items.length > 0;

  function go(p: { name: string; tag: string }, reg: string) {
    setError("");
    setBusy(true);
    setOpen(false);
    setUnrolled(false);
    localStorage.setItem(KEY, reg);
    saveRecent({ ...p, region: reg });
    router.push(`/game/${reg}/${riotIdSlug(p.name, p.tag)}`);
  }

  function openChamp(c: Champ) {
    setError("");
    setBusy(true);
    setOpen(false);
    setUnrolled(false);
    setQ(c.name);
    router.push(`/build/${c.id}`);
  }

  function openItem(x: GameItem) {
    setError("");
    setBusy(true);
    setOpen(false);
    setUnrolled(false);
    setQ(itemName(x));
    router.push(`/item/${x.id}`);
  }

  function choose(it: Item) {
    if ("champ" in it) return openChamp(it.champ);
    if ("gameItem" in it) return openItem(it.gameItem);
    const p = it.player;
    const reg = p.region ?? region;
    setRegion(reg);
    setQ(`${p.name}#${p.tag}`);
    go(p, reg);
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (show && active >= 0) return choose(items[active]);
    const id = parseRiotId(q);
    // No Riot ID typed: Enter opens the best champion match ("malph" → Malphite).
    if (!id && champHits.length) return openChamp(champHits[0]);
    if (!id && itemHits.length) return openItem(itemHits[0]);
    if (!id) return setError(t.error);
    go(id, region);
  }

  function onKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!items.length) return;
      e.preventDefault();
      setOpen(true);
      // Cycles through the options and back to the typed text (-1).
      const n = items.length;
      setActive((a) => (e.key === "ArrowDown" ? (a + 1 >= n ? -1 : a + 1) : a - 1 < -1 ? n - 1 : a - 1));
    } else if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
    } else if (e.key === "Tab" && show && active >= 0) {
      e.preventDefault();
      const it = items[active];
      if ("champ" in it) setQ(it.champ.name);
      else if ("gameItem" in it) setQ(itemName(it.gameItem));
      else {
        setQ(`${it.player.name}#${it.player.tag}`);
        if (it.player.region) setRegion(it.player.region);
      }
      setActive(-1);
    }
  }

  const hero = variant === "hero";
  const optionId = (i: number) => `${listId}-o${i}`;
  return (
    <form ref={formRef} onSubmit={submit} noValidate className={`relative w-full ${fold ? `sf-fold ${unrolled ? "is-unrolled" : ""}` : ""}`} role="search">
      {fold && (
        <button ref={loupeRef} type="button" className="sf-fold-btn" onClick={unroll} aria-label={t.open} aria-expanded={unrolled}>
          <svg aria-hidden viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="9" cy="9" r="6" /><path d="m14 14 4 4" /></svg>
        </button>
      )}
      <ViewTransition name={morph ? "riot-id" : undefined} share="morph" default="none">
      <div ref={barRef} className={`sf-bar flex items-stretch ${hero ? "h-14 rounded-xl bg-night/90 p-1.5 ring-1 ring-white/10 focus-within:ring-white/25" : "h-11 rounded-full bg-white/5 p-1 ring-1 ring-white/10 backdrop-blur focus-within:ring-2 focus-within:ring-label focus-within:shadow-[0_0_30px_-6px_var(--color-label)]"}`}>
        <label className="sr-only" htmlFor={`riot-${variant}`}>Riot ID</label>
        <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={`shrink-0 self-center text-mute ${hero ? "ml-2 size-5 max-sm:hidden sm:ml-3" : "ml-3 size-4"}`}><circle cx="9" cy="9" r="6" /><path d="m14 14 4 4" /></svg>
        <input
          ref={inputRef}
          id={`riot-${variant}`}
          name="riotId"
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(-1); }}
          // Coming back to the field starts a new search: the name already there goes, and the recent searches show.
          onFocus={() => { if (q) { setQ(""); setActive(-1); setError(""); } setOpen(true); }}
          onClick={() => setOpen(true)} // already focused on arrival (autofocus): a click still opens the list
          onBlur={() => setOpen(false)}
          onKeyDown={onKey}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={show}
          aria-controls={listId}
          aria-activedescendant={show && active >= 0 ? optionId(active) : undefined}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder={t.placeholder}
          aria-invalid={!!error}
          aria-describedby={error ? `err-${variant}` : undefined}
          className={`min-w-0 flex-1 bg-transparent text-ink placeholder:text-mute/80 focus:outline-none ${hero ? "px-2.5 text-base sm:px-3 sm:text-[17px]" : "px-2.5 text-sm"}`}
        />
        <RegionSelect value={region} onChange={setRegion} hero={hero} label={t.server} />
        {fold && (
          <button type="button" className="sf-fold-close" onClick={() => setUnrolled(false)} aria-label={t.close}>
            <svg aria-hidden viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m4 4 8 8M12 4l-8 8" /></svg>
          </button>
        )}
        <button
          type="submit"
          disabled={busy}
          className="sr-only" // no visible button: pick a suggestion or press Enter
        >
          {busy ? t.loading : hero ? t.lockIn : t.go}
        </button>
      </div>
      </ViewTransition>

      <ul
        id={listId}
        role="listbox"
        aria-label={t.players}
        hidden={!show}
        className={`pop origin-top absolute inset-x-0 top-full z-[60] mt-2 overflow-hidden bg-night py-1.5 text-left shadow-[0_24px_60px_-12px_rgb(0_0_0/0.8)] ring-1 ring-white/10 backdrop-blur-xl rounded-xl`}
      >
        {items.map((it, i) => {
          const row = `flex cursor-pointer items-center gap-3 px-3 ${hero ? "py-2.5" : "py-2"} ${i === active ? "bg-white/[0.08]" : ""}`;
          if ("champ" in it) {
            const c = it.champ;
            return (
              <li key={`c-${c.id}`} id={optionId(i)} role="option" aria-selected={i === active}
                onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => choose(it)} className={row}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/dd/champion/${c.id}.webp`} alt="" width={28} height={28} className="size-7 shrink-0 rounded-md ring-1 ring-white/10" />
                <span className={`min-w-0 flex-1 truncate font-semibold ${hero ? "text-base" : "text-sm"}`}><Match text={c.name} q={q} /></span>
                <span className="shrink-0 rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-bold text-mute ring-1 ring-white/10">{t.champion}</span>
              </li>
            );
          }
          if ("gameItem" in it) {
            const x = it.gameItem;
            return (
              <li key={`i-${x.id}`} id={optionId(i)} role="option" aria-selected={i === active}
                onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => choose(it)} className={row}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/dd/item/${x.id}.webp`} alt="" width={28} height={28} className="size-7 shrink-0 rounded-md ring-1 ring-white/10" />
                <span className={`min-w-0 flex-1 truncate font-semibold ${hero ? "text-base" : "text-sm"}`}><Match text={itemName(x)} q={q} /></span>
                <span className="shrink-0 rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-bold text-accent ring-1 ring-accent/25">{t.item}</span>
              </li>
            );
          }
          const p = it.player;
          const apex = p.tier && APEX.has(p.tier);
          const rank = p.tier ? `${p.tier[0]}${p.tier.slice(1).toLowerCase()}${apex || !p.division ? "" : ` ${p.division}`}` : null;
          return (
            <li
              key={`${p.name}#${p.tag}`}
              id={optionId(i)}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()} // keep focus in the input
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(it)}
              className={row}
            >
              {/* Far left: the clock says "you searched this player before". */}
              {p.recent && <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="shrink-0 text-mute" style={{ width: 15, height: 15, marginRight: -2 }}><circle cx="10" cy="10" r="7.5" /><path d="M10 5.5V10l3 2" /></svg>}
              {/* The player's own profile icon; a neutral silhouette until we know it. */}
              <span className="shrink-0 overflow-hidden rounded-full bg-white/[0.06] ring-1 ring-white/15" style={{ display: "grid", placeItems: "center", width: hero ? 34 : 28, height: hero ? 34 : 28 }}>
                {p.icon ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.icon} alt="" width={34} height={34} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  <svg aria-hidden viewBox="0 0 20 20" fill="currentColor" className="text-mute" style={{ width: "60%", height: "60%" }}><circle cx="10" cy="7" r="3.4" /><path d="M3.5 17.5a6.5 6.5 0 0 1 13 0Z" /></svg>
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block truncate font-semibold leading-tight ${hero ? "text-base" : "text-sm"}`}>
                  <Match text={p.name} q={q} />
                  <span className="ml-1 font-normal text-mute">#{p.tag}</span>
                </span>
                {regionLabel(p.region) && (
                  <span className="flex items-center text-[11px] leading-tight text-mute" style={{ gap: 6, marginTop: 3 }}>
                    <RegionMap region={p.region} height={hero ? 15 : 13} />
                    {regionLabel(p.region)}
                  </span>
                )}
              </span>
              {/* Solo queue rank, like the stats sites: emblem, then the tier in its own colour and the LP. */}
              <span className="flex shrink-0 items-center" style={{ gap: 6 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.tier ? `/dd/rank/${p.tier.toLowerCase()}.webp` : "/dd/rank/unranked.svg"} alt="" style={{ height: p.tier ? (hero ? 30 : 24) : 16, width: "auto", opacity: p.tier ? 1 : 0.4 }} />
                {rank && (
                  <span className="hidden text-right leading-tight sm:block">
                    <span className="block text-xs font-bold" style={{ color: TIER_COLOR[p.tier!] }}>{rank}</span>
                    {p.lp != null && <span className="block text-[10px] text-mute">{p.lp} LP</span>}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>

      <p id={`err-${variant}`} role="alert" className={`text-sm text-enemy ${error ? "mt-2" : "sr-only"}`}>{error}</p>
    </form>
  );
}
