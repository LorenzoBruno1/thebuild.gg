import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { TierBadge, type TierBadgeStyle } from "@/components/TierBadge";
import { TIERS } from "@/lib/tiers";

// Local comparison page for the tier badge shapes. Not linked from the site.
export const metadata: Metadata = { title: "Tier badges", robots: { index: false } };

const STYLES: { id: TierBadgeStyle; name: string }[] = [
  { id: "medal", name: "1 · Médaille" },
  { id: "hex", name: "2 · Hexagone" },
  { id: "shield", name: "3 · Écusson" },
  { id: "tile", name: "4 · Pastille carrée" },
];

export default function TierLab() {
  return (
    <>
      <Header />
      <main className="mx-auto grid max-w-[1240px] gap-4 px-6 py-10 sm:grid-cols-2 lg:grid-cols-4">
        {STYLES.map((s) => (
          <section key={s.id} className="rounded-2xl bg-night/80 p-5 ring-1 ring-line">
            <h2 className="font-cond text-lg font-bold uppercase tracking-[0.08em]">{s.name}</h2>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {TIERS.map((t) => <TierBadge key={t} tier={t} variant={s.id} size={40} />)}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              {TIERS.map((t) => <TierBadge key={t} tier={t} variant={s.id} size={26} />)}
            </div>
            <ul className="mt-5 space-y-1">
              {(["S+", "S", "A"] as const).map((t, i) => (
                <li key={t} className="flex items-center gap-2.5 rounded-xl px-2 py-1.5">
                  <span className="w-3 text-center font-cond text-xs font-bold text-mute">{i + 1}</span>
                  <span className="size-8 rounded-lg bg-panel ring-1 ring-white/10" />
                  <span className="flex-1 text-sm font-semibold">Champion</span>
                  <TierBadge tier={t} variant={s.id} size={28} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </>
  );
}
