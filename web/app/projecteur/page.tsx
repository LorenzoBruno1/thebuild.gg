import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { LitCard, Stage } from "@/components/SpotlightDemo";
import { championById, loadBuild } from "@/lib/dd";
import { bannerSrc } from "@/lib/skins";
import type { Role } from "@/lib/recommend";

// Mock page for the "spotlight" idea. Not linked from the site.
export const metadata: Metadata = { title: "Projecteur", robots: { index: false } };

const ROLE: Record<string, string> = { TOP: "Top", JUNGLE: "Jungle", MIDDLE: "Mid", BOTTOM: "Bot", UTILITY: "Support" };
const PAIRS = [["Singed", "Garen"], ["Kayle", "Renekton"], ["Ahri", "Zed"], ["Jinx", "Draven"], ["LeeSin", "Graves"]];

export default async function Projecteur({ searchParams }: { searchParams: Promise<{ a?: string; b?: string }> }) {
  const q = await searchParams;
  const me = championById(q.a ?? "Singed")!, foe = championById(q.b ?? "Garen")!;
  const build = await loadBuild(me.id);
  const role = (Object.keys(build?.roles ?? {}) as Role[]).sort((x, y) => build!.roles[y]!.games - build!.roles[x]!.games)[0];
  const m = build?.roles[role]?.vs[foe.key];
  const wr = m && m.games >= 10 ? m.winRate : null;
  const f = (x: number) => new Intl.NumberFormat("fr-FR", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(x);
  const tone = wr === null ? "text-ink" : wr > 0.52 ? "text-ally" : wr < 0.48 ? "text-enemy" : "text-ink";
  const items = [3158, 6653, 3116, 2502, 3742, 3110];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-5 px-3 py-8 sm:px-6">
        <nav className="flex flex-wrap gap-2 text-sm">
          {PAIRS.map(([x, y]) => <Link key={x} href={`/projecteur?a=${x}&b=${y}`} className="rounded-full bg-white/5 px-3 py-1 ring-1 ring-white/10 hover:bg-white/10">{x} vs {y}</Link>)}
        </nav>
        <Stage me={{ id: me.id, name: me.name, art: bannerSrc(me.id) }} foe={{ id: foe.id, name: foe.name, art: bannerSrc(foe.id) }} role={ROLE[role] ?? ""}
          wr={wr === null ? "–" : f(wr)} verdict={wr === null ? "Trop peu de parties" : wr > 0.52 ? "Match-up favorable" : wr < 0.48 ? "Match-up difficile" : "Match-up équilibré"}
          tone={tone} games={m ? `${m.games} parties analysées` : ""} />
        <div className="grid gap-5 md:grid-cols-3">
          {[["Vague", "Garde la vague près de ta tour", "Il a besoin que tu sois loin de ta tour pour engager. Avance seulement quand son engage est utilisé."],
            ["Danger", "Silence puis exécution", "Dès le niveau 6. Continue de le toucher un peu pour bloquer la régénération de son passif."],
            ["Fin de partie", "Tu scales mieux", "Ne force pas les combats en early. Farm et reste en vie : la partie vient à toi."]].map(([l, ti, tx]) => (
            <LitCard key={l}>
              <p className="cap text-[10px] font-bold text-label">{l}</p>
              <p className="mt-1 font-display text-base font-bold">{ti}</p>
              <p className="spc-dim mt-1 text-xs leading-relaxed text-mute">{tx}</p>
            </LitCard>
          ))}
        </div>
        <LitCard>
          <p className="cap text-[10px] font-bold text-label">Build final</p>
          <ol className="mt-4 flex flex-wrap gap-5">
            {items.map((id, i) => (
              <li key={id} className="spc-dim flex flex-col items-center gap-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/dd/item/${id}.webp`} alt="" width={52} height={52} className="rounded-xl ring-1 ring-white/15" />
                <span className="text-[11px] text-mute">Objet {i + 1}</span>
              </li>
            ))}
          </ol>
        </LitCard>
      </main>
    </>
  );
}
