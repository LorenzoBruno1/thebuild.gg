import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import { Carousel, type Slide } from "@/components/patch/Carousel";
import { abilities, allChampions, championById } from "@/lib/dd";
import { itemText } from "@/lib/items";
import { dict, type Lang } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { JsonLd, SITE, author, breadcrumb, type QA } from "@/lib/seo";
import { Faq } from "@/components/Faq";
import { Byline } from "@/components/Byline";
import patchNotes from "@/data/patch-notes.json";

// Everything the current patch changes, in one page, written from Riot's official notes: a snowy hero, Riot's own
// patch summary, the winter map and its secrets, the new skins as a carousel of splash arts, then every champion and
// item change with its exact numbers, the modes, ranked and the bug fixes.
type Kind = "buff" | "nerf" | "adjust";
type Text = { en: string; fr: string };
type Block = {
  key: string; en: { title: string; points: string[] }; fr: { title: string; points: string[] };
  /** A feature's picture, and its key figures (the figure, then what it means). */
  img?: string; facts?: ({ v: string | Text } & Text)[];
};
type Skin = Text & { id: string; num: number; img: string; tag?: Text; patch?: string; pos?: string };
const NOTES = patchNotes as unknown as {
  patch: string; date: string; source: { url: string; urlFr?: string }; summary: Record<Lang, string>; highlights: Record<Lang, string>;
  champions: { id: string; kind: Kind; en: string; fr: string; lines: (Text & { k: string })[] }[];
  items: { id: number; kind: Kind; en: string; fr: string }[];
  skins: Skin[]; recentSkins: Skin[];
  previous: { patch: string; date: string; url: string };
  winter?: {
    hero: string; video?: Text & { url: string }; intro: Text; changes: Text[]; images: (Text & { src: string })[];
    map?: string;
    eggs: { x?: number; y?: number; en: { title: string; where: string; text: string }; fr: { title: string; where: string; text: string }; source?: string }[];
  };
  features: Block[]; modes: Block[]; fixes: Record<Lang, string[]>;
};

/** English facts of the patch, shared by the search description, the TL;DR and the FAQ. Only what the notes say. */
const names = (k: Kind) => NOTES.champions.filter((c) => c.kind === k).map((c) => championById(c.id)?.name ?? c.en);
const andList = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : xs[0] ?? "");
const dayEn = (iso: string) => new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const plural = (k: number, w: string) => `${k} ${w}${k === 1 ? "" : "s"}`;
function patchFacts() {
  const p = NOTES.patch, buffs = names("buff"), nerfs = names("nerf"), adjusted = names("adjust");
  const items = NOTES.items.map((i) => `${itemText(i.id, "en")?.name ?? i.en.replace(/:.*/, "")} (${i.kind === "adjust" ? "adjusted" : i.kind})`);
  const skins = NOTES.skins.map((s) => s.en), modes = NOTES.modes.map((m) => m.en.title);
  const tldr = [
    NOTES.date && `Patch ${p} went live on ${dayEn(NOTES.date)}.`,
    buffs.length && `Patch ${p} buffs ${plural(buffs.length, "champion")}: ${andList(buffs)}.`,
    nerfs.length && `Patch ${p} nerfs ${plural(nerfs.length, "champion")}: ${andList(nerfs)}.`,
    items.length && `Patch ${p} changes ${plural(items.length, "item")}: ${andList(items)}.`,
    skins.length && `${plural(skins.length, "new skin")} arrive in patch ${p}: ${andList(skins)}.`,
    modes.length && `Patch ${p} also changes ${andList(modes)}.`,
  ].filter((x): x is string => !!x);
  const faq: QA[] = [
    { q: `What changed in patch ${p}?`, a: `Patch ${p} changes ${plural(NOTES.champions.length, "champion")} (${buffs.length} buffed, ${nerfs.length} nerfed, ${adjusted.length} adjusted) and ${plural(NOTES.items.length, "item")}${skins.length ? `, and adds ${plural(skins.length, "skin")}` : ""}.${modes.length ? ` It also has notes for ${andList(modes)}.` : ""}` },
    ...(buffs.length ? [{ q: `Which champions were buffed in patch ${p}?`, a: `${andList(buffs)} ${buffs.length === 1 ? "was" : "were"} buffed in patch ${p}.` }] : []),
    ...(nerfs.length ? [{ q: `Which champions were nerfed in patch ${p}?`, a: `${andList(nerfs)} ${nerfs.length === 1 ? "was" : "were"} nerfed in patch ${p}.` }] : []),
    ...(skins.length ? [{ q: `What are the new skins in patch ${p}?`, a: `Patch ${p} adds ${andList(skins)}.` }] : []),
    ...(NOTES.date ? [{ q: `When does patch ${p} come out?`, a: `Patch ${p} went live on ${dayEn(NOTES.date)}.${NOTES.previous?.date ? ` The patch before it, ${NOTES.previous.patch}, came out on ${dayEn(NOTES.previous.date)}.` : ""}` }] : []),
  ];
  return { tldr, faq, buffs, nerfs };
}

