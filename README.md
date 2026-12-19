# thebuild.gg

Le build parfait pour chaque situation sur League of Legends : profils de joueurs, parties en direct, tier list et builds par champion.

- `web/` : le site (Next.js, déployé sur Cloudflare). Détails techniques dans [web/README.md](web/README.md).
- `collect.py`, `analyze.py`, `comp_model.py` : la collecte et l'analyse des parties qui alimentent les builds.
- `matchups.py` : les duels par voie (toutes nos parties classées) pour `/counters` et `/matchup`. `pros_pages.py` : les pages `/pro`. `collect_aram.py` puis `aram.py` : les parties ARAM, puis `/aram` et `/aram/<champion>` (les pages restent cachées tant que `web/data/aram/` est vide). `runes_stats.py` : les runes une par une (keystones, choix de chaque rune, runes selon l'adversaire, runes des pros) pour `/runes/<champion>`.
- `DESIGN.md`, `PRODUCT.md` : les règles de design et le cadrage produit.

## Travailler à deux

Deux personnes travaillent sur ce dépôt, chacune avec son Claude.

| Qui | Domaine | Dossiers |
|---|---|---|
| Emma | Design et interface | `web/components/`, `web/app/globals.css`, l'affichage des pages dans `web/app/` |
| Lorenzo | Données et serveur | `web/lib/`, `web/app/api/`, `web/migrations/`, `web/wrangler.jsonc`, les scripts Python |

Chacun peut toucher au domaine de l'autre quand c'est nécessaire, mais le prévient avant.

### Les quatre règles

1. **`main` est la version propre.** Personne n'écrit dedans directement. Elle doit toujours fonctionner.
2. **Chaque sujet a sa branche.** Une branche est une copie de travail à part. Son nom commence par le domaine : `front/courbe-lp`, `back/connexion-riot`.
3. **Une branche est courte.** Un sujet, quelques jours au plus, puis elle rejoint `main`. Les longues branches créent des conflits.
4. **On rejoint `main` par une demande de fusion** (« pull request ») sur GitHub. Lorenzo la valide.
5. **Emma envoie presque à chaque modification.** Son Claude envoie sa branche sur GitHub après chaque sauvegarde, sans attendre la fin de la session. Lorenzo voit ainsi son travail au fil de l'eau, et les fusions restent petites et simples.

### Une journée type, sans connaître Git

Tu n'as aucune commande à taper. Tu dis à Claude ce que tu veux, avec ces phrases :

| Tu dis | Ce que Claude fait |
|---|---|
| « On commence » | Récupère la dernière version de `main` et ouvre une branche pour le sujet du jour. |
| « Sauvegarde » | Enregistre l'état actuel (un « commit ») avec une description de ce qui a changé, puis l'envoie aussitôt sur GitHub (règle 5). |
| « Envoie » | Envoie ta branche sur GitHub. Ton travail est alors à l'abri, même si le Mac tombe en panne. |
| « C'est fini, propose-le » | Envoie la branche et ouvre la demande de fusion pour Lorenzo. |

Si tu oublies « Envoie », ce n'est pas grave : l'envoi se fait tout seul (voir plus bas), et Claude envoie toujours à la fin d'une session.

### Les automatismes

Trois sécurités tournent sans qu'on y pense. Elles ne laissent aucun programme ouvert en mémoire : elles s'exécutent une seconde au moment d'une sauvegarde, puis s'arrêtent.

- **Envoi automatique.** Dès qu'une branche compte 10 sauvegardes non envoyées, elle part sur GitHub en arrière-plan. Une nouvelle branche part dès sa première sauvegarde. Git n'envoie que ce qui a changé, donc c'est rapide même avec de gros fichiers.
- **Pas d'accident sur `main`.** Une sauvegarde faite directement sur `main` est refusée.
- **Pas de fichier dangereux.** Les fichiers de secrets (`.env`, `.dev.vars`) et les fichiers de plus de 5 Mo sont refusés.

À faire une seule fois sur chaque ordinateur, après avoir récupéré le dépôt :

```sh
git config core.hooksPath .githooks
```

Pour changer le rythme d'envoi : `git config thebuild.pushEvery 5` (0 pour le couper). Sur l'ordinateur d'Emma, il est réglé à `1` : chaque sauvegarde part tout de suite.

### Quand vos deux travaux se touchent

- **Une nouvelle donnée à afficher.** Vous vous mettez d'accord sur sa forme : un type TypeScript dans `web/lib/`. Lorenzo la fournit, Emma l'affiche. En attendant la vraie donnée, le mode fictif (`RIOT_MOCK=1`) permet de dessiner l'écran.
- **La base de données.** Seul Lorenzo crée les fichiers de `web/migrations/`. Un fichier fusionné n'est plus jamais modifié : on en ajoute un nouveau.
- **La mise en ligne.** Seul Lorenzo déploie, et toujours depuis `main`.
- **Un conflit.** Si Git signale que vous avez modifié les mêmes lignes, Claude s'arrête et vous montre les deux versions. Il ne choisit pas à votre place quand le conflit est dans le domaine de l'autre.

### Les secrets

Les clés ne vont jamais dans le dépôt, qui est public. Copie `web/.env.example` en `web/.env.local` et demande les valeurs à Lorenzo par un canal privé.

### Vérifier avant de proposer

Depuis `web/` :

```sh
npx tsc --noEmit -p .   # les types
npm test                # les tests
npx next build          # la compilation
```

## Données attendues par l'interface

Les parties brutes sont trop lourdes pour passer d'un ordinateur à l'autre : elles restent sur le PC de Lorenzo. Cette liste dit ce que l'interface attend et où le déposer. Emma produit ces fichiers depuis le PC de Lorenzo, puis les envoie sur une branche comme le reste. Quand un besoin est rempli, cocher sa case.

**Où en sont les parties (Lorenzo, 7 décembre)** : environ 130 000 parties sur le PC de Lorenzo.
- Master+ : 53 600 parties avec leur déroulé minute par minute (`data/raw`).
- Fer à Diamant : environ 11 000 parties par rang, sans ce déroulé (`data/ranked`).
- Pros : toutes les parties du patch 16.23 des comptes listés dans `web/data/pros.json` (`data/pros`), collecte en cours.

Les fichiers actuels de `web/data/builds/` ne viennent encore que du Master+.

**Récupérer les parties sur un autre ordinateur** : elles sont en ligne dans le stockage R2 de Cloudflare (bucket `thebuild-data`, environ 4 Go), regroupées en paquets par dossier et par jour.
1. Une seule fois : Lorenzo t'ajoute à son compte Cloudflare avec un accès au stockage R2. Ensuite, depuis `web/` : `npx wrangler login`.
2. Depuis la racine du dépôt : `python3 data_sync.py pull`. Ne télécharge que ce qui manque. La première fois, compter quelques minutes.
3. Lorenzo lance `python3 data_sync.py push` après chaque collecte.

**Par ordre de priorité**, ce dont l'interface a besoin :

| # | Besoin | Bloqué par | Qui |
|---|---|---|---|
| 1 | Tier list par rang | Rien : les 15 000 parties par rang suffisent. Il reste à lancer `analyze.py` par rang. | Lorenzo (calcul), Emma (affichage) |
| 2 | Builds par rang sur la fiche champion | Le même calcul que le 1. Voir la section 5. | Lorenzo, puis Emma |
| 3 | Pro builds | Une liste de comptes pros vérifiés et une clé Riot permanente. | Lorenzo |
| 4 | E-sport | Le choix d'une source. | Lorenzo et Emma |
| 5 | Chemins de jungle | Livré, sauf l'ordre des camps, impossible à mesurer. | Fait |
| 6 | Moyennes par rang pour l'analyse de partie | Livré pour Fer → Diamant (Master+ manque). Voir la section 6. | Fait |

Seuls les fichiers résumés vont dans le dépôt (quelques Ko à quelques Mo, dans `web/data/`), jamais les parties brutes. Les formats ci-dessous sont des propositions : s'ils changent, le dire dans la demande de fusion pour que l'interface suive.

### 1. Tier list par rang

- [ ] **Besoin** : sur la page d'accueil, choisir le rang d'où la tier list est vue (Fer, Bronze, Argent, Or, Platine, Émeraude, Diamant, Master+), avec Platine présélectionné.
- **Aujourd'hui** : la collecte couvre maintenant tous les rangs (environ 15 000 parties par rang), mais `web/data/tierlist.json` ne décrit encore que le Master+ : les calculs n'ont pas été relancés par rang.
- **Volume** : 15 000 parties par rang, c'est environ 900 parties pour un champion très joué dans son rôle (Ahri mid : 2 572 sur 42 100 aujourd'hui), mais quelques dizaines pour un champion rare. Garder `minGames` dans chaque fichier : l'interface masque les champions sous ce seuil. 50 par rang paraît un bon point de départ.
- **Ce qu'il faut produire** : des parties classées par rang (collecte), puis un fichier par rang avec exactement le format de `web/data/tierlist.json` :
  - `web/data/tierlist/IRON.json`, `BRONZE.json`, `SILVER.json`, `GOLD.json`, `PLATINUM.json`, `EMERALD.json`, `DIAMOND.json`, `MASTER.json` (Master et au-dessus).
  - Chaque fichier : `{ patch, games, minGames, rows: [{ id, role, g, wr, pr, score, counters, rank, tier }], picks }`.
