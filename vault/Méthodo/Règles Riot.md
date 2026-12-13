---
type: methodo
source: developer.riotgames.com/policies/general (maj 29/05/2025), /docs/lol, /docs/portal
lu: 2026-11-27
---
# Règles Riot pour thebuild.gg

## OK
- Agrégation de stats et de builds depuis match-v5 (« Aggregate player stats »).
- Outils d'entraînement sur ses propres parties.
- Data Dragon pour les données statiques.
- Pubs sur notre site, abonnement premium **si** une offre gratuite existe et que le payant apporte une vraie valeur ajoutée.

## À risque : la reco en partie (« qui est fed »)
- « Products may not provide any game-session-specific information that would be previously unknown to the player. »
- « Products must not use or incorporate information not present in the game client that would give players a competitive edge. »
- « Apps that dictate player decisions » : non approuvé.
- **Notre argument** : le joueur saisit lui-même qui est fed, une info qu'il voit déjà dans le tableau des scores. On n'affiche rien qu'il ne connaisse pas. On propose plusieurs options avec leurs stats, pas un ordre.
- **À faire** : poser la question à Riot (support-developer.riotgames.com) **avant** de développer la partie en direct, et ne rien afficher via spectator-v5 que le joueur ne voie pas déjà en jeu.

## Interdit
- Identifier les joueurs masqués (mode streamer), désanonymiser.
- MMR/ELO maison, winrates Arena/Augments, revente de données, paris, crypto.
- Clé de dev ou personnelle pour un produit public.

## Obligatoire
- Mention : « thebuild.gg isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc. »
- Clé API côté serveur uniquement.
- Recherche par Riot ID (account-v1), pas par nom d'invocateur.
- Produit enregistré dans le Developer Portal, avec un **prototype qui fonctionne** pour obtenir la clé de production (500 req/10 s).
- Favoriser la diversité des builds : montrer plusieurs options.

## Nom
- « thebuild » : aucun conflit relevé (pas de « League » ni de « LoL »). Pas de logos Riot sauf quand c'est inévitable.