const T = dict({
  metaTitle: (p: string) => `LoL Patch ${p} Notes: All Changes & New Skins`,
  metaDescription: (p: string) => { const f = patchFacts(); return `LoL patch ${p} buffs ${andList(f.buffs.slice(0, 3))} and nerfs ${andList(f.nerfs.slice(0, 3))}. Every champion and item change with numbers, new skins and ranked.`; },
  kicker: "Patch notes", title: (p: string) => `Patch ${p}`, released: (d: string) => `Live since ${d}`,
  nav: ["Highlights", "Winter map", "Skins", "Champions", "Items", "Modes", "Fixes"],
  highlights: "The patch at a glance", highlightsSub: "Riot's summary, click to enlarge",
  winter: "The winter map", winterSub: "Summoner's Rift under the snow, until early January", eggs: "Easter eggs", eggsSub: "What hides where on the snowy Rift", eggSource: "Source",
  skins: "New skins", skinsSub: (d: string) => `In the shop since ${d}`, recent: (p: string) => `Patch ${p}`,
  champions: "Champions", all: "All", buff: "Buff", nerf: "Nerf", adjust: "Adjusted", base: "Base stats", passive: "Passive",
  items: "Items", modes: "Modes, ranked and system", fixes: "Bug fixes", still: "Still new from patch", changes: (n: number) => `${n} change${n > 1 ? "s" : ""}`,
  source: "Read Riot's official patch notes", sourceNote: "Written by thebuild.gg from Riot's official notes. Images: Riot Games.", build: "See the build",
}, {
  fr: {
    metaTitle: (p) => `Patch ${p} de LoL : tous les changements, les nouveaux skins et la carte d'hiver`,
    metaDescription: (p) => `Le patch ${p} de League of Legends sur une page : la carte d'hiver et ses easter eggs, les nouveaux skins d'hiver, chaque buff et nerf de champion avec ses chiffres, les objets, l'ARAM du chaos, le classé et les corrections.`,
    kicker: "Notes de patch", title: (p) => `Patch ${p}`, released: (d) => `En ligne depuis le ${d}`,
    nav: ["Points forts", "Carte d'hiver", "Skins", "Champions", "Objets", "Modes", "Corrections"],
    highlights: "Le patch en un coup d'œil", highlightsSub: "le résumé de Riot, clique pour agrandir",
    winter: "La carte d'hiver", winterSub: "la Faille sous la neige, jusqu'à début janvier", eggs: "Les easter eggs", eggsSub: "ce qui se cache où sur la Faille enneigée", eggSource: "Source",
    skins: "Nouveaux skins", skinsSub: (d) => `En boutique depuis le ${d}`, recent: (p) => `Patch ${p}`,
    champions: "Champions", all: "Tous", buff: "Buff", nerf: "Nerf", adjust: "Ajusté", base: "Stats de base", passive: "Passif",
    items: "Objets", modes: "Modes, classé et système", fixes: "Corrections de bugs", still: "Toujours nouveau depuis le patch", changes: (n) => `${n} changement${n > 1 ? "s" : ""}`,
    source: "Lire les notes officielles de Riot", sourceNote: "Écrit par thebuild.gg d'après les notes officielles de Riot. Images : Riot Games.", build: "Voir le build",
  },
});

export async function generateMetadata(): Promise<Metadata> {
  const t = T[await getLang()];
  return { title: t.metaTitle(NOTES.patch), description: t.metaDescription(NOTES.patch), alternates: { canonical: "/patch" } };
}

const IDS = ["highlights", "winter", "skins", "champions", "items", "modes", "fixes"];
const KIND: Record<Kind, { sign: string; cls: string }> = {
  buff: { sign: "▲", cls: "is-buff" }, nerf: { sign: "▼", cls: "is-nerf" }, adjust: { sign: "◆", cls: "is-adjust" },
};

