import type { Metadata } from "next";
import { Legal } from "@/components/Legal";
import { getLang } from "@/lib/lang";

const TITLE = { en: "Privacy policy", fr: "Politique de confidentialité" };

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  // English description only: the French page keeps its title alone.
  return { title: TITLE[lang], ...(lang === "en" && { description: "How thebuild.gg handles your data: the Riot ID you search, the account you sign in with, cookies, and how to have your data deleted." }), alternates: { canonical: "/privacy" } };
}

export default async function Privacy() {
  const lang = await getLang();
  return <Legal title={TITLE[lang]}>{lang === "fr" ? <Fr /> : <En />}</Legal>;
}

function En() {
  return (
    <>
      <p>thebuild.gg shows League of Legends builds for a live game or for a team composition you choose, and a player&apos;s rank and recent games. It has no accounts, no ads and no analytics. This page says what data the site handles and why.</p>

      <h2>What you give us</h2>
      <ul>
        <li><strong>A Riot ID and a server</strong>, when you search for a player. We send them to the Riot Games API to find the player and their live game. They appear in the address of the page you land on.</li>
        <li><strong>Champions you pick</strong> on the build pages. They appear in the address of the page.</li>
      </ul>

      <h2>What we get from Riot Games</h2>
      <p>For a live game, the Riot Games API returns the ten players&apos; champions, summoner spells, runes and Riot IDs, and we look up each visible player&apos;s ranked tier, League Points, wins and losses. Players who hide their name for a game are shown as hidden: we do not look them up.</p>
      <p>For a player page, the Riot Games API returns the profile icon, level, ranked tiers and the last 20 finished games (champions, scores, items and the Riot IDs of the ten players).</p>
      <p>This data is public game data. We use it only to draw the page you asked for. We keep it in server memory so that a refresh does not ask Riot again: a few minutes for live games and ranks, up to a day for finished games, then it is gone. We do not store it in a database, and we do not sell or share it.</p>

      <h2>Build statistics</h2>
      <p>The builds come from statistics we compute on ranked games played at Master tier and above, collected through the Riot Games API. Published statistics are aggregated by champion and role and do not identify any player.</p>

      <h2>On your device</h2>
      <p>We set one cookie, and only when you pick a language: it remembers that language for a year so every page opens in it. It holds nothing else. Your browser also keeps two things in its local storage: the server you last searched on, so the search bar opens on it next time, and your last five searches, so you can open them again in one tap. None of this leaves your device except the language cookie, which your browser sends to our server to choose the language of the page. Clearing your browser data removes all of it.</p>

      <h2>Hosting and logs</h2>
      <p>The site is served by Cloudflare. Like any host, Cloudflare processes technical request data such as IP address, browser type and the page requested, to deliver the site and protect it from abuse. We do not use these logs to identify visitors.</p>

      <h2>Your rights</h2>
      <p>If you are in the European Union, the United Kingdom or another place with similar law, you can ask us what personal data we hold about you and ask us to delete it. Since we keep no accounts and no stored player data, there is usually nothing to delete, but we will answer. To change or hide what Riot Games publishes about your account, see Riot&apos;s own privacy settings and <a href="https://www.riotgames.com/en/privacy-notice" rel="noopener noreferrer">privacy notice</a>.</p>

      <h2>Children</h2>
      <p>The site is not directed at children under 13 and does not knowingly collect their personal data.</p>

      <h2>Changes</h2>
      <p>If the site starts doing something this page does not describe, such as accounts, ads or analytics, we will update this page first and change the date at the top.</p>
    </>
  );
}

