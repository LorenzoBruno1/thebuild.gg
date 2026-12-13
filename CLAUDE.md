# Instructions pour Claude sur ce dépôt

Deux personnes travaillent ici, chacune avec son Claude : Emma (design et interface) et Lorenzo (données et serveur, propriétaire du dépôt). Les règles complètes sont dans [README.md](README.md), section « Travailler à deux ». Lis-la avant toute opération Git. En résumé :

- **Jamais de commit ni de push sur `main`.** Travaille sur une branche `front/<sujet>` ou `back/<sujet>`, créée depuis un `main` à jour (`git fetch origin`, puis `git switch -c <branche> origin/main`).
- **Au début d'une session**, vérifie que les garde-fous sont actifs : `git config core.hooksPath` doit répondre `.githooks`. Sinon, lance `git config core.hooksPath .githooks`.
- **Un commit par changement cohérent**, message en anglais à l'impératif, comme l'historique. Pas un commit géant en fin de journée.
- **Pousse la branche à la fin de chaque session**, même s'il reste moins de 10 commits en attente. L'envoi automatique n'est qu'un filet de sécurité.
- **Pour Emma : pousse après chaque commit**, sans attendre la fin de la session, pour que les fusions restent petites. Sur son ordinateur, vérifie que `git config thebuild.pushEvery` répond `1`, sinon règle-le.
- **Avant d'ouvrir une demande de fusion**, lance depuis `web/` : `npx tsc --noEmit -p .`, `npm test`, `npx next build`. Dis clairement si l'un échoue.
- **Reste dans le domaine de ta personne.** Si le changement demandé touche le domaine de l'autre (voir le tableau du README), signale-le avant de modifier. `web/migrations/` et le déploiement sont réservés à Lorenzo.
- **En cas de conflit de fusion** dans le domaine de l'autre, ne tranche pas : arrête-toi et montre les deux versions.
- **Aucun secret dans le dépôt**, qui est public. Les variables sont listées dans `web/.env.example`.
- Emma ne connaît pas Git : explique ce que tu fais en mots simples, sans jargon, et ne lui demande jamais de taper une commande Git.

Pour le code du site, lis aussi [web/AGENTS.md](web/AGENTS.md) : cette version de Next.js diffère de celle que tu connais.
