import type { Metadata } from "next";
import Link from "next/link";
import { Legal } from "@/components/Legal";
import { getLang } from "@/lib/lang";

const TITLE = { en: "Terms of use", fr: "Conditions d'utilisation" };

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return { title: TITLE[lang], ...(lang === "en" && { description: "The terms for using thebuild.gg: a free League of Legends build site and tracker, not affiliated with Riot Games, built from public game data." }), alternates: { canonical: "/terms" } };
}

export default async function Terms() {
  const lang = await getLang();
  return <Legal title={TITLE[lang]}>{lang === "fr" ? <Fr /> : <En />}</Legal>;
}

function En() {
  return (
    <>
      <p>By using thebuild.gg you agree to these terms. If you do not agree, please do not use the site.</p>

      <h2>The service</h2>
      <p>thebuild.gg is a free website that shows League of Legends builds, runes and lane advice, for a live game or for a composition you choose. The builds are statistics from high-elo games and general advice. They are suggestions: what you buy and how you play stays your decision.</p>

      <h2>No guarantee</h2>
      <p>The site is provided as it is. Statistics can be out of date after a patch, based on few games for rare champions, or simply wrong for your game. The live game page depends on the Riot Games API and can be unavailable. We are not liable for lost games, lost rank or any other loss from using the site, to the extent the law allows.</p>

      <h2>Fair use</h2>
      <ul>
        <li>Do not scrape the site, overload it or try to get around its limits.</li>
        <li>Do not use it to harass, stalk or target other players.</li>
        <li>Do not use it to break the Riot Games Terms of Service or any game rule.</li>
      </ul>

      <h2>Riot Games</h2>
      <p>thebuild.gg isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc. Champion, item and rune names and images belong to Riot Games and are used under its developer policies.</p>

      <h2>Our content</h2>
      <p>The site&apos;s design, text, statistics and code are ours. You may link to any page and quote figures with a link back. Do not republish the site or its data in bulk.</p>

      <h2>Privacy</h2>
      <p>How we handle data is described in the <Link href="/privacy">privacy policy</Link>.</p>

      <h2>Changes</h2>
      <p>We may change the site or these terms. The date at the top shows the last change; continuing to use the site means you accept the current terms.</p>
    </>
  );
}

function Fr() {
  return (
    <>
      <p>En utilisant thebuild.gg, vous acceptez ces conditions. Si vous ne les acceptez pas, merci de ne pas utiliser le site.</p>

      <h2>Le service</h2>
      <p>thebuild.gg est un site gratuit qui affiche des builds, des runes et des conseils de lane pour League of Legends, pour une partie en cours ou pour une composition que vous choisissez. Les builds sont des statistiques issues de parties high-elo et des conseils généraux. Ce sont des suggestions : ce que vous achetez et votre façon de jouer restent votre décision.</p>

      <h2>Aucune garantie</h2>
      <p>Le site est fourni tel quel. Les statistiques peuvent être dépassées après un patch, reposer sur peu de parties pour les champions rares, ou simplement ne pas convenir à votre partie. La page de partie en cours dépend de l&apos;API de Riot Games et peut être indisponible. Dans la mesure permise par la loi, nous ne sommes pas responsables des parties perdues, des rangs perdus ni de toute autre perte liée à l&apos;utilisation du site.</p>

      <h2>Usage loyal</h2>
      <ul>
        <li>Ne collectez pas le contenu du site de façon automatisée, ne le surchargez pas et n&apos;essayez pas de contourner ses limites.</li>
        <li>Ne l&apos;utilisez pas pour harceler, traquer ou cibler d&apos;autres joueurs.</li>
        <li>Ne l&apos;utilisez pas pour enfreindre les Conditions d&apos;utilisation de Riot Games ou une règle du jeu.</li>
      </ul>

      <h2>Riot Games</h2>
      <p>thebuild.gg n&apos;est pas approuvé par Riot Games et ne reflète pas les opinions de Riot Games ni de quiconque officiellement impliqué dans la production ou la gestion des propriétés de Riot Games. Riot Games et toutes les propriétés associées sont des marques commerciales ou des marques déposées de Riot Games, Inc. Les noms et images des champions, objets et runes appartiennent à Riot Games et sont utilisés dans le cadre de ses règles pour les développeurs.</p>

      <h2>Notre contenu</h2>
      <p>Le design, les textes, les statistiques et le code du site nous appartiennent. Vous pouvez créer un lien vers n&apos;importe quelle page et citer des chiffres avec un lien vers la source. Ne republiez pas le site ou ses données en masse.</p>

      <h2>Confidentialité</h2>
      <p>La façon dont nous traitons les données est décrite dans la <Link href="/privacy">politique de confidentialité</Link>.</p>

      <h2>Modifications</h2>
      <p>Nous pouvons modifier le site ou ces conditions. La date en haut indique la dernière modification ; continuer à utiliser le site signifie que vous acceptez les conditions en vigueur.</p>
    </>
  );
}
