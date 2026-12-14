import { Header } from "@/components/Header";
import { ButtonLink, StatePanel } from "@/components/StatePanel";
import { Mascot } from "@/components/Mascot";
import { dict } from "@/lib/i18n";
import { getLang } from "@/lib/lang";

const T = dict(
  { title: "Page not found", text: "This page doesn't exist. Search a Riot ID above, or start from a champion.", cta: "Pick a champion" },
  { fr: { title: "Page introuvable", text: "Cette page n'existe pas. Cherche un Riot ID en haut, ou pars d'un champion.", cta: "Choisir un champion" } },
);

export default async function NotFound() {
  const t = T[await getLang()];
  return (
    <>
      <Header />
      <StatePanel title={t.title} mascot={<Mascot pose="bulle" size={132} decorative />}>
        <p>{t.text}</p>
        <ButtonLink href="/build" primary>{t.cta}</ButtonLink>
      </StatePanel>
    </>
  );
}
