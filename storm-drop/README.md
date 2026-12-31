# Storm Drop

Jeu en 3D pour apprendre l'anglais au collège (à partir de 11 ans). La tempête monte :
chaque bonne réponse construit un étage pour rester au-dessus.
L'ambiance s'inspire des battle royale, sans armes, sans achat et sans tirage au sort.

## Jouer

- **L'île** : 8 zones de 5 missions. La dernière mission d'une zone, la Finale, ouvre la
  zone suivante. Elle est accessible tout de suite : un joueur à l'aise peut avancer vite.
- **Une partie** : 10 à 12 exercices, 4 boucliers (3 en Finale). Une erreur coûte un
  bouclier et l'exercice revient un peu plus loin. Les bonnes réponses à la suite font
  passer la rampe du bois à la brique, puis au métal.
- **Récompenses** : l'XP débloque tenues, sacs à dos et danses, connus d'avance dans le Pass.
- **Quêtes** : trois par jour, différentes chaque jour.

## Apprendre

| Zone          | Thème              | Grammaire                         |
| ------------- | ------------------ | --------------------------------- |
| Spawn Town    | se présenter       | be, possessifs                    |
| Loot Factory  | objets, nombres    | have got, pluriels                |
| School Base   | école, journée     | présent simple                    |
| Snack Shack   | nourriture         | some, any, much, many, would like |
| Wild Woods    | animaux, nature    | can, comparatifs                  |
| Turbo Stadium | sports, loisirs    | présent en -ing                   |
| Neon City     | ville, directions  | there is, impératif, must         |
| Storm Peak    | aventures          | passé simple, be going to         |

- **10 types d'exercices** : sens d'un mot, mot à trouver, écoute, paires, orthographe, phrase à
  trou, phrase à construire, dictée, dialogue et lecture.
- **Du guidé au libre** : on reconnaît un mot, puis on l'entend, puis on l'écrit.
- **Révision espacée** : ce qui est raté revient vite ; ce qui est su revient après 1, 2,
  4, 9 puis 21 jours. Un mot est « maîtrisé » après plusieurs réussites sur plusieurs jours.
- Après chaque phrase à trou, la règle est expliquée en français.

La page **Progrès** montre les mots maîtrisés, la réussite par compétence, l'XP des
14 derniers jours, l'avancée de chaque zone et la liste de ce qu'il faut retravailler.

## Lancer le jeu

Il faut [Rust](https://rustup.rs) 1.93 ou plus.

```sh
cargo run --release
```

Ouvre l'adresse affichée, aussi depuis un autre appareil du même Wi-Fi. La progression est
enregistrée par pseudo dans `parties/` et se retrouve sur tous les appareils. Il n'y a pas
de mot de passe : le jeu est prévu pour la maison, pas pour Internet.
Réglages possibles : `PORT` (3001 par défaut) et `PARTIES`, le dossier des sauvegardes.

## Code

- `web/contenu.js` : tout l'anglais ; ajouter une ligne à la fin d'une liste suffit
- `web/exos.js` : fabrication des exercices ; `web/etat.js` : XP, mémoire, quêtes, pass
- `web/monde.js` et `web/heros.js` : île, montée et personnages en 3D (three.js)
- `web/jeu.js` : écrans et déroulé ; `web/sons.js` : voix, bruitages et musique
- `src/lib.rs` : serveur web et sauvegardes
- `outils/voix.py` : crée les voix manquantes après un ajout de contenu

Tests : `cargo test`

## Crédits

Voix de synthèse [Piper](https://github.com/OHF-Voice/piper1-gpl), modèles Cori, John et
Kristin (domaine public). [three.js](https://threejs.org) (MIT). Polices Passion One et
Barlow Condensed (SIL Open Font License 1.1).
