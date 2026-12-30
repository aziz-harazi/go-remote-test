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
  Un joueur qui perd la connexion garde sa place 2 minutes.

## Apprendre

- Après une erreur, le jeu explique une façon simple de trouver le résultat.
- Un calcul raté revient plus tard, pour être corrigé.
- Le carnet donne de 0 à 3 étoiles par table et par opération, selon les 10 dernières
  réponses, et permet de s'entraîner sur une seule d'entre elles.
- Les chantiers reprennent plus souvent ce qui pose problème.

## Progresser

- Les attaques rapportent des pièces et de l'expérience, même sans gagner.
- 7 personnages à débloquer, 5 chapeaux à acheter, 7 trophées.
- La progression est enregistrée par prénom sur l'ordinateur qui fait tourner le jeu, et
  se retrouve sur tous les appareils. Il n'y a pas de mot de passe : le jeu est prévu
  pour la maison, pas pour être ouvert sur Internet.

## Lancer le jeu

Il faut [Rust](https://rustup.rs) 1.93 ou plus.

```sh
cargo run --release
```

Ouvre l'adresse affichée. Les téléphones et tablettes du même Wi-Fi utilisent
l'adresse « Sur le même Wi-Fi ». Un joueur crée la partie, les autres entrent son code.

La progression est dans `joueurs.json`, à garder pour ne rien perdre. Deux réglages
sont possibles : `PORT` (3000 par défaut) et `JOUEURS`, le chemin de ce fichier.

## Niveaux

| Niveau    | Additions et soustractions | Multiplications    |
| --------- | -------------------------- | ------------------ |
| Facile    | nombres de 2 à 20          | tables de 2 à 5    |
| Moyen     | nombres de 10 à 99         | tables de 2 à 10   |
| Difficile | nombres de 100 à 999       | 11 à 25 fois 2 à 9 |

## Code

Les règles sont en Rust. Le JavaScript ne fait qu'afficher ce que le serveur envoie.

- `src/questions.rs` : calculs, astuces et retour des erreurs
- `src/village.rs` : bâtiments, prix, mine et forts
- `src/battle.rs` : règles des batailles
- `src/progress.rs` : niveaux, récompenses et carnet
- `src/world.rs` : joueurs connectés, parties et chantiers
- `src/server.rs` et `src/store.rs` : serveur web (Axum) et sauvegarde
- `web/` : la page, incluse dans le programme compilé
- `web/dessins/` : dessins originaux en SVG, et icônes de l'application en PNG

Tests : `cargo test`
