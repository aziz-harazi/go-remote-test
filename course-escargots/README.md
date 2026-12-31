# Le Chemin des Petits Yokais

Jeu pour les enfants de 4 ans : un parcours de 20 étapes sur les couleurs, les formes,
les animaux, les lettres et les chiffres. Rien à lire : toutes les consignes sont dites.
Le dossier s'appelle encore `course-escargots`, le nom de la première version.

Le jeu précédent, **Le Royaume des Coquilles** (calcul mental), est toujours là, à
l'adresse `/grands/` ou depuis l'espace parents. Il est décrit plus bas.

## Jouer

- L'enfant choisit son yokai. Chaque yokai garde son propre parcours : un par enfant.
- Le chemin traverse 4 mondes de 5 étapes : une par thème, de plus en plus riches
  (2, 3, puis 4 réponses proposées). Une étape compte 5 questions.
- À la fin de chaque monde, on libère un ami.
- On ne perd jamais. Après une erreur, la voix nomme ce qui a été touché et repose la
  question. Pour compter, elle compte avec l'enfant. À la deuxième erreur, la bonne
  réponse brille.
- Le gros bouton haut-parleur répète la question. Elle est aussi redite après 11 secondes.

**Espace parents** : appui long (un peu plus d'une seconde) sur la roue dentée de la
carte. On peut y couper la musique, ouvrir toutes les étapes ou recommencer le parcours.

La progression est gardée dans le navigateur de l'appareil.

## Changer les voix

Les phrases sont dans `web/voix/`, un fichier MP3 par phrase, et leur texte dans
`phrases.json`. Remplacer un fichier suffit pour y mettre sa propre voix, puis relancer
le jeu. `outils/voix.py` les recrée toutes avec Piper.

Voix de synthèse : [Piper](https://github.com/OHF-Voice/piper1-gpl), modèle
`fr_FR-siwis-medium`, d'après le corpus [SIWIS](https://datashare.is.ed.ac.uk/handle/10283/2353)
(CC BY 4.0). Polices : Mochiy Pop One et Baloo 2 (SIL Open Font License 1.1).

## Lancer le jeu

Il faut [Rust](https://rustup.rs) 1.93 ou plus.

```sh
cargo run --release
```

Ouvre l'adresse affichée. Les téléphones et tablettes du même Wi-Fi utilisent
l'adresse « Sur le même Wi-Fi ».

La progression du jeu des grands est dans `joueurs.json`, à garder pour ne rien perdre. Deux réglages
sont possibles : `PORT` (3000 par défaut) et `JOUEURS`, le chemin de ce fichier.

## Le Royaume des Coquilles, le jeu des grands

Jeu de village et d'attaque pour s'entraîner au calcul mental, seul ou à plusieurs.

### Jouer

- **Construire** : château, mine d'or, caserne, tour de garde et bibliothèque, sur
  5 niveaux. Un chantier avance à chaque calcul réussi.
- **Attaquer** : 10 forts de plus en plus solides. On choisit sa cible et chaque bonne
  réponse frappe. Tant que la tour ennemie est debout, une erreur coûte une troupe.
- **Se battre à plusieurs** (2 à 4 joueurs, chacun sur son écran) : chacun attaque le
  village du joueur suivant. Tous les villages ont la même solidité, pour rester juste.
  Un joueur qui perd la connexion garde sa place 2 minutes.

### Apprendre

- Après une erreur, le jeu explique une façon simple de trouver le résultat.
- Un calcul raté revient plus tard, pour être corrigé.
- Le carnet donne de 0 à 3 étoiles par table et par opération, selon les 10 dernières
  réponses, et permet de s'entraîner sur une seule d'entre elles.
- Les chantiers reprennent plus souvent ce qui pose problème.

### Progresser

- Les attaques rapportent des pièces et de l'expérience, même sans gagner.
- 7 personnages à débloquer, 5 chapeaux à acheter, 7 trophées.
- La progression est enregistrée par prénom sur l'ordinateur qui fait tourner le jeu, et
  se retrouve sur tous les appareils. Il n'y a pas de mot de passe : le jeu est prévu
  pour la maison, pas pour être ouvert sur Internet.

### Niveaux

| Niveau    | Additions et soustractions | Multiplications    |
| --------- | -------------------------- | ------------------ |
| Facile    | nombres de 2 à 20          | tables de 2 à 5    |
| Moyen     | nombres de 10 à 99         | tables de 2 à 10   |
| Difficile | nombres de 100 à 999       | 11 à 25 fois 2 à 9 |

## Code

- `web/jeu.js` : écrans, parcours et réponses ; `web/exercices.js` : contenu des étapes
- `web/dessins.js` : personnages, animaux et décors en SVG ; `web/sons.js` : voix, bruits et musique
- `web/grands/` : la page du jeu des grands, dont les règles sont en Rust :
  `questions.rs`, `village.rs`, `battle.rs`, `progress.rs`, `world.rs`
- `src/server.rs` et `src/store.rs` : serveur web (Axum) et sauvegarde

Tests : `cargo test`
