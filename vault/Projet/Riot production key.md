# Demande de clé de production Riot

Texte prêt à coller sur developer.riotgames.com → Register Product → Production API Key.
La fiche est en anglais, comme le portail. Les passages entre crochets sont à compléter.

## Avant d'envoyer
- [ ] Site en ligne sur https://thebuild.gg, page de partie fonctionnelle
- [ ] `web/public/riot.txt` : remplacer le contenu par le code donné par le portail, puis redéployer
- [ ] Boîte `contact@thebuild.gg` créée (affichée sur /privacy et /terms), ou adresse changée dans `web/lib/brand.ts`
- [ ] Clé configurée chez l'hébergeur (`RIOT_API_KEY`)

## Product name
thebuild.gg

## Product URL
https://thebuild.gg

## Product description

thebuild.gg is a free League of Legends build website. A player enters their Riot ID; if they are in a game, the site shows both teams and a recommended build for their champion that takes into account the enemy composition and their own team. If they are not in a game, the site shows their profile: ranked tiers, and their last 20 games with champion, score, items and both teams. A player can also pick a champion and an enemy composition by hand and get the same build page.

What a build page shows:
- Runes, summoner spells and skill order, with win rate, play rate and game count.
- One recommended item build, with the reason when an item is adjusted for the composition (for example more anti-heal against several healers).
- The usual purchase order of that build, with gold costs, and what high-elo players typically buy on their first back.
- Lane advice written from champion kits (wave management, the main threat in lane), and for the enemy jungler, aggregated statistics on when junglers of that champion get their first lane kill.
- Both teams: champion, summoner spells, keystone, and for players whose name is visible, solo queue tier, LP and win rate.

Everything on the page is computed when the page loads, from data available at the start of the game and from aggregated statistics of past games. The site does not track the game in progress: it does not read gold, items, positions, cooldowns or any other live state, and it has no overlay or desktop client.

Players who hide their name for a game are shown as "Hidden player". We do not display or look up their identity or rank.

## How we use the API
- account-v1: resolve a Riot ID to a PUUID.
- spectator-v5: read the active game of the searched player (champions, spells, runes, bans, start time).
- summoner-v4: profile icon and level of the searched player.
- league-v4: ranked tiers of the searched player and solo queue rank of the visible participants of a live game; Challenger, Grandmaster and Master ladders for data collection.
- match-v5: the last 20 games of the searched player, for the profile page.
- match-v5 (matches and timelines): ranked solo games of Master+ players, to compute aggregated build statistics per champion and role. The published statistics do not identify any player.
- Data Dragon and CommunityDragon for static data and images.

Live lookups are cached in memory for a few minutes, finished games for up to a day. We keep no database of players.

## Data sample
Current statistics come from about 42,000 ranked solo games at Master tier and above, on the two most recent patches, across all regions. We plan to refresh them every patch.

## Monetization
The site is free and has no ads, accounts or paid features today. [If planned: We plan to add display advertising later. All build content will remain free.]

## Policies
- The Riot Games legal notice is shown on every page (footer) and in the terms of use.
- Privacy policy: https://thebuild.gg/privacy · Terms of use: https://thebuild.gg/terms
- No use of Riot logos or trademarks in the site name or logo.

## Contact
[Nom] · [adresse e-mail]

## Limites de débit à demander
[À estimer après la mise en ligne. Une recherche de partie consomme environ 12 requêtes : 1 compte, 1 partie, 10 rangs. Un profil en consomme environ 24 : 1 compte, 1 invocateur, 1 rang, 1 partie en cours, 1 liste, 20 parties.]
