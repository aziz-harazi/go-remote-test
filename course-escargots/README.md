# Le Royaume des Coquilles

Jeu de village et d'attaque pour s'entraîner au calcul mental, seul ou à plusieurs.
Le dossier s'appelle encore `course-escargots`, le nom de la première version.

## Jouer

- **Construire** : château, mine d'or, caserne, tour de garde et bibliothèque, sur
  5 niveaux. Un chantier avance à chaque calcul réussi.
- **Attaquer** : 10 forts de plus en plus solides. On choisit sa cible et chaque bonne
  réponse frappe. Tant que la tour ennemie est debout, une erreur coûte une troupe.
- **Se battre à plusieurs** (2 à 4 joueurs, chacun sur son écran) : chacun attaque le
  village du joueur suivant. Tous les villages ont la même solidité, pour rester juste.

## Apprendre

- Après une erreur, le jeu explique une façon simple de trouver le résultat.
- Un calcul raté revient plus tard, pour être corrigé.
- Le carnet donne de 0 à 3 étoiles par table et par opération, selon les 10 dernières
  réponses, et permet de s'entraîner sur une seule d'entre elles.
- Les chantiers reprennent plus souvent ce qui pose problème.

## Progresser

- Les attaques rapportent des pièces et de l'expérience, même sans gagner.
- 7 personnages à débloquer, 5 chapeaux à acheter, 7 trophées.
- La progression est enregistrée par prénom dans le navigateur, pour l'adresse utilisée.

## Lancer le jeu

Il faut [Node.js](https://nodejs.org) 20 ou plus.

```sh
npm install
npm start
```

Ouvre l'adresse affichée. Les téléphones et tablettes du même Wi-Fi utilisent
l'adresse « Sur le même Wi-Fi ». Un joueur crée la partie, les autres entrent son code.

## Niveaux

| Niveau    | Additions et soustractions | Multiplications    |
| --------- | -------------------------- | ------------------ |
| Facile    | nombres de 2 à 20          | tables de 2 à 5    |
| Moyen     | nombres de 10 à 99         | tables de 2 à 10   |
| Difficile | nombres de 100 à 999       | 11 à 25 fois 2 à 9 |

## Code

- `src/game.js` : règles des batailles
- `src/server.js` : serveur Express et Socket.IO
- `public/village.js` : bâtiments, prix, mine et forts
- `public/questions.js` : calculs et astuces
- `public/progress.js` : niveaux, récompenses et carnet
- `public/world.js` et `public/art.js` : dessins
- `public/client.js` : page du jeu
- `npm test` : tests des règles, de la progression et d'une partie complète par WebSocket
