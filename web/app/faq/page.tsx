import type { Metadata } from "next";
import Link from "next/link";
import { isValidElement, type ReactNode } from "react";
import { Header } from "@/components/Header";
import { CONTACT, GAMES } from "@/lib/brand";
import { ddVersion } from "@/lib/dd";
import { fmt, type Lang } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { JsonLd, SITE, author, breadcrumb, faqLd } from "@/lib/seo";
import { Byline } from "@/components/Byline";
import { REGIONS } from "@/lib/regions";

const TITLE = { en: "Frequently asked questions", fr: "Questions fréquentes" };
const INTRO = { en: "The short answers to what people ask most about thebuild.gg.", fr: "Les réponses courtes aux questions qu'on nous pose le plus sur thebuild.gg." };
const GROUPS = { en: ["The site", "Builds", "The numbers", "Practical"], fr: ["Le site", "Les builds", "Les chiffres", "Pratique"] };

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  // English search description: the page intro alone is too short for a snippet.
  const description = lang === "en" ? "Answers about thebuild.gg: where the builds come from, how many games they use, which servers it covers and how the live game build works." : INTRO[lang];
  return { title: TITLE[lang], description, alternates: { canonical: "/faq" } };
}

type QA = { g: number; q: string; a: ReactNode };

/** The visible text of an answer, for the FAQPage markup: the same words the page shows, without the tags. */
const text = (n: ReactNode): string =>
  typeof n === "string" || typeof n === "number" ? String(n)
  : Array.isArray(n) ? n.map(text).join("")
  : isValidElement(n) ? text((n.props as { children?: ReactNode }).children) : "";

