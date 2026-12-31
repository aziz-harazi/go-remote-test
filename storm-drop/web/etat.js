// La progression du joueur : XP, étoiles, mémoire de chaque mot, quêtes, tenues.

export const COMPETENCES = {
  vocabulaire: "Vocabulaire", oreille: "Compréhension orale", grammaire: "Grammaire", ecriture: "Écriture", lecture: "Lecture", dialogue: "Conversation",
};
const CLE = "storm-drop";
const vide = () => ({
  nom: "", xp: 0, majLe: 0, secondes: 0, combo: 0, jours: {}, etoiles: {}, mem: {}, comp: {},
  tenue: "rookie", sac: "aucun", danse: "salut", quetes: null, musique: true, effets: true,
});
export let etat = vide();
let serveur = false;
const adresse = () => `api/joueurs/${encodeURIComponent(etat.nom.toLowerCase())}`;

const local = () => {
  try { return JSON.parse(localStorage.getItem(CLE)); } catch { return null; }
};
/** Retrouve le dernier joueur de cet appareil. */
export async function ouvrir() {
  serveur = await fetch("api/etat").then((r) => r.ok && r.json()).then((r) => r?.jeu === "storm-drop").catch(() => false);
  const connu = local();
  if (connu?.nom) await prendre(connu.nom);
  return serveur;
}
/** Prend la partie la plus récente entre cet appareil et le serveur de la maison. */
export async function prendre(nom) {
  const ici = local();
  let choix = ici?.nom.toLowerCase() === nom.toLowerCase() ? ici : null;
  etat = { ...vide(), nom };
  if (serveur) {
    const la = await fetch(adresse()).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (la && (!choix || la.majLe > choix.majLe)) choix = la;
  }
  if (choix) etat = { ...vide(), ...choix };
  garder();
}
let attente = 0;
export function garder() {
  etat.majLe = Date.now();
  const texte = JSON.stringify(etat);
  try { localStorage.setItem(CLE, texte); } catch { /* stockage indisponible */ }
  if (!serveur || !etat.nom) return;
  clearTimeout(attente);
  const url = adresse();
  attente = setTimeout(() => fetch(url, { method: "PUT", headers: { "content-type": "application/json" }, body: texte }).catch(() => {}), 300);
}
export const oublier = () => { clearTimeout(attente); etat = vide(); try { localStorage.removeItem(CLE); } catch { /* idem */ } };

/* ---------- Dates ---------- */
export const jour = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const ilYa = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return jour(d); };
export const numeroJour = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
export function serie() {
  let n = 0;
  const debut = etat.jours[jour()]?.rep ? 0 : 1;
  while (etat.jours[ilYa(debut + n)]?.rep) n++;
  return n;
}
const aujourdhui = () => (etat.jours[jour()] ??= { xp: 0, rep: 0, ok: 0 });

/* ---------- XP et niveaux ---------- */
const cout = (n) => 250 + 25 * (n - 1);
export function niveau(xp = etat.xp) {
  let n = 1;
  while (xp >= cout(n)) xp -= cout(n++);
  return { n, xp, sur: cout(n) };
}
export function gagnerXp(points) {
  etat.xp += points;
  aujourdhui().xp += points;
}

/* ---------- Mémoire : 6 paliers, et une date de révision qui s'éloigne à chaque réussite ---------- */
const DELAIS = [0, 1, 2, 4, 9, 21];
export const palier = (id) => etat.mem[id]?.b ?? 0;
export const vu = (id) => id in etat.mem;
export const maitrise = (id) => palier(id) >= 3;
export function noter(ids, competence, juste) {
  for (const id of ids) {
    const m = (etat.mem[id] ??= { b: 0, j: 0, ok: 0, ko: 0 });
    m[juste ? "ok" : "ko"]++;
    // Revoir dix fois un mot le même jour ne le fait pas monter dix fois.
    if (!juste) m.b = Math.max(0, m.b - 2);
    else if (m.b < 2 || m.j <= numeroJour()) m.b = Math.min(5, m.b + 1);
    m.j = numeroJour() + (juste ? DELAIS[m.b] : 0);
  }
  const c = (etat.comp[competence] ??= [0, 0]);
  c[juste ? 0 : 1]++;
  const d = aujourdhui();
  d.rep++;
  if (juste) d.ok++;
}
/** Ce qu'il faut revoir : les plus fragiles d'abord. */
export const aRevoir = () => Object.entries(etat.mem).filter(([, m]) => m.j <= numeroJour() && (m.ko || m.b > 1) && m.b < 5).sort((a, b) => a[1].b - b[1].b || b[1].ko - a[1].ko).map(([id]) => id);
export const fragiles = () => Object.entries(etat.mem).filter(([, m]) => m.ko && m.b < 3).sort((a, b) => a[1].b - b[1].b || b[1].ko - a[1].ko).map(([id]) => id);

