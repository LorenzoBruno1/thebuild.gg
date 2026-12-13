import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import { Carousel, type Slide } from "@/components/patch/Carousel";
import { abilities, championById } from "@/lib/dd";
import { itemText } from "@/lib/items";
import { dict, type Lang } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { JsonLd, breadcrumb } from "@/lib/seo";
import patchNotes from "@/data/patch-notes.json";

// Everything the current patch changes, in one page, written from Riot's official notes: a snowy hero, Riot's own
// patch summary, the winter map and its secrets, the new skins as a carousel of splash arts, then every champion and
// item change with its exact numbers, the modes, ranked and the bug fixes.
type Kind = "buff" | "nerf" | "adjust";
type Text = { en: string; fr: string };
type Block = { key: string; en: { title: string; points: string[] }; fr: { title: string; points: string[] } };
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

const T = dict({
  metaTitle: (p: string) => `LoL patch ${p}: every change, the new skins and the winter map`,
  metaDescription: (p: string) => `League of Legends patch ${p} in one page: the winter map and its easter eggs, the new winter skins, every champion buff and nerf with its numbers, items, ARAM: Mayhem, ranked and bug fixes.`,
  kicker: "Patch notes", title: (p: string) => `Patch ${p}`, released: (d: string) => `Live since ${d}`,
  nav: ["Highlights", "Winter map", "Skins", "Champions", "Items", "Modes", "Fixes"],
  highlights: "The patch at a glance", highlightsSub: "Riot's summary, click to enlarge",
  winter: "The winter map", winterSub: "Summoner's Rift under the snow, until early January", eggs: "Easter eggs", eggsSub: "What hides where on the snowy Rift", eggSource: "Source",
  skins: "New skins", skinsSub: (d: string) => `In the shop since ${d}`, recent: (p: string) => `Patch ${p}`,
  champions: "Champions", all: "All", buff: "Buff", nerf: "Nerf", adjust: "Adjusted", base: "Base stats", passive: "Passive",
  items: "Items", modes: "Modes, ranked and system", fixes: "Bug fixes", still: "Still new from patch",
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
    items: "Objets", modes: "Modes, classé et système", fixes: "Corrections de bugs", still: "Toujours nouveau depuis le patch",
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
        </div>
      </section>

      {/* Chapter bar: stays at the top while scrolling. */}
      <nav className="pn-nav" aria-label={t.kicker}>
        {t.nav.map((n, i) => (W || IDS[i] !== "winter") && <a key={IDS[i]} href={`#${IDS[i]}`}>{n}</a>)}
      </nav>

      <main className="pn-main mx-auto max-w-[1240px] space-y-20 px-3 pb-20 pt-10 sm:px-6">

        <JsonLd data={breadcrumb([["Home", "/"], ["Patch notes", "/patch"]])} />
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
            <div className="pn-winter">
              <div className="pn-winter-gallery">
                {W.images.map((im, i) => (
                  <figure key={im.src} className={i === 0 ? "is-big" : ""}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={im.src} alt={im[lang]} loading="lazy" />
                    <figcaption>{im[lang]}</figcaption>
                  </figure>
                ))}
              </div>
              <div className="pn-glass pn-winter-text">
                <p className="text-[15px] leading-[1.6] text-ink/90">{W.intro[lang]}</p>
                <Points list={W.changes.map((c) => c[lang])} />
                {W.video && <a className="pn-watch" href={W.video.url} target="_blank" rel="noreferrer"><span aria-hidden>▶</span>{W.video[lang]}</a>}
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
                          <b>{e[lang].title}</b>
                          <p className="pn-egg-where">{e[lang].where}</p>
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
          <div className="pn-modes">
            {NOTES.modes.map((m) => (
              <article key={m.key} className={`pn-glass pn-mode is-${m.key}`}>
                <h3>{m[lang].title}</h3>
                <Points list={m[lang].points} />
              </article>
            ))}
          </div>
          {NOTES.features.length > 0 && (
            <>
              <h3 className="pn-h3 mt-10">{t.still} {NOTES.previous.patch}</h3>
              <div className="pn-modes">
                {NOTES.features.map((f) => (
                  <article key={f.key} className="pn-glass pn-mode">
                    <h3>{f[lang].title}</h3>
                    <Points list={f[lang].points} />
                  </article>
                ))}
              </div>
            </>
          )}
        </section>

        <section>
          <H2 n="07" id="fixes">{t.fixes}</H2>
          <div className="pn-glass p-6"><Points list={NOTES.fixes[lang]} /></div>
        </section>

        <p className="text-center text-sm text-mute">
          {t.sourceNote}{" "}
          <a href={(fr && NOTES.source.urlFr) || NOTES.source.url} target="_blank" rel="noreferrer" className="font-semibold text-accent hover:text-accent-hi">{t.source} <span aria-hidden>↗</span></a>
        </p>
      </main>
    </>
  );
}
