# Course d'escargots

Jeu de calcul mental pour s'entraîner seul ou à plusieurs (2 à 4 joueurs, chacun
sur son écran). Chaque bonne réponse fait avancer son personnage ; le premier à 10 gagne.

## Apprendre

- Après une erreur, le jeu explique une façon simple de trouver le résultat.
- Un calcul raté revient plus tard dans la course, pour être corrigé.
- Le carnet donne de 0 à 3 étoiles par table et par opération, selon les 10 dernières
  réponses, et permet de s'entraîner sur une seule d'entre elles.

## Progresser

- Chaque course rapporte des points d'expérience (XP) et des pièces, même sans gagner.
- Monter de niveau débloque des personnages ; les pièces achètent des chapeaux.
- Six trophées sont à gagner.
- La progression est enregistrée par prénom dans le navigateur, pour l'adresse utilisée.

## L'univers

Au Royaume des Coquilles, tous les animaux portent une coquille : Spirale, Bavou,
Caramel, Zigzag, Pompon, Braise et Astra. Chaque nouvelle course change de lieu : le
Grand Potager, la Forêt aux Champignons, puis la Nuit des Lucioles.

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

- `src/game.js` : règles du jeu
- `src/server.js` : serveur Express et Socket.IO
- `public/progress.js` : niveaux, récompenses et carnet
- `public/art.js` : dessins
- `public/client.js` : page du jeu
- `npm test` : tests des règles, de la progression et d'une partie complète par WebSocket