- **Comment** : `web/scripts/tierlist.mjs` sait déjà calculer ce fichier à partir de `web/data/builds/*.json`. Il faut des builds calculés par rang (`analyze.py` sur les parties d'un seul rang), puis le lancer une fois par rang.
- **Tant que c'est vide** : l'accueil n'affiche que la tier list Master+ et ne propose pas de choix de rang.
- **Livré (Lorenzo, 7 décembre)** : les 8 fichiers sont dans `web/data/tierlist/`, au format exact de `tierlist.json`, patch 16.23. Fer à Diamant : environ 10 400 parties par rang et 210 à 218 lignes champion-rôle chacun. `MASTER.json` est une copie de `tierlist.json`. `minGames` vaut 100, comme le Master+. Pour les recalculer quand la collecte avance : `python3 tierlist_ranks.py` (environ 1 minute).
  - Seuls ces champs sont calculés par rang : parties, victoires, taux de pick et contres. Les builds par rang (section 5) demandent les timelines des parties, que la collecte par rang ne télécharge pas.

### 2. Chemins de jungle

- [ ] **Besoin** : sur la fiche d'un jungler, dessiner sur la carte par quel camp il commence, dans quel ordre il fait ses camps, et où il va gank en premier.
- **Aujourd'hui** : `web/data/builds/_junglers.json` donne par champion `games`, `firstKill`, `before4`, `lanes` et `byKeystone`. La carte montre donc seulement la part des kills par lane avant 10:00.
- **Ce qu'il faut ajouter** dans `_junglers.json`, pour chaque champion, à partir des timelines des parties :
  - `routes` : les 3 chemins les plus joués, du plus fréquent au moins fréquent. Chaque chemin : `{ "camps": ["red", "krugs", "raptors", ...], "games": 412, "winRate": 0.521 }`.
  - Noms de camps attendus par la carte : `blue`, `gromp`, `wolves`, `raptors`, `red`, `krugs`, `scuttleTop`, `scuttleBot`. L'ordre est celui dans lequel les camps sont tués, jusqu'au premier retour à la base ou au premier gank.
  - `firstGank` : pour chaque lane, la part des parties où le premier gank y va et le taux de victoire qui suit : `{ "TOP": { "share": 0.24, "winRate": 0.512 }, "MIDDLE": {...}, "BOTTOM": {...} }`.
- **Tant que c'est vide** : la carte reste comme aujourd'hui, sans chemin dessiné. Le composant `web/components/JungleMap.tsx` accepte déjà des chemins (`routes`) ; la page `/jungle-demo` les montre avec des exemples inventés.
- **Livré (Lorenzo, 7 décembre)** : dans `_junglers.json`, chaque champion a maintenant `firstGank` (comme demandé, `{ share, winRate }` par lane) et `starts` : le camp de départ, nommé comme côté bleu (`blue`, `gromp`, `wolves`, `raptors`, `red`, `krugs`), avec `{ share, winRate }`. Le type est `Ganks` dans `web/lib/plan.ts`.
  - `firstGank` est le premier kill auquel le jungler participe avant 10:00 : un gank réussi. Un gank raté ne laisse aucune trace dans les données de Riot.
  - **`routes` n'est pas livré, et ne peut pas l'être** : Riot n'enregistre pas les camps tués et ne donne la position des joueurs qu'une fois par minute. À 2:00 et 3:00, la moitié des junglers sont entre deux camps, donc l'ordre des camps ne se mesure pas. Le camp de départ, lui, est fiable : à 1:00, 94 % des junglers sont à un camp.

### 3. E-sport (accueil)

- [ ] **Besoin** : sur l'accueil, un bloc « E-sport » avec les derniers résultats et les prochains matchs des grandes ligues (LEC, LCK, LFL…).
- **Aujourd'hui** : aucune donnée e-sport. `web/data/esports.json` existe mais sa liste est vide, donc le bloc ne s'affiche pas.
- **Ce qu'il faut produire** : `web/data/esports.json`, avec les matchs du plus ancien au plus récent (6 affichés) :
  - `{ "updated": "2026-12-07T10:00:00Z", "matches": [{ "league": "LEC", "date": "2026-12-06T17:00:00Z", "a": "Nom équipe 1", "b": "Nom équipe 2", "score": [2, 1] }] }`
  - `score` est absent pour un match pas encore joué : le bloc affiche alors l'heure.
- **Source à choisir avec Lorenzo** : il n'y a pas d'API officielle Riot ouverte pour l'e-sport. Tant que la source n'est pas décidée, ne rien remplir à la main avec des résultats non vérifiés.

### 4. Pro builds (accueil)

- [ ] **Besoin** : sur l'accueil, à côté de l'e-sport, les dernières parties classées de joueurs pros : champion, adversaire, score, rune principale, objets.
- **Aujourd'hui** : aucune liste de comptes de joueurs pros. `web/data/probuilds.json` existe mais sa liste est vide, donc le bloc ne s'affiche pas.
- **Comment ça marche** :
  1. Remplir `web/data/pros.json` avec les comptes suivis, un par ligne : `{ "name": "Pseudo", "team": "Équipe", "region": "EUW", "riotId": "Nom#TAG" }`. N'ajouter que des comptes vérifiés.
  2. Lancer `node scripts/probuilds.mjs` depuis `web/`, avec une clé Riot valide (`RIOT_API_KEY`). Il charge la dernière partie classée de chaque compte et écrit `web/data/probuilds.json`.
     - En local, c'est automatique : `npm run dev` le lance en arrière-plan à chaque démarrage, comme la mise à jour du patch et des objets, sauf si le fichier a moins de 15 minutes. Le site n'attend pas : l'accueil se met à jour tout seul quand le fichier est écrit. Journal : `web/.data/probuilds.log`.
     - Il ne redemande à Riot que les parties nouvelles et garde les identifiants des comptes dans `web/.data/pro-puuids.json` (non versionné) : environ 15 secondes au lieu de 30.
  3. En production : le relancer toutes les 10 minutes (tâche planifiée, domaine de Lorenzo) et élargir la liste.
- **Format écrit** dans `web/data/probuilds.json` (les plus récentes d'abord, 6 affichées) :
  - `{ "patch": "16.23", "updated": "...", "games": [{ "player": "Pseudo", "team": "Équipe", "region": "EUW", "at": "2026-12-07T08:00:00Z", "champion": "Ahri", "vs": "Syndra", "win": true, "kda": [7, 2, 9], "keystone": 8112, "items": [6655, 3020, 4645] }] }`
- **Testé sur un compte réel** (une partie chargée correctement). Les clés Riot de développement expirent au bout de 24 h : en production il faudra une clé permanente.
- **Pour voir le rendu** des deux blocs avec des exemples inventés : page `/pro-demo`.

### 5. Builds par rang (fiche champion)

- [ ] **Besoin** : sur la fiche d'un champion, pouvoir voir le build d'un rang précis (par défaut : tous les rangs, ou Émeraude+). Un joueur Argent ne joue pas comme un joueur Master.
- **Aujourd'hui** : un seul fichier par champion, `web/data/builds/<Champion>.json`, calculé sur le Master+.
- **Ce qu'il faut produire** : le même format, un dossier par rang : `web/data/builds/<RANG>/<Champion>.json` (rangs nommés comme pour la tier list), plus un dossier `ALL` pour tous les rangs réunis. Le dossier actuel reste en place tant que l'interface n'a pas basculé.
- **Attention au poids** : 8 rangs × 176 champions, c'est environ 1 400 fichiers. Si c'est trop lourd pour le dépôt, c'est le bon moment pour le stockage partagé (D1 ou R2) : l'interface lira alors les builds depuis là, et on en reparle avant de changer le format.
- **Tant que c'est vide** : la fiche champion garde le build Master+ et ne propose pas de choix de rang.

### 6. Moyennes par rang (analyse de partie)

- [x] **Besoin** : en haut de l'analyse d'une partie, le menu « Comparé à » doit pouvoir comparer le joueur à la moyenne d'un rang (par exemple : ton score de vision de Platine face à celui d'un Émeraude).
- **Aujourd'hui** : les cartes Combat, Vision et Économie (ou Utilité pour un support) comparent le joueur aux neuf autres joueurs de la partie. Les rangs sont dans le menu, grisés avec la mention « bientôt ».
- **Ce qu'il faut produire** : un fichier `web/data/benchmarks/<RANG>.json` par rang (rangs nommés comme pour la tier list). Pour chaque poste (`TOP`, `JUNGLE`, `MIDDLE`, `BOTTOM`, `UTILITY`), des valeurs par minute de jeu et les centiles 25, 50 et 75 des chiffres suivants :
  - dégâts aux champions ;
  - participation aux kills ;
  - morts ;
  - score de vision ;
  - balises posées ;
  - balises de contrôle achetées ;
  - CS ;
  - or ;
  - dégâts aux bâtiments ;
  - soins et boucliers sur les alliés ;
  - temps de contrôle infligé.
- **Format proposé** : `{ "UTILITY": { "visionScore": { "p25": 1.6, "p50": 2.0, "p75": 2.5 }, ... }, ... }`, avec le nombre de parties par poste.
- **Livré (7 décembre)** : `web/scripts/benchmarks.py` lit les archives `ranked/<RANG>/*.tar` du stockage R2 `thebuild-data` et écrit `web/data/benchmarks/<RANG>.json` (centiles 5 à 95 de chaque chiffre, par poste, par minute de jeu sauf la participation aux kills ; environ 10 900 parties par rang). Il manque le Master+ : le stockage n'a pas encore de dossier `ranked/MASTER`.

