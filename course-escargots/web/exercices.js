// Les exercices : ce qu'on demande, les réponses proposées, et la difficulté de chaque étape.

export const THEMES = ["couleur", "forme", "animal", "lettre", "chiffre"];
export const QUESTIONS = 5;
const mots = (texte) => texte.split(" ");

// Une ligne par monde. `choix` : nombre de réponses proposées.
const ETAPES = {
  couleur: [
    { choix: 2, liste: mots("rouge bleu jaune vert") },
    { choix: 3, liste: mots("rouge bleu jaune vert orange rose") },
    { choix: 3, liste: mots("orange rose violet marron noir blanc") },
    { choix: 4, liste: mots("rouge bleu jaune vert orange rose violet marron noir blanc") },
  ],
  forme: [
    { choix: 2, liste: mots("rond carre triangle etoile") },
    { choix: 3, liste: mots("rond carre triangle etoile coeur") },
    { choix: 3, liste: mots("triangle etoile coeur rectangle losange ovale") },
    { choix: 4, liste: mots("rond carre triangle etoile coeur rectangle losange ovale") },
  ],
  animal: [
    { choix: 2, liste: mots("chat chien vache poisson lapin") },
    { choix: 3, liste: mots("cochon mouton canard grenouille lion chat") },
    { choix: 3, liste: mots("chat chien vache cochon mouton canard grenouille"), cri: true },
    { choix: 4, liste: mots("chat chien vache cochon mouton lapin canard grenouille lion poisson elephant singe") },
  ],
  lettre: [
    { choix: 2, liste: mots("A E I O U") },
    { choix: 3, liste: mots("A L M O P S T R") },
    { choix: 3, liste: mots("B C D F G H J K N V Z") },
    { choix: 4, liste: mots("A B C D E F G H I J K L M N O P Q R S T U V W X Y Z") },
  ],
  chiffre: [
    { choix: 2, liste: mots("1 2 3") },
    { choix: 3, liste: mots("1 2 3 4"), compter: true },
    { choix: 3, liste: mots("3 4 5 6 7") },
    { choix: 4, liste: mots("2 3 4 5 6"), compter: true },
  ],
};
// Trop proches pour être proposés ensemble à 4 ans
const PROCHES = mots("rond-ovale carre-losange carre-rectangle O-Q M-N I-J I-L C-G E-F P-B P-R V-W U-V 6-9");

export const etape = (numero) => {
  const theme = THEMES[numero % THEMES.length];
  const monde = Math.floor(numero / THEMES.length);
  return { theme, monde, ...ETAPES[theme][monde] };
};
export const NOMBRE_ETAPES = THEMES.length * 4;

export function melange(liste) {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}
const proches = (a, b) => PROCHES.includes(`${a}-${b}`) || PROCHES.includes(`${b}-${a}`);

/** Les réponses à trouver pendant une étape, sans deux fois la même à la suite. */
export function tirage({ liste }) {
  const suite = melange(liste);
  while (suite.length < QUESTIONS) suite.push(melange(liste).find((x) => x !== suite.at(-1) && x !== suite.at(-2)));
  return suite.slice(0, QUESTIONS);
}

/** Une question complète : la bonne réponse, les choix, et les phrases à dire. */
export function question(etape, bonne) {
  const choix = [bonne];
  for (const x of melange(etape.liste)) {
    if (choix.length < etape.choix && !choix.includes(x) && !choix.some((y) => proches(x, y))) choix.push(x);
  }
  const chose = etape.compter ? melange(["luciole", "gateau", "champignon"])[0] : null;
  const consigne = chose ? `combien-${chose}` : etape.cri ? `cri-${bonne}` : `q-${etape.theme}-${bonne}`;
  return { theme: etape.theme, bonne, choix: etape.theme === "chiffre" ? choix.sort((a, b) => a - b) : melange(choix), chose, consigne };
}
export const nomDe = (theme, x) => `c-${theme}-${x}`;
