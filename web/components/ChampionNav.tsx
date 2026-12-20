import Link from "next/link";
import { Icon } from "@/components/Icon";
import { SlidePill } from "@/components/SlidePill";
import { loadAram } from "@/lib/aram";

export type ChampTab = "build" | "runes" | "counters" | "aram";
const TABS: { id: ChampTab; label: string; href: (id: string) => string }[] = [
  { id: "build", label: "Build", href: (id) => `/build/${id}` },
  { id: "runes", label: "Runes", href: (id) => `/runes/${id}` },
  { id: "counters", label: "Counters", href: (id) => `/counters/${id}` },
  { id: "aram", label: "ARAM", href: (id) => `/aram/${id}` },
];

/** The champion's pages side by side (build, runes, counters, ARAM), with the data's patch, sample and date under the title. */
export function ChampionNav({ id, name, tab, title, facts }: {
  id: string; name: string; tab: ChampTab; title: string;
  /** "Patch 26.23 · 2,871 games · Updated 13 Dec 2026": what the numbers below stand on. */
  facts: string;
}) {
  return (
    <header className="space-y-4">
      <div className="flex items-center gap-4">
        <Icon kind="champion" id={id} alt="" size={64} className="ring-1 ring-white/15" />
        <div className="min-w-0">
          <h1 className="font-cond text-3xl font-bold uppercase tracking-[0.02em] sm:text-4xl">{title}</h1>
          <p className="mt-1 text-sm text-mute">{facts}</p>
        </div>
      </div>
      <ChampionTabs id={id} name={name} tab={tab} />
    </header>
  );
}

/** Just the tab row: the build page keeps its own banner and shows these above it. ARAM shows once its data exists. */
export async function ChampionTabs({ id, name, tab }: { id: string; name: string; tab: ChampTab }) {
  const tabs: ChampTab[] = ["build", "runes", "counters", ...((await loadAram(id)) ? ["aram" as const] : [])];
  return (
    <nav aria-label={`${name} pages`} className="no-bar relative flex gap-1 overflow-x-auto border-b border-line">
      {TABS.filter((t) => tabs.includes(t.id)).map((t) => (
        <Link key={t.id} href={t.href(id)} aria-current={t.id === tab ? "page" : undefined}
          className={`-mb-px shrink-0 border-b-2 px-3.5 py-2.5 text-sm font-semibold transition ${t.id === tab ? "border-accent text-ink" : "border-transparent text-mute hover:text-ink"}`}>
          {name} {t.label}
        </Link>
      ))}
      <SlidePill kind="line" memo="champion-tabs" />
    </nav>
  );
}

/** "2026-12-13" → "13 Dec 2026". */
export const dayLabel = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
