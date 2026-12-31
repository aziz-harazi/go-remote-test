// Fabrique les exercices. Huit types, du plus guidé (reconnaître) au plus libre (écrire).
import { complete, ZONES } from "./contenu.js";
import { aRevoir, fragiles, palier } from "./etat.js";

export const melange = (liste) => {
  const c = [...liste];
  for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; }
  return c;
};
const LISTES = { m: "mots", t: "trous", p: "phrases", d: "dialogues", l: "lectures" };
export const element = (id) => { const [z, t, i] = id.split(":"); return ZONES[z][LISTES[t]][i]; };
export const ids = (z, t) => ZONES[z][LISTES[t]].map((_, i) => `${z}:${t}:${i}`);
const sansTo = (en) => en.replace(/^to /, "");
export const mots = (phrase) => phrase.replace(/[.,?!]/g, "").split(" ").map((m, i, t) => (i === 0 && !/^(I|Leo|Tom|Emma|London)$/.test(m) ? m.toLowerCase() : m));

/** Moins un élément est connu, plus il a de chances de sortir. */
const choisir = (liste, n) => liste.map((id) => [palier(id) + Math.random() * 1.6, id]).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);
const autres = (id, champ, n) => {
  const [z] = id.split(":");
  const bon = element(id)[champ];
  const verbe = element(id).en.startsWith("to ");
  const liste = melange(ZONES[z].mots.filter((m) => m[champ] !== bon)).sort((a, b) => (b.en.startsWith("to ") === verbe) - (a.en.startsWith("to ") === verbe));
  return melange(liste.slice(0, Math.max(n + 2, 5))).slice(0, n).map((m) => m[champ]);
};
const choix = (bon, faux) => melange([bon, ...faux]);

const FABRIQUES = {
  sens: (id) => { const m = element(id); return { titre: "Que veut dire ce mot ?", comp: "vocabulaire", gros: m.en, dit: m.en, bon: m.fr, choix: choix(m.fr, autres(id, "fr", 3)), bilan: `${m.en} = ${m.fr}` }; },
  mot: (id) => { const m = element(id); return { titre: "Trouve le mot anglais", comp: "vocabulaire", gros: m.fr, apres: m.en, bon: m.en, choix: choix(m.en, autres(id, "en", 3)), bilan: `${m.en} = ${m.fr}` }; },
  ecoute: (id) => { const m = element(id); return { titre: "Écoute et trouve le sens", comp: "oreille", audio: true, dit: m.en, bon: m.fr, choix: choix(m.fr, autres(id, "fr", 3)), bilan: `${m.en} = ${m.fr}` }; },
  epeler: (id) => {
    const m = element(id);
    const mot = sansTo(m.en);
    const lettres = [...mot.replace(/ /g, "")];
    const pieges = melange([..."aeioutrslnhcdm"].filter((l) => !lettres.includes(l))).slice(0, lettres.length > 8 ? 1 : 2);
    return { titre: "Écris le mot", comp: "ecriture", gros: m.fr, dit: m.en, forme: "lettres", but: lettres, modele: mot, pieces: melange([...lettres, ...pieges]), bilan: `${m.en} = ${m.fr}` };
  },
  paires: (id, z) => {
    const liste = melange([id, ...melange(ids(z, "m").filter((x) => x !== id)).slice(0, 4)]);
    return { titre: "Relie les 5 paires", comp: "vocabulaire", forme: "paires", ids: liste, bilan: "" };
  },
  trou: (id) => { const t = element(id); return { titre: "Complète la phrase", comp: "grammaire", phrase: t.en, sousTitre: t.fr, apres: complete(t), bon: t.bon, choix: choix(t.bon, t.faux), bilan: complete(t), regle: t.regle }; },
  construire: (id) => {
    const p = element(id);
    const but = mots(p.en);
    const pieges = melange(mots(melange(ZONES[id.split(":")[0]].phrases)[0].en).filter((m) => !but.some((b) => b.toLowerCase() === m.toLowerCase()))).slice(0, 2);
    return { titre: "Construis la phrase", comp: "ecriture", gros: p.fr, apres: p.en, forme: "mots", but, fin: p.en.at(-1), pieces: melange([...but, ...pieges]), bilan: p.en };
  },
  dictee: (id) => ({ ...FABRIQUES.construire(id), titre: "Écoute et reconstruis la phrase", comp: "oreille", gros: null, audio: true, dit: element(id).en, apres: null, regle: element(id).fr }),
  dialogue: (id) => { const d = element(id); return { titre: "Réponds à ton équipier", comp: "dialogue", bulle: d.en, dit: d.en, apres: d.bon, bon: d.bon, choix: choix(d.bon, d.faux), bilan: d.bon, regle: `« ${d.en} » = ${d.fr}` }; },
  lecture: (id) => { const l = element(id); return { titre: "Lis le message", comp: "lecture", texte: l.en, question: l.q, son: l.en, bon: l.bon, choix: choix(l.bon, l.faux), bilan: l.bon }; },
};
export const fabriquer = (type, id) => {
  const z = Number(id.split(":")[0]);
  return { type, id, ids: [id], ...FABRIQUES[type](id, z) };
};

