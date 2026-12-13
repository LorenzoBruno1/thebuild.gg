# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
League of Legends players, from mid ranks up to high elo, about to play a ranked or normal game. They type their Riot ID during champion select or the loading screen to see who they are up against and what to buy. Two equal scenes (confirmed): a phone held in one hand during the 1–2 minute loading screen, and a PC second monitor kept open beside the client.

## Product Purpose
thebuild.gg turns a Riot ID into the build for this exact game: both teams, then the starting items, boots, core, situational items, runes, spells and skill order for the player's champion, adapted to the enemy composition. Each choice shows its numbers (win rate, share of high-elo players, game count) and a one-line reason. Success: in 3 seconds the player knows who is across, what to buy first, and why.

## Positioning
The build adapts to the enemy composition of the live game (anti-heal because there are 3 healers, Zhonya first because of Zed + Kha'Zix) and says why in one line, built from high-elo match data. It is cleaner, lighter and faster than OP.GG or dpm.lol. Planned: player profiles, dashboards, predicting enemy builds.

## Operating Context
- Data: Riot API (account-v1, spectator-v5, league-v4) on the server only, Data Dragon for static assets, and high-elo build aggregates produced by a separate data session (`collect.py`).
- Business model: no ads at launch (decided 2026-11-27). Ads later, in reserved slots so content never shifts. Premium later, with a mandatory free tier.

## Capabilities and Constraints
- V1: home (Riot ID + server), live game page, manual-comp build page `/build/[champion]`, error states (not found, wrong server, quota, hidden player, not in game). No login, profiles, history, tier list or in-game advice in V1.
- Riot rules: never identify hidden (streamer-mode) players; show several build options and never dictate one; no Riot logos or brand elements, only Data Dragon assets; the legal disclaimer in the footer is mandatory.
- English only at launch.
- Performance: LCP < 1.5 s on 4G, CLS < 0.05, home JS < 80 KB gzip.
- Build numbers are synthetic placeholders until the data session ships real aggregates (5 champions mocked).

## Brand Commitments
- Name: thebuild.gg.
- Personality (confirmed): precise and calm. A precision instrument, data first, confident, no gamer-RGB noise. It should stand out from OP.GG by being clean.

## Evidence on Hand
- Data Dragon 16.23.1 icons (champions, items, runes, spells) converted to WebP in `web/public/dd/`.
- Role frequencies from 1,241 real high-elo matches (`web/data/roles.json`).
- Build stats: synthetic (`web/data/builds/`). Do not present them as real anywhere public until they are replaced.
- No testimonials, user counts or press. Never invent them.

## Product Principles
1. Answer the question in this game: who is across, what to buy first, why.
2. Numbers next to every choice, with the sample size visible: never a bare recommendation.
3. Offer options, never orders.
4. Speed is a feature: server-rendered, almost no JavaScript.
5. When ads come, they take reserved space and never shift the content.

## Accessibility & Inclusion
WCAG AA contrast, full keyboard use, `prefers-reduced-motion` respected, and win rates never shown by colour alone.
