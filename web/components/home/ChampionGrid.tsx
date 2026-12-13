"use client";
import { TierBadge } from "@/components/TierBadge";
import Link from "next/link";
import { useMemo, useState } from "react";
import { TIER_ROLES, type Tier, type TierRole } from "@/lib/tiers";
import { COMMON, dict } from "@/lib/i18n";
import { useLang } from "@/components/LangProvider";

const T = dict(
  {
    search: "Search a champion", role: "Role", all: "All",
    none: (q: string) => `No champion matches “${q}”.`,
    showAll: (n: number) => `Show all ${n} champions`,
  },
  {
    fr: {
      search: "Chercher un champion", role: "Rôle", all: "Tous",
      none: (q: string) => `Aucun champion ne correspond à « ${q} ».`,
      showAll: (n: number) => `Voir les ${n} champions`,
    },
  },
);

export type GridChamp = { id: string; name: string; roles: { role: TierRole; tier: Tier }[] };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const ROWS_COLLAPSED = 36;

/**
 * Every champion, filterable by name and role. Each tile links to the build in the chosen role,
 * with that role's tier in the corner. Plain links: works before hydration.
 */
export function ChampionGrid({ champions }: { champions: GridChamp[] }) {
  const lang = useLang();
  const t = T[lang];
  const [q, setQ] = useState("");
  const [role, setRole] = useState<TierRole | null>(null);
  const [all, setAll] = useState(false);

  const shown = useMemo(() => {
    const k = norm(q);
    return champions.filter((c) => (!k || norm(c.name).includes(k)) && (!role || c.roles.some((r) => r.role === role)));
  }, [q, role, champions]);
  const cut = all || q || role ? shown : shown.slice(0, ROWS_COLLAPSED);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 sm:max-w-xs">
          <span className="sr-only">{t.search}</span>
          <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mute"><circle cx="9" cy="9" r="6" /><path d="m14 14 4 4" /></svg>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.search}
            autoComplete="off"
            className="h-10 w-full rounded-md bg-night pl-9 pr-3 text-sm text-ink ring-1 ring-line placeholder:text-mute/80 focus:outline-none focus:ring-white/25"
          />
        </label>
        <div role="group" aria-label={t.role} className="flex flex-wrap gap-1">
          {[{ id: null, label: t.all }, ...TIER_ROLES.map((r) => ({ ...r, label: COMMON[lang].roles[r.id] }))].map((r) => {
            const on = role === r.id;
            return (
              <button
                key={r.label}
                type="button"
                aria-pressed={on}
                onClick={() => setRole(r.id as TierRole | null)}
                className={`flex h-10 items-center gap-1.5 px-3 font-cond text-sm font-bold uppercase tracking-[0.08em] transition-colors rounded-md ${on ? "bg-white/10 text-ink ring-1 ring-white/20" : "text-mute ring-1 ring-line hover:text-ink"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {r.id && <img src={`/dd/position/${r.id}.svg`} alt="" width={14} height={14} className={`size-3.5 ${on ? "" : "opacity-70"}`} />}
                {r.label}
              </button>
            );
          })}
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="py-10 text-center text-sm text-mute">{t.none(q)}</p>
      ) : (
        <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-x-2 gap-y-3">
          {cut.map((c) => {
            const main = (role && c.roles.find((r) => r.role === role)) || c.roles[0];
            return (
              <li key={c.id}>
                <Link href={`/build/${c.id}${main ? `?role=${main.role}` : ""}`} className="group block text-center">
                  <span className="relative block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/dd/champion/${c.id}.webp`} alt="" width={72} height={72} loading="lazy" decoding="async" className="aspect-square w-full rounded-md bg-panel ring-1 ring-white/10 transition group-hover:ring-white/40" />
                    {main && (
                      <TierBadge tier={main.tier} size={26} className="absolute -bottom-1 -right-1" />
                    )}
                  </span>
                  <span className="mt-1 block truncate text-xs font-semibold text-ink/90 group-hover:text-ink">{c.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {!all && !q && !role && shown.length > ROWS_COLLAPSED && (
        <button type="button" onClick={() => setAll(true)} className="mt-5 h-10 w-full rounded-md font-cond text-sm font-bold uppercase tracking-[0.08em] text-ink ring-1 ring-line transition-colors hover:bg-white/[0.04] hover:ring-white/25">
          {t.showAll(shown.length)}
        </button>
      )}
    </div>
  );
}