// Le bon exercice pour revoir un élément, selon ce qu'on en sait déjà
export const adapte = (id) => {
  const t = id.split(":")[1];
  const p = palier(id);
  if (t === "m") return p < 1 ? "sens" : p < 2 ? melange(["mot", "ecoute"])[0] : melange(["epeler", "ecoute", "mot"])[0];
  return { t: "trou", p: p < 2 ? "construire" : "dictee", d: "dialogue", l: "lecture" }[t];
};

export const PLANS = [
  { nom: "Atterrissage", but: "Les 10 premiers mots", suite: "sens paires sens ecoute mot trou ecoute mot trou epeler", mots: [0, 10] },
  { nom: "Loot", but: "10 nouveaux mots", suite: "sens paires sens ecoute mot trou ecoute mot trou epeler", mots: [10, 20] },
  { nom: "Build", but: "Construire des phrases", suite: "trou construire trou epeler construire trou dictee epeler construire trou", mots: [0, 20] },
  { nom: "Squad", but: "Parler et comprendre", suite: "dialogue ecoute dialogue lecture construire dialogue dictee lecture dialogue dictee", mots: [0, 20] },
  { nom: "Finale", but: "Tout mélangé, 3 boucliers", suite: "mot trou dialogue construire epeler trou dictee lecture trou epeler dialogue construire", mots: [0, 20], finale: true },
];
const SOURCE = { sens: "m", mot: "m", ecoute: "m", epeler: "m", paires: "m", trou: "t", construire: "p", dictee: "p", dialogue: "d", lecture: "l" };

export function mission(z, m) {
  const plan = PLANS[m];
  const types = plan.suite.split(" ");
  const reserves = {};
  for (const s of "mtpdl") {
    const liste = s === "m" ? ids(z, "m").slice(...plan.mots) : ids(z, s);
    reserves[s] = choisir(liste, liste.length);
  }
  const questions = types.map((type) => {
    const r = reserves[SOURCE[type]];
    const id = r.shift();
    r.push(id);
    return fabriquer(type, id);
  });
  // Deux révisions des jours passés se glissent dans la mission.
  if (!plan.finale) {
    const pris = new Set(questions.map((q) => q.id));
    aRevoir().filter((id) => !pris.has(id)).slice(0, 2).forEach((id, i) => { questions[4 + i * 4] = { ...fabriquer(adapte(id), id), revision: true }; });
  }
  return questions;
}
export function entrainement() {
  const liste = [...new Set([...aRevoir(), ...fragiles(), ...melange(Object.keys(ZONES).flatMap((z) => ids(z, "m")).filter((id) => palier(id) > 0))])];
  return melange(liste.slice(0, 10)).map((id) => ({ ...fabriquer(adapte(id), id), revision: true }));
}