/* ---------- Missions ---------- */
export const MISSIONS = 5;
export const etoiles = (z, m) => etat.etoiles[`${z}-${m}`] ?? 0;
export const zoneOuverte = (z) => z === 0 || etoiles(z - 1, MISSIONS - 1) > 0;
// La mission finale est ouverte dès l'entrée dans la zone : un joueur à l'aise peut la tenter tout de suite.
export const missionOuverte = (z, m) => zoneOuverte(z) && (m === 0 || m === MISSIONS - 1 || etoiles(z, m - 1) > 0);

/* ---------- Quêtes du jour ---------- */
const QUETES = [
  { id: "missions", texte: "Termine 2 missions", but: 2 }, { id: "juste", texte: "Donne 20 bonnes réponses", but: 20 },
  { id: "oreille", texte: "Réussis 5 écoutes", but: 5 }, { id: "grammaire", texte: "Réussis 5 phrases à trou", but: 5 },
  { id: "ecriture", texte: "Construis 5 phrases ou mots", but: 5 }, { id: "combo", texte: "Fais un combo de 6", but: 6 },
  { id: "revision", texte: "Fais 1 entraînement", but: 1 }, { id: "parfait", texte: "Finis une mission avec 3 étoiles", but: 1 },
];
export const XP_QUETE = 80;
export function quetes() {
  if (etat.quetes?.jour !== jour()) {
    const n = numeroJour();
    const choix = [0, 3, 6].map((d) => (n + d) % QUETES.length);
    etat.quetes = { jour: jour(), faites: Object.fromEntries(choix.map((i) => [QUETES[i].id, 0])) };
  }
  return QUETES.filter((q) => q.id in etat.quetes.faites).map((q) => ({ ...q, fait: Math.min(q.but, etat.quetes.faites[q.id]) }));
}
/** Avance une quête. Répond la quête si elle vient d'être finie. */
export function avancer(id, combien = 1, exact = false) {
  const q = quetes().find((x) => x.id === id);
  if (!q || q.fait >= q.but) return null;
  etat.quetes.faites[id] = exact ? Math.max(q.fait, combien) : q.fait + combien;
  if (etat.quetes.faites[id] < q.but) return null;
  gagnerXp(XP_QUETE);
  return q;
}

/* ---------- Pass : une récompense gratuite et connue d'avance par palier ---------- */
export const RARETES = { commun: "Commun", rare: "Rare", epique: "Épique", legendaire: "Légendaire" };
export const OBJETS = {
  rookie: ["tenue", "Rookie", "commun", 1], salut: ["danse", "Salut", "commun", 1], aucun: ["sac", "Aucun", "commun", 1],
  explorateur: ["sac", "Sac d'explorateur", "commun", 2], blaze: ["tenue", "Blaze", "rare", 3], robotdance: ["danse", "Robot", "rare", 4],
  frost: ["tenue", "Frost", "rare", 5], bouclier: ["sac", "Bouclier", "rare", 6], volt: ["tenue", "Volt", "rare", 8],
  toupie: ["danse", "Toupie", "epique", 9], jetpack: ["sac", "Jetpack", "epique", 10], koi: ["tenue", "Koi", "epique", 12],
  ailes: ["sac", "Ailes néon", "epique", 14], cosmo: ["tenue", "Cosmo", "epique", 16], vague: ["danse", "La vague", "epique", 17],
  cactus: ["tenue", "Captain Cactus", "epique", 19], cristal: ["sac", "Cristal", "legendaire", 21], orage: ["tenue", "Lord Orage", "legendaire", 24],
};
export const possede = (id) => niveau().n >= OBJETS[id][3];
export const gagnesEntre = (avant, apres) => Object.keys(OBJETS).filter((id) => OBJETS[id][3] > avant && OBJETS[id][3] <= apres);