const H2 = ({ n, id, children, sub }: { n: string; id: string; children: React.ReactNode; sub?: string }) => (
  <h2 id={id} className="pn-h2"><span className="pn-h2-n">{n}</span><span className="pn-h2-t">{children}</span>{sub && <span className="pn-h2-sub">{sub}</span>}<span aria-hidden className="pn-h2-line" /></h2>
);
const Points = ({ list }: { list: string[] }) => (
  <ul className="pn-points">{list.map((x) => <li key={x}>{x}</li>)}</ul>
);

/* A patch line made readable: the numbers stand out, a change reads old (dim) → new (bright), the name before the colon leads. */
const MONTHS = "janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|January|February|March|April|May|June|July|August|September|October|November|December";
// A full date (6 janvier 2027 à 23 h 59) as one figure, else a number with its range, decimals and percent sign.
const FIGURE = new RegExp(`(\\d{1,2} (?:${MONTHS}) \\d{4}(?: à \\d{1,2} h \\d{2})?|(?:${MONTHS}) \\d{1,2}, \\d{4}(?: at \\d{1,2}:\\d{2})?|[+−]?\\d+(?:[.,]\\d+)?(?:[-–/]\\d+(?:[.,]\\d+)?)*(?:\\s?%)?)`, "g");
const Nums = ({ s }: { s: string }) => <>{s.split(FIGURE).map((p, i) => (i % 2 ? <b key={i} className="pn-num">{p}</b> : p))}</>;
/** "a ⇒ b, c ⇒ d": each value a change starts from is dimmed, each value it becomes is bright, the arrow sits between. */
function Delta({ s }: { s: string }) {
  const seg = s.split(/\s*⇒\s*/);
  if (seg.length < 2) return <Nums s={s} />;
  const out: React.ReactNode[] = [];
  seg.forEach((x, i) => {
    let body = x;
    if (i > 0) {
      const k = body.indexOf(", ");
      out.push(<span key={`n${i}`} className="pn-new"><Nums s={k < 0 ? body : body.slice(0, k)} /></span>);
      body = k < 0 ? "" : body.slice(k);
    }
    if (i < seg.length - 1) {
      const k = body.lastIndexOf(", ");
      if (k >= 0) out.push(<Nums key={`b${i}`} s={body.slice(0, k + 2)} />);
      out.push(<span key={`o${i}`} className="pn-old"><Nums s={k < 0 ? body : body.slice(k + 2)} /></span>, <span key={`a${i}`} className="pn-arrow" aria-label="→">→</span>);
    } else if (body) out.push(<Nums key={`r${i}`} s={body} />);
  });
  return <>{out}</>;
}
/** Splits "Name : what changed" (French puts a space before the colon). */
const named = (s: string) => { const m = s.match(/^([^:]{2,60}?)\s?:\s(.+)$/); return m ? { name: m[1], rest: m[2] } : { name: null, rest: s }; };
function Change({ s }: { s: string }) {
  const { name, rest } = named(s);
  return (
    <li className={name ? "" : "is-wide"}>
      {name && <span className="pn-spec-name">{name}</span>}
      <span className="pn-spec-what"><Delta s={rest} /></span>
    </li>
  );
}

