import { Header } from "@/components/Header";
import { AnalysisGate } from "@/components/AnalysisLoader";

export const metadata = { title: "Maquette · écran d'analyse", robots: { index: false } };

/** Mock-up: the analysis loading screen on its own, to judge its rhythm without waiting for a real game. Reload to replay. */
export default function Page() {
  return (
    <>
      <Header />
      <AnalysisGate>
        <main className="mx-auto max-w-[1240px] px-3 pb-16 pt-10 sm:px-6">
          <h1 style={{ fontSize: 28, fontWeight: 800 }}>L&apos;analyse s&apos;affiche ici</h1>
          <p style={{ marginTop: 8, color: "var(--color-mute)" }}>Recharge la page pour revoir l&apos;écran de chargement.</p>
        </main>
      </AnalysisGate>
    </>
  );
}
