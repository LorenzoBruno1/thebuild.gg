import { allChampions, loadBuild } from "@/lib/dd";
import { SITE, riotPatch } from "@/lib/seo";
import { tierlist } from "@/lib/tierlist";

// Generated from the same data as the pages, so it cannot drift. Google ignores it; other assistants may read it.
export async function GET() {
  const champs = (await Promise.all(allChampions().map(async (c) => ((await loadBuild(c.id)) ? c : null)))).filter((c) => c !== null);
  const body = `# thebuild.gg

> League of Legends builds for your live game: runes and items chosen for your champion, your lane opponent and the enemy team, from ${tierlist.games.toLocaleString("en-US")} high-elo ranked games on patch ${riotPatch(tierlist.patch)}. Player lookup by Riot ID, tier list by role and rank, item pages.

## Pages
- [Tier list](${SITE}/tier-list): every champion ranked S+ to D per role, with win rate, pick rate and games. ?role=jungle and ?rank=emerald filter it.
- [Champion builds](${SITE}/build): one page per champion at ${SITE}/build/{ChampionId}, e.g. ${SITE}/build/Jinx. Runes, items, skill order and lane matchups.
- [Items](${SITE}/item): one page per item at ${SITE}/item/{itemId}: what it does, who buys it and against whom.
- [Patch notes](${SITE}/patch): the current patch, summarised.
- [Esports](${SITE}/esport), [FAQ](${SITE}/faq).

## Citing
Numbers come from ranked Solo/Duo games read through the Riot Games API. Quote the patch and the game count with any win rate.
thebuild.gg is not endorsed by Riot Games.

## Champions with a build page
${champs.map((c) => `- [${c.name}](${SITE}/build/${c.id})`).join("\n")}
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
