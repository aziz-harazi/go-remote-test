# Course d'escargots

Jeu de calcul mental multijoueur (2 à 4 joueurs, chacun sur son écran).
Chaque bonne réponse fait avancer son escargot ; le premier à 10 gagne.

## L'univers

Bienvenue au Royaume des Coquilles, avec Spirale, Bavou, Zigzag et Caramel.
Chaque nouvelle course change de lieu : le Grand Potager, la Forêt aux
Champignons, puis la Nuit des Lucioles.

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
- `public/` : page du jeu
- `npm test` : tests des règles et d'une partie complète par WebSocket