/** The first champion named in a line (as a whole word), for its icon. */
const CHAMPS = allChampions().map((c) => ({ id: c.id, name: c.name, re: new RegExp(`(^|[^\\p{L}])${c.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "u") }));
const champIn = (s: string) => {
  let best: { id: string; at: number } | null = null;
  for (const c of CHAMPS) { const at = s.search(c.re); if (at >= 0 && (!best || at < best.at)) best = { id: c.id, at }; }
  return best?.id ?? null;
};
function FixRow({ s }: { s: string }) {
  const { name, rest } = named(s), champ = champIn(s);
  return (
    <li>
      {champ ? <Icon kind="champion" id={champ} alt="" size={34} className="rounded-xl ring-1 ring-white/15" /> : (
        <span className="pn-fix-ico" aria-hidden>
          <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M10.5 2.5a3 3 0 0 0-3.6 3.9L2.5 10.8a1.3 1.3 0 0 0 1.8 1.8l4.4-4.4a3 3 0 0 0 3.9-3.6l-1.9 1.9-1.6-.4-.4-1.6z" /></svg>
        </span>
      )}
      <span className="min-w-0">
        {name && <span className="pn-fix-tag">{name}</span>}
        <span className="pn-fix-text"><Nums s={rest} /></span>
      </span>
    </li>
  );
}

/** Team voice chat, drawn: a microphone with its sound rings, and the push-to-talk key. */
const VoiceArt = () => (
  <div className="pn-voice" aria-hidden>
    <span className="pn-voice-mic">
      <i /><i /><i />
      <svg viewBox="0 0 48 48" width="56" height="56" fill="none" stroke="#e6f2ff" strokeWidth="3.2" strokeLinecap="round"><rect x="17" y="6" width="14" height="24" rx="7" fill="#e6f2ff" stroke="none" /><path d="M11 23a13 13 0 0 0 26 0M24 36v6M18 42h12" /></svg>
    </span>
    <kbd className="pn-key">C</kbd>
  </div>
);
/** DJ Sona's music, drawn: equaliser bars over her splash. */
const Eq = () => <span className="pn-eq" aria-hidden>{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ "--i": i } as React.CSSProperties} />)}</span>;

export default async function PatchPage() {
  const lang = await getLang();
  const t = T[lang];
  const fr = lang === "fr";
  const day = (iso: string) => new Date(iso).toLocaleDateString(fr ? "fr-FR" : "en-US", { day: "numeric", month: "long", year: "numeric" });
  const count = (k: Kind) => NOTES.champions.filter((c) => c.kind === k).length;
  const slides: Slide[] = [
    ...NOTES.skins.map((s) => ({ src: s.img, title: s[lang], sub: `${championById(s.id)?.name ?? s.id} · ${t.recent(NOTES.patch)}`, tag: s.tag?.[lang] ?? (fr ? "Nouveau" : "New"), href: `/build/${s.id}?skin=${s.num}` })),
    ...NOTES.recentSkins.map((s) => ({ src: s.img, title: s[lang], sub: `${championById(s.id)?.name ?? s.id} · ${t.recent(s.patch ?? NOTES.previous.patch)}`, href: `/build/${s.id}?skin=${s.num}`, pos: s.pos })),
  ];
  const label = { buff: t.buff, nerf: t.nerf, adjust: t.adjust };
  const keyName = (id: string, k: string) => k === "base" ? t.base : k === "P" ? t.passive : abilities(id, lang)["QWER".indexOf(k)]?.name ?? k;
  const W = NOTES.winter;
  const facts = patchFacts();

  return (
    <>
      <Header />
      {/* ───── Hero: the newest splash under falling snow, the patch number in frost. ───── */}
      <section className="pn-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="pn-hero-img" src={W?.hero ?? NOTES.skins[NOTES.skins.length - 1]?.img} alt="" />
        <span aria-hidden className="pn-hero-shade" />
        <span aria-hidden className="snow" />
        <div className="pn-hero-body">
          <p className="pn-kicker">{t.kicker} · {t.released(day(NOTES.date))}</p>
          <h1 className="pn-title">{t.title(NOTES.patch)}</h1>
          {!fr && <Byline updated={NOTES.date} />}
        </div>
      </section>

      {/* Chapter bar: stays at the top while scrolling. */}
      <nav className="pn-nav" aria-label={t.kicker}>
        {t.nav.map((n, i) => (W || IDS[i] !== "winter") && <a key={IDS[i]} href={`#${IDS[i]}`}>{n}</a>)}
      </nav>

      <main className="pn-main mx-auto max-w-[1240px] space-y-20 px-3 pb-20 pt-10 sm:px-6">

        <JsonLd data={[breadcrumb([["Home", "/"], ["Patch notes", "/patch"]]),
          { "@type": "Article", "@id": `${SITE}/patch#article`, mainEntityOfPage: `${SITE}/patch`, headline: t.metaTitle(NOTES.patch),
            ...(NOTES.date && { datePublished: NOTES.date, dateModified: NOTES.date }), author, publisher: { "@id": `${SITE}/#org` }, isPartOf: { "@id": `${SITE}/#website` } }]} />
        <section>
          <H2 n="01" id="highlights" sub={t.highlightsSub}>{t.highlights}</H2>
          <a href={NOTES.highlights[lang]} target="_blank" rel="noreferrer" className="pn-frame">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={NOTES.highlights[lang]} alt={t.highlights} width={1920} height={1080} />
          </a>
        </section>

        {W && (
          <section>
            <H2 n="02" id="winter" sub={t.winterSub}>{t.winter}</H2>
            {/* The picture at its own shape, with the intro and the trailer under it; the list of changes beside them. */}
            <div className="pn-winter">
              <div className="pn-winter-side">
                <div className="pn-winter-gallery">
                  {W.images.map((im, i) => (
                    <figure key={im.src} className={i === 0 ? "is-big" : ""}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={im.src} alt={im[lang]} loading="lazy" />
                      <figcaption>{im[lang]}</figcaption>
                    </figure>
                  ))}
                </div>
                <p className="text-[15px] leading-[1.6] text-ink/90">{W.intro[lang]}</p>
                {W.video && <a className="pn-watch" href={W.video.url} target="_blank" rel="noreferrer"><span aria-hidden>▶</span>{W.video[lang]}</a>}
              </div>
              <div className="pn-glass pn-winter-text">
                <Points list={W.changes.map((c) => c[lang])} />
              </div>
            </div>

            {W.eggs.length > 0 && W.map && (
              <div className="mt-12">
                <h3 className="pn-h3">{t.eggs} <span>{t.eggsSub}</span></h3>
                {/* Hovering an entry lights its pin; a pin links to its entry. One rule per egg, as :has() can't match numbers. */}
                <style>{W.eggs.map((_, i) => `.pn-eggs:has(#egg-${i + 1}:hover) .pn-pin[data-n="${i + 1}"]`).join(",") + "{background:#fff;color:#0d1a26;transform:scale(1.25)}"}</style>
                <div className="pn-eggs">
                  <div className="pn-map"><div className="pn-map-in">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={W.map} alt={t.winter} width={2400} height={1377} loading="lazy" />
                    {W.eggs.map((e, i) => e.x != null && (
                      <a key={i} href={`#egg-${i + 1}`} data-n={i + 1} className="pn-pin" style={{ left: `${e.x}%`, top: `${e.y}%` }} aria-label={e[lang].title}>{i + 1}</a>
                    ))}
                  </div></div>
                  <ol className="pn-egg-list">
                    {W.eggs.map((e, i) => (
                      <li key={i} id={`egg-${i + 1}`} className="pn-egg">
                        <span className="pn-egg-n">{i + 1}</span>
                        <div>
                          <p className="pn-egg-head"><b>{e[lang].title}</b><span className="pn-egg-where">{e[lang].where}</span></p>
                          <p>{e[lang].text}{e.source && <> <a href={e.source} target="_blank" rel="noreferrer">{t.eggSource} ↗</a></>}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            )}
          </section>
        )}

        <section>
          <H2 n="03" id="skins" sub={t.skinsSub(day(NOTES.date))}>{t.skins}</H2>
        </section>
      </main>
      {/* The carousel runs the full width of the page. */}
      <div className="pn-carousel"><Carousel slides={slides} label={t.skins} /></div>

      <main className="pn-main mx-auto max-w-[1240px] space-y-20 px-3 pb-20 pt-6 sm:px-6">
        {/* ───── Champions: a filter (pure CSS), then one card per champion over its splash art. ───── */}
        <section className="pn-champs">
          <H2 n="04" id="champions" sub={String(NOTES.champions.length)}>{t.champions}</H2>
          <div className="pn-filter" role="radiogroup" aria-label={t.champions}>
            {(["all", "buff", "nerf", "adjust"] as const).map((k) => (
              <label key={k} className={k === "all" ? "" : KIND[k].cls}>
                <input type="radio" name="pn-kind" value={k} defaultChecked={k === "all"} />
                {k === "all" ? t.all : `${KIND[k].sign} ${label[k]}`}
                <span>{k === "all" ? NOTES.champions.length : count(k)}</span>
              </label>
            ))}
          </div>
          <div className="pn-cards">
            {(["buff", "nerf", "adjust"] as Kind[]).flatMap((k) => NOTES.champions.filter((c) => c.kind === k)).map((c, i) => {
              const champ = championById(c.id);
              if (!champ) return null;
              return (
                <Link key={c.id} id={`c-${champ.id}`} href={`/build/${champ.id}`} title={t.build} className={`pn-card ${KIND[c.kind].cls}`} data-kind={c.kind} style={{ "--i": i } as React.CSSProperties}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="pn-card-art" src={`/dd/splash/${champ.id}.webp`} alt="" loading="lazy" />
                  <span className="pn-card-body">
                    <span className="pn-card-head">
                      <Icon kind="champion" id={champ.id} alt="" size={52} className="rounded-2xl ring-1 ring-white/20" />
                      <span className="min-w-0">
                        <span className="pn-card-name">{champ.name}</span>
                        <span className={`pn-pill ${KIND[c.kind].cls}`}>{KIND[c.kind].sign} {label[c.kind]}</span>
                      </span>
                    </span>
                    <span className="pn-lines">
                      {c.lines.map((ln, n) => (
                        <span key={n} className="pn-line">
                          {ln.k === "base"
                            ? <span className="pn-key">+</span>
                            : <Icon kind="ability" id={`${champ.id}${ln.k}`} alt="" size={26} className="rounded-md ring-1 ring-white/15" />}
                          <span><b>{ln.k === "base" ? (ln[lang].match(/^([^:]*?)\s*:/)?.[1] ?? t.base) : `${ln.k} · ${keyName(champ.id, ln.k)}`}</b>{ln[lang].replace(/^[^:]*?:\s*/, "")}</span>
                        </span>
                      ))}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        <section>
          <H2 n="05" id="items" sub={String(NOTES.items.length)}>{t.items}</H2>
          <div className="grid gap-4 md:grid-cols-2">
            {NOTES.items.map((it) => (
              <Link key={it.id} id={`i-${it.id}`} href={`/item/${it.id}`} className={`pn-glass pn-item ${KIND[it.kind].cls}`}>
                <Icon kind="item" id={it.id} alt="" size={64} className="rounded-2xl ring-1 ring-white/15" />
                <span className="min-w-0">
                  <span className="pn-card-name">{itemText(it.id, lang)?.name}</span>
                  <span className={`pn-pill ${KIND[it.kind].cls}`}>{KIND[it.kind].sign} {label[it.kind]}</span>
                  <span className="mt-2 block text-sm text-ink/85">{it[lang].replace(/^[^:]*?:\s*/, "")}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section>
          <H2 n="06" id="modes">{t.modes}</H2>
          {/* One sheet: a block per mode, the mode on the left, each change on its own row (name, then old → new). */}
          <div className="pn-glass pn-specs">
            {NOTES.modes.map((m) => (
              <div key={m.key} className={`pn-spec is-${m.key}`}>
                <div className="pn-spec-head">
                  <h3>{m[lang].title}</h3>
                  <span>{t.changes(m[lang].points.length)}</span>
                </div>
                <ul className="pn-spec-rows">{m[lang].points.map((x) => <Change key={x} s={x} />)}</ul>
              </div>
            ))}
          </div>
          {NOTES.features.length > 0 && (
            <>
              <h3 className="pn-h3 mt-12">{t.still} {NOTES.previous.patch}</h3>
              {/* Each feature: a picture band with its name, three key figures, then the details. Same rows in both cards. */}
              <div className="pn-feats">
                {NOTES.features.map((f) => (
                  <article key={f.key} className={`pn-glass pn-feat is-${f.key}`}>
                    <div className="pn-feat-art">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {f.img ? <img src={f.img} alt="" loading="lazy" /> : <VoiceArt />}
                      {f.key === "sona" && <Eq />}
                      <h4>{f[lang].title}</h4>
                    </div>
                    {f.facts ? (
                      <div className="pn-feat-facts">
                        {f.facts.map((x, i) => <p key={i}><b>{typeof x.v === "string" ? x.v : x.v[lang]}</b><span>{x[lang]}</span></p>)}
                      </div>
                    ) : <div />}
                    <div className="pn-feat-body"><Points list={f[lang].points} /></div>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>

        <section>
          <H2 n="07" id="fixes" sub={String(NOTES.fixes[lang].length)}>{t.fixes}</H2>
          {/* Two columns of rows: the champion's icon when one is named (a tool otherwise), the mode or champion in small capitals, the fix. */}
          <ul className="pn-glass pn-fixes">{NOTES.fixes[lang].map((x) => <FixRow key={x} s={x} />)}</ul>
        </section>

        {!fr && (
          <section>
            <h2 id="tldr" className="pn-h3">TL;DR: patch {NOTES.patch}</h2>
            <ul className="pn-points">{facts.tldr.map((x) => <li key={x}>{x}</li>)}</ul>
          </section>
        )}

        <p className="text-center text-sm text-mute">
          {t.sourceNote}{" "}
          <a href={(fr && NOTES.source.urlFr) || NOTES.source.url} target="_blank" rel="noreferrer" className="font-semibold text-accent hover:text-accent-hi">{t.source} <span aria-hidden>↗</span></a>
        </p>

        {!fr && <Faq title={`Patch ${NOTES.patch}: questions`} items={facts.faq} />}
      </main>
    </>
  );
}