/** Every answer states only what the site really does: numbers come from lib/brand, lib/regions and the Data Dragon version. */
function questions(lang: Lang): QA[] {
  const games = fmt(lang).n(GAMES), patch = ddVersion.split(".").slice(0, 2).join("."), servers = REGIONS.map((r) => r[3]).join(", ");
  const mail = <a href={`mailto:${CONTACT}`}>{CONTACT}</a>;
  if (lang === "fr") return [
    { g: 0, q: "C'est quoi, thebuild.gg ?", a: <p>Un site qui te donne le build à jouer dans ta partie de League of Legends : les objets, dans l&apos;ordre, choisis selon ton champion et selon l&apos;équipe d&apos;en face.</p> },
    { g: 0, q: "Faut-il installer quelque chose ?", a: <p>Non. Tout se passe dans ton navigateur, sur ordinateur comme sur téléphone. Rien ne tourne dans ton jeu.</p> },
    { g: 0, q: "Est-ce que c'est gratuit ?", a: <p>Oui, et sans publicité.</p> },
    { g: 0, q: "Le site est-il lié à Riot Games ?", a: <p>Non. Nous utilisons l&apos;API officielle de Riot Games, qui ne donne que des données publiques de jeu, mais thebuild.gg n&apos;est ni approuvé ni géré par Riot.</p> },

    { g: 1, q: "Comment voir le build de ma partie en cours ?", a: <p>Tape ton Riot ID (Nom#TAG) dans la barre de recherche et choisis ton serveur. Si ta partie est lancée, le site affiche les dix champions et ton build.</p> },
    { g: 1, q: "Et si je ne suis pas en partie ?", a: <p>Va dans <Link href="/build">Champions</Link>, choisis ton champion et les champions adverses : tu obtiens le même build, sans attendre d&apos;être en jeu.</p> },
    { g: 1, q: "Pourquoi le build change d'une partie à l'autre ?", a: <p>Parce que l&apos;équipe d&apos;en face change. Beaucoup de dégâts magiques, des tanks, des soigneurs, des assassins ou beaucoup de contrôles : chacun de ces cas rend certains objets meilleurs que d&apos;autres.</p> },
    { g: 1, q: "D'où viennent les builds ?", a: <p>De plus de {games} parties classées jouées à haut niveau (Maître et au-dessus), récupérées via l&apos;API de Riot Games. On regarde ce que ces joueurs achètent, contre qui, et ce qui gagne.</p> },
    { g: 1, q: "Je ne suis pas à haut niveau. Ça vaut quand même pour moi ?", a: <p>Oui. Un objet fait la même chose à tous les rangs, et les meilleurs joueurs sont ceux qui choisissent le mieux. La <Link href="/tier-list">tier list</Link>, elle, peut se lire rang par rang.</p> },

    { g: 2, q: "Le pourcentage de chances de gagner, c'est fiable ?", a: <p>C&apos;est une estimation, pas une prédiction. Elle part des champions des deux équipes, des duels de voie, des rangs, des résultats de la saison, de la maîtrise du champion et du côté de la carte. Elle reste toujours entre 25 % et 75 % : aucune partie n&apos;est jouée d&apos;avance.</p> },
    { g: 2, q: "Que veut dire « Stats pour le prix » sur la fiche d'un objet ?", a: <p>On compare le prix de l&apos;objet avec ce que coûteraient ses stats achetées une par une. « +21 % » veut dire que tu reçois 21 % de stats en plus de ce que tu paies. Le passif n&apos;est pas compté : un objet peut donc être en négatif et rester excellent.</p> },
    { g: 2, q: "Le taux de victoire d'un objet veut-il dire qu'il faut l'acheter ?", a: <p>Pas tout seul. Un objet acheté surtout quand on est déjà en avance affiche un beau taux de victoire sans en être la cause. C&apos;est pour ça que le build tient compte de ton champion et de l&apos;équipe adverse, pas seulement de ce chiffre.</p> },

    { g: 3, q: "Sur quels serveurs le site fonctionne-t-il ?", a: <p>{servers}.</p> },
    { g: 3, q: "Le site est-il à jour avec le dernier patch ?", a: <p>Les objets, leurs prix et leurs effets viennent des données officielles de Riot, actuellement celles du patch {patch}. Les changements récents sont résumés dans les <Link href="/patch">notes de patch</Link>.</p> },
    { g: 3, q: "Mon pseudo est-il enregistré quand je fais une recherche ?", a: <p>Pas dans une base de données. Il sert à demander ta partie à Riot, et seul ton navigateur garde tes dernières recherches pour te les reproposer. Le détail est dans la <Link href="/privacy">politique de confidentialité</Link>.</p> },
    { g: 3, q: "J'ai trouvé une erreur ou j'ai une idée. À qui écrire ?", a: <p>Écris-la dans la boîte à idées, en bas de chaque page : on lit tout. Tu peux aussi nous écrire à {mail}.</p> },
  ];
  return [
    { g: 0, q: "What is thebuild.gg?", a: <p>A site that gives you the build to play in your League of Legends game: the items, in order, chosen for your champion and for the enemy team.</p> },
    { g: 0, q: "Do I need to install anything?", a: <p>No. Everything happens in your browser, on a computer or a phone. Nothing runs in your game.</p> },
    { g: 0, q: "Is it free?", a: <p>Yes, and without ads.</p> },
    { g: 0, q: "Is the site linked to Riot Games?", a: <p>No. We use the official Riot Games API, which only gives public game data, but thebuild.gg is neither endorsed nor run by Riot.</p> },

    { g: 1, q: "How do I see the build for my live game?", a: <p>Type your Riot ID (Name#TAG) in the search bar and pick your server. If your game has started, the site shows the ten champions and your build.</p> },
    { g: 1, q: "What if I am not in a game?", a: <p>Go to <Link href="/build">Champions</Link>, pick your champion and the enemy champions: you get the same build without waiting to be in game.</p> },
    { g: 1, q: "Why does the build change from one game to the next?", a: <p>Because the enemy team changes. Lots of magic damage, tanks, healers, assassins or heavy crowd control: each of these makes some items better than others.</p> },
    { g: 1, q: "Where do the builds come from?", a: <p>From more than {games} ranked games played at high level (Master and above), collected through the Riot Games API. We look at what those players buy, against whom, and what wins.</p> },
    { g: 1, q: "I am not high elo. Does it still apply to me?", a: <p>Yes. An item does the same thing at every rank, and the best players are the ones who choose best. The <Link href="/tier-list">tier list</Link> can be read rank by rank.</p> },

    { g: 2, q: "Is the win chance reliable?", a: <p>It is an estimate, not a prediction. It starts from both teams&apos; champions, the lane matchups, the ranks, this season&apos;s results, champion mastery and the side of the map. It always stays between 25% and 75%: no game is decided in advance.</p> },
    { g: 2, q: "What does “Stats for the price” mean on an item page?", a: <p>We compare the item&apos;s price with what its stats would cost bought one by one. “+21%” means you get 21% more stats than you pay for. The passive is not counted, so an item can be negative and still be excellent.</p> },
    { g: 2, q: "Does an item's win rate mean I should buy it?", a: <p>Not by itself. An item mostly bought when already ahead shows a high win rate without being the cause. That is why the build looks at your champion and the enemy team, not just that number.</p> },

    { g: 3, q: "Which servers does the site work on?", a: <p>{servers}.</p> },
    { g: 3, q: "Is the site up to date with the latest patch?", a: <p>Items, prices and effects come from Riot&apos;s official data, currently patch {patch}. Recent changes are summed up in the <Link href="/patch">patch notes</Link>.</p> },
    { g: 3, q: "Is my name stored when I search?", a: <p>Not in a database. It is used to ask Riot for your game, and only your browser keeps your last searches to offer them again. The details are in the <Link href="/privacy">privacy policy</Link>.</p> },
    { g: 3, q: "I found a mistake or I have an idea. Who do I write to?", a: <p>Put it in the idea box at the bottom of every page: we read everything. You can also write to us at {mail}.</p> },
  ];
}

export default async function Faq() {
  const lang = await getLang();
  const all = questions(lang);
  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-4 pb-20 pt-10 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], ["FAQ", "/faq"]]),
          { "@type": "WebPage", "@id": `${SITE}/faq`, url: `${SITE}/faq`, name: TITLE[lang], author, isPartOf: { "@id": `${SITE}/#website` } },
          ...(lang === "en" ? [faqLd(all.map((x) => ({ q: x.q, a: text(x.a) })))] : [])]} />
        <h1 className="font-display text-4xl font-bold tracking-tight">{TITLE[lang]}</h1>
        <p className="mt-2 text-[15px] text-mute">{INTRO[lang]}</p>
        {lang === "en" && <div className="mt-2"><Byline /></div>}
        {GROUPS[lang].map((title, g) => (
          <section key={title} className="faq">
            <h2>{title}</h2>
            {all.filter((x) => x.g === g).map((x) => (
              <details key={x.q}>
                <summary>{x.q}</summary>
                <div>{x.a}</div>
              </details>
            ))}
          </section>
        ))}
      </main>
    </>
  );
}