function Fr() {
  return (
    <>
      <p>thebuild.gg affiche des builds League of Legends pour une partie en cours ou pour une composition d&apos;équipe que vous choisissez, ainsi que le rang et les parties récentes d&apos;un joueur. Le site n&apos;a ni comptes, ni publicité, ni outil de mesure d&apos;audience. Cette page explique quelles données le site traite et pourquoi.</p>

      <h2>Ce que vous nous transmettez</h2>
      <ul>
        <li><strong>Un Riot ID et un serveur</strong>, quand vous cherchez un joueur. Nous les envoyons à l&apos;API de Riot Games pour trouver le joueur et sa partie en cours. Ils apparaissent dans l&apos;adresse de la page sur laquelle vous arrivez.</li>
        <li><strong>Les champions que vous choisissez</strong> sur les pages de build. Ils apparaissent dans l&apos;adresse de la page.</li>
      </ul>

      <h2>Ce que nous recevons de Riot Games</h2>
      <p>Pour une partie en cours, l&apos;API de Riot Games renvoie les champions, sorts d&apos;invocateur, runes et Riot IDs des dix joueurs, et nous consultons le rang classé, les League Points, les victoires et les défaites de chaque joueur visible. Les joueurs qui masquent leur nom pendant une partie sont affichés comme masqués : nous ne les consultons pas.</p>
      <p>Pour une page joueur, l&apos;API de Riot Games renvoie l&apos;icône de profil, le niveau, les rangs classés et les 20 dernières parties terminées (champions, scores, objets et Riot IDs des dix joueurs).</p>
      <p>Ces données sont des données de jeu publiques. Nous les utilisons uniquement pour afficher la page que vous avez demandée. Nous les gardons dans la mémoire du serveur pour qu&apos;un rafraîchissement ne redemande pas tout à Riot : quelques minutes pour les parties en cours et les rangs, jusqu&apos;à un jour pour les parties terminées, puis elles disparaissent. Nous ne les enregistrons pas dans une base de données, et nous ne les vendons ni ne les partageons.</p>

      <h2>Statistiques des builds</h2>
      <p>Les builds proviennent de statistiques que nous calculons sur des parties classées jouées au rang Maître et au-dessus, collectées via l&apos;API de Riot Games. Les statistiques publiées sont agrégées par champion et par rôle et n&apos;identifient aucun joueur.</p>

      <h2>Sur votre appareil</h2>
      <p>Nous déposons un seul cookie, et seulement si vous choisissez une langue : il retient cette langue pendant un an pour que chaque page s&apos;ouvre dans celle-ci. Il ne contient rien d&apos;autre. Votre navigateur garde aussi deux éléments dans son stockage local : le dernier serveur sur lequel vous avez cherché, pour que la barre de recherche s&apos;ouvre dessus la prochaine fois, et vos cinq dernières recherches, pour les rouvrir en un clic. Rien de tout cela ne quitte votre appareil, sauf le cookie de langue, que votre navigateur envoie à notre serveur pour choisir la langue de la page. Effacer les données de votre navigateur supprime l&apos;ensemble.</p>

      <h2>Hébergement et journaux</h2>
      <p>Le site est servi par Cloudflare. Comme tout hébergeur, Cloudflare traite des données techniques liées aux requêtes, comme l&apos;adresse IP, le type de navigateur et la page demandée, pour diffuser le site et le protéger contre les abus. Nous n&apos;utilisons pas ces journaux pour identifier les visiteurs.</p>

      <h2>Vos droits</h2>
      <p>Si vous êtes dans l&apos;Union européenne, au Royaume-Uni ou dans un autre pays doté d&apos;une loi similaire, vous pouvez nous demander quelles données personnelles nous détenons sur vous et nous demander de les supprimer. Comme nous n&apos;avons pas de comptes ni de données de joueurs enregistrées, il n&apos;y a en général rien à supprimer, mais nous vous répondrons. Pour modifier ou masquer ce que Riot Games publie sur votre compte, consultez les paramètres de confidentialité de Riot et sa <a href="https://www.riotgames.com/fr/privacy-notice" rel="noopener noreferrer">politique de confidentialité</a>.</p>

      <h2>Enfants</h2>
      <p>Le site ne s&apos;adresse pas aux enfants de moins de 13 ans et ne collecte pas sciemment leurs données personnelles.</p>

      <h2>Modifications</h2>
      <p>Si le site se met à faire quelque chose que cette page ne décrit pas, comme des comptes, de la publicité ou de la mesure d&apos;audience, nous mettrons d&apos;abord cette page à jour et changerons la date en haut.</p>
    </>
  );
}
