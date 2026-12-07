---
type: projet
maj: 2026-11-27
pour: la session Claude qui construit le site (UI)
---
# Master prompt : UI de thebuild.gg, V1

> À coller dans la session UI : « Lis et exécute `vault/Projet/Master prompt UI V1.md` ».

## Contexte
Tu construis la V1 du site **thebuild.gg**, un site de builds League of Legends au format tracker. Le dépôt est le dossier courant (remote `github.com/LorenzoBruno1/thebuild.gg`). Une autre session s'occupe de la collecte de données (`collect.py`, `data/`) : **n'y touche pas**. Le contexte produit est dans `vault/` : lis [[Kill list]], [[Idées]] et [[Règles Riot]] avant de commencer.

Le but : une interface **bien plus belle qu'OP.GG ou dpm.lol**, légère, très rapide et moderne. Elle vivra de la publicité.

## Ce que fait la V1 (et rien d'autre)
1. **Accueil** : un seul champ « Riot ID » (`Name#TAG`) et un sélecteur de serveur (EUW par défaut, mémorisé en localStorage). C'est tout. Il faut que ce soit spectaculaire.
2. **Page partie** `/game/[region]/[riotId]` :
   - Si le joueur est en partie : les **deux équipes**. Son équipe d'un côté, les adversaires en face, avec pour chacun le champion, le Riot ID, le rang solo, les sorts d'invocateur et la rune principale. Le joueur cherché est mis en avant.
   - En dessous, **le build recommandé pour son champion contre cette compo** : objets de départ, bottes, build principal dans l'ordre, objets situationnels, runes, ordre des sorts. Chaque choix affiche **son pourcentage** (winrate, part des joueurs de haut niveau qui le font, nombre de parties) et **une raison en une ligne** (« Anti-heal: 3 enemy healers », « Zed + Kha'Zix → Zhonya first »).
   - Plusieurs options au lieu d'un seul ordre (règle Riot : favoriser la diversité des builds, ne jamais « dicter »).
3. **Joueur pas en partie** : un état clair (« Not in a game right now »), un bouton pour réessayer et la possibilité de choisir un champion, puis de construire la compo adverse à la main (sélecteurs de champions). Ça mène à la même vue build. Route : `/build/[champion]`.
4. **États d'erreur soignés** : Riot ID introuvable, mauvais serveur, quota Riot dépassé (« Try again in a few seconds »), joueur masqué.

**Hors V1, ne pas faire :** login, RSO, profils et historique des joueurs, dashboard, abonnement, tier list, pages SEO de masse, conseils pendant la partie, overlay, autres langues.

## Stack (décidée, ne pas rediscuter)
- **Next.js** (App Router, dernière version stable) + **TypeScript** + **Tailwind**, dans un dossier `web/` à la racine du dépôt.
- Hébergement **Cloudflare via OpenNext**. Commence par déployer une page vide en local avec l'adaptateur pour valider que la chaîne fonctionne, *avant* de construire le reste.
- Pas de base de données, pas d'authentification en V1. N'ajoute une dépendance que si elle remplace beaucoup de code (pas de lib UI lourde ; une lib d'animation légère est OK si elle sert vraiment).
- **Anglais uniquement**, pas de dossiers i18n.

## API Riot (côté serveur uniquement)
- La clé est dans `.env` à la racine (`RIOT_API_KEY`). Lis-la dans des Route Handlers ou Server Components, **jamais côté navigateur**. C'est une clé de dev : 100 requêtes / 2 min par région, expiration toutes les 24 h.
- Envoie toujours un `User-Agent` (sinon Cloudflare côté Riot renvoie 403 / 1010).
- Gère les 429 avec `Retry-After`.
- Enchaînement (vérifié le 2026-11-27 sur une vraie partie) :
  1. `GET https://{cluster}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/{name}/{tag}` → `puuid`. Clusters : europe, americas, asia, sea.
  2. `GET https://{platform}.api.riotgames.com/lol/spectator/v5/active-games/by-summoner/{puuid}` → 404 si pas en partie. Plateformes : euw1, eun1, na1, kr, br1, la1, la2, jp1, oc1, tr1, ru, me1, sg2, tw2, vn2.
     - Champs de partie : `gameMode`, `gameQueueConfigId`, `gameStartTime`, `gameLength`, `bannedChampions`, `participants[]`.
     - Champs par participant : `championId`, `teamId` (100/200), `riotId`, `puuid`, `spell1Id`, `spell2Id`, `perks` = `{perkIds: [keystone seulement], perkStyle, perkSubStyle}`, `bot`.
     - **Joueur masqué** (mode streamer ou anonymisation) : pas de `puuid`, et `riotId` = nom du champion. Affiche « Hidden player », ne cherche jamais à l'identifier (règle Riot).
     - **Aucun rôle n'est fourni** : déduis-le (Smite = jungle, puis rôle le plus fréquent du champion, puis attribution unique par équipe). Laisse l'utilisateur corriger d'un clic.
  3. Rang : `GET https://{platform}.api.riotgames.com/lol/league/v4/entries/by-puuid/{puuid}` → prends `queueType == RANKED_SOLO_5x5`. Ça fait 9 ou 10 appels par partie : mets en cache (10 min) et charge les rangs après les équipes, en streaming, pour ne pas bloquer l'affichage.
- Mets en cache la réponse spectator environ 30 s par puuid : un rafraîchissement de page ne doit pas coûter de quota.

## Assets
- Data Dragon : `https://ddragon.leagueoflegends.com/api/versions.json` (dernière version), puis `champion.json`, `item.json`, `runesReforged.json`, `summoner.json` et les icônes.
- Télécharge les icônes au build dans `web/public/`, converties en WebP. N'utilise pas l'optimisation d'images payante de l'hébergeur.

## Données de build : format contractuel (avec des données factices pour l'instant)
La session données produira ces fichiers. En attendant, crée des **données factices réalistes dans ce format exact** pour 5 champions (Kai'Sa, Ahri, Lee Sin, Ornn, Skarner) dans `web/data/builds/`. N'invente pas un autre format : si tu as besoin d'un champ en plus, ajoute-le ici et signale-le.

`web/data/builds/{championKey}.json` (`championKey` = id Data Dragon, ex. `Kaisa`) :
```json
{
  "patch": "16.23",
  "champion": "Kaisa",
  "roles": {
    "BOTTOM": {
      "games": 1240, "winRate": 0.521, "pickRate": 0.118,
      "starter": [{ "items": [1055, 2003], "games": 1100, "winRate": 0.52, "share": 0.89 }],
      "boots": [{ "item": 3006, "games": 980, "winRate": 0.53, "share": 0.79 }],
      "core": [{ "items": [6672, 3115, 4633], "games": 610, "winRate": 0.55, "share": 0.49 }],
      "situational": [
        { "item": 3033, "when": { "enemyHealers": 2 }, "reason": "Anti-heal vs 2+ healers",
          "games": 140, "winRate": 0.56, "deltaWinRate": 0.04 }
      ],
      "runes": [{ "primary": 8000, "keystone": 8008, "perks": [9111, 9104, 8014], "secondary": 8100, "perks2": [8139, 8135],
                  "shards": [5005, 5008, 5011], "games": 700, "winRate": 0.53, "share": 0.56 }],
      "skillOrder": [{ "order": "QWEQQRQWQWRWWEEREE", "games": 900, "winRate": 0.53, "share": 0.73 }],
      "spells": [{ "spells": [4, 7], "games": 1150, "winRate": 0.52, "share": 0.93 }],
      "vs": { "238": { "games": 42, "winRate": 0.47, "note": "Zed: Zhonya-like Stasis first back" } }
    }
  }
}
```
- **Champs ajoutés par la session UI (2026-11-27), à produire aussi par la session données :**
  - `situational[].rush` (booléen, optionnel) : à acheter avant le core quand la condition `when` est remplie (ex. Zhonya contre 2 assassins).
  - `boots[].when` et `boots[].reason` (optionnels) : même format que pour les objets situationnels ; les bottes qui correspondent à la compo passent en tête.
  - Clés possibles de `when` (seuil « au moins N adversaires ») : `enemyAD`, `enemyAP`, `enemyTanks`, `enemyAssassins`, `enemyHealers`, `enemyHeavyCC`. `reason` est court (« Anti-heal ») : le site ajoute lui-même le décompte et les noms (« Anti-heal: 3 enemy healers (Soraka, Aatrox, Vladimir) »).
  - **Vraies données disponibles (session données, 2026-11-27)** : `data/builds/{championKey}.json` pour les 173 champions et `data/builds/_profiles.json`, produits par `python3 analyze.py`. Ils sont à copier dans `web/data/builds/`. Champs ajoutés : `patches` (nombre de parties par patch), `roles.*.firstItem[]`, `roles.*.items[]` (popularité de chaque objet), `skillOrder[].priority` (« Q>E>W »), `situational[].lift`. `_profiles.json` donne pour chaque champion `apShare`, `healPerMin`, `ccPerMin`, `tankPerMin` et `tags` (AP, AD, Healer, HeavyCC, Tank, Assassin), mesurés en partie : ils peuvent remplacer les listes `HEALERS` et `HEAVY_CC`.
  - **Modèle « compo entière » (session données, 2026-11-27)** : `web/data/builds/_comp_model.json`, plus `roles.*.group` et `roles.*.itemRates` dans chaque fichier champion. Référence de calcul : `predict()` dans `comp_model.py`, à porter tel quel en TS dans `recommend()`.
  - **Mise à jour 2026-11-28** : builds calculés sur les 2 derniers patchs seulement (`patches` ne liste plus que ceux-là). `_comp_model.json` ne garde que les objets validés sur 20 % de parties jamais vues et contient `validation` (quand le modèle monte un objet de 10+ points : 32 % de base, 50 % prédit, 49 % réellement acheté). Pour les supports (`UTILITY`), `core` contient 2 objets au lieu de 3.
  - **Affiché (2026-11-28)** : bloc « If your lane goes well, or badly » sous les builds (`LaneSwing` dans BuildView, `laneSwing()` dans plan.ts) : jusqu'à 2 objets par côté, au moins 10 achats et un écart d'au moins 2 erreurs types (test z). 79 rôles sur 309 en ont un.
    - On calcule 6 traits de l'équipe adverse, dans l'ordre de `features` : la moyenne de `apShare` (profils), le nombre de tags Healer, Tank, Assassin et HeavyCC (`_profiles.json`), et le nombre de champions de `ranged`.
    - `z = (traits - mean) / std`.
    - Pour chaque objet de `groups[group].items` présent dans `itemRates` : `p = sigmoid(logit(itemRates[item]) + w · z)`, avec `logit` borné à [0,01 ; 0,99].
    - Afficher les objets dont `p - itemRates` vaut au moins +3 points, avec pour raison le trait de plus forte contribution `|w_j · z_j|` et les adversaires qui le portent. Exemple : « Mortal Reminder : 10 % → 30 % of high-elo Jinx vs this comp (4 healers: Aatrox, Vladimir, Soraka, Warwick) ».
    - Remplace à terme `situational[].when`, qui ne teste qu'une condition à la fois.
  - **Selon l'avance en lane (session données, 2026-11-27)** : `roles.*.gameState` = `{lead: 1000, ahead|even|behind: {secondItem, thirdItem: {games, picks[{item, games, share, winRate}]}}, shifts[{item, slot, aheadShare, behindShare, favoredWhen}]}`. « Devant » = au moins +1000 or face à l'adversaire direct à la minute de l'achat. `vs[championId].byLaneState` = `{ahead?|behind?: {secondItem, games, of}}`, seulement quand l'échantillon suffit. C'est un plan affiché avant la partie (« if your lane goes well → X, if it goes badly → Y »), pas un conseil pendant la partie.
  - Rôle des champions : `web/data/roles.json` (nombre de parties par champion et par poste, tiré de `data/raw` par `web/scripts/role-priors.mjs`). À régénérer quand la collecte grossit.
- Tous les nombres sont des ratios entre 0 et 1, ou des comptes.
- Affiche toujours `games` : sous 30 parties, montre un badge « low sample ».
- L'adaptation à la compo (quels objets situationnels mettre en avant, et la raison affichée) se calcule **côté serveur, dans une fonction pure et testée** : `recommend(build, myRole, enemies) → { picks, reasons }`. Elle s'appuie sur des tags de profil des adversaires (AD/AP, healers, tanks, assassins, CC lourd) dérivés de Data Dragon (`tags` et `info`). C'est cette fonction qui deviendra intelligente quand les vraies données arriveront.

## Design
- Mobile d'abord, puis desktop large. Mode sombre par défaut. Typographie et hiérarchie soignées, micro-animations sobres (respecter `prefers-reduced-motion`).
- La page partie doit se comprendre en 3 secondes : qui est en face, quoi acheter en premier, pourquoi.
- Pas de clone visuel d'OP.GG, dpm.lol ni d'aucun autre site, et aucun logo ou élément de marque Riot (assets Data Dragon uniquement).
- Utilise le skill `impeccable` (ou `awwwards`) pour la direction artistique et la passe de polish, puis `jury` pour noter le résultat.
- **Emplacements de pub réservés dès maintenant** : composant `<AdSlot size="..."/>` avec une hauteur fixe (pas de saut de page, CLS ≈ 0). Un en haut, un sur le côté en desktop, un dans le contenu. Pour l'instant, un simple placeholder.
- Footer obligatoire : « thebuild.gg isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc. »

## Performance (objectifs)
- LCP < 1,5 s en 4G, CLS < 0,05, JS de l'accueil < 80 Ko gzip.
- Le gros du site en Server Components. Le JS côté navigateur seulement là où il y a une interaction (champ de recherche, correction de rôle, sélecteurs de compo manuelle).

## SEO de base
- Accueil indexable avec un vrai titre et une vraie description, Open Graph et favicon.
- `/game/*` en `noindex` (pages personnelles et éphémères). `/build/[champion]` indexable.

## Règles de travail
- **Ne jamais faire `git push`** sans que Lorenzo le demande dans son message. Committer en local, puis dire que c'est en attente de push.
- Ne pas toucher à `collect.py`, `gen_vault.py`, `data/` ni aux dossiers générés du vault (`Champions/`, `Items/`, `Runes/`).
- Toute nouvelle idée qui sort du périmètre V1 va dans `vault/Projet/Idées.md`, pas dans le code.
- Tests : la fonction `recommend()` et la déduction des rôles ont des tests. Vérifie visuellement la page partie avec une vraie partie en cours (prends un joueur Challenger EUW via `league-v4`, il y en a toujours un en partie).

## Fini quand
- [ ] Riot ID d'un joueur en partie → les deux équipes s'affichent avec champions, rangs, sorts, rune principale et rôles déduits.
- [ ] Le build recommandé s'affiche avec pourcentages et raisons, et change selon la compo adverse (testé avec 2 compos différentes).
- [ ] Les états « pas en partie », « introuvable », « joueur masqué » et « quota » sont tous gérés.
- [ ] La compo manuelle via `/build/[champion]` fonctionne.
- [ ] Lighthouse mobile ≥ 95 en performance sur l'accueil.
- [ ] Le build Cloudflare (OpenNext) passe en local.
- [ ] Tout est commité en local, rien n'est poussé.
