import { complete, ZONES } from "./contenu.js";
import * as E from "./etat.js";
import { element, entrainement, fabriquer, ids, melange, mission, PLANS } from "./exos.js";
import * as M from "./monde.js";
import { dire, effet, reveiller, taire, volume } from "./sons.js";

const ecran = document.querySelector("#ecran");
const $ = (s) => ecran.querySelector(s);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const h = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const portraitEcran = () => innerWidth < innerHeight * 1.05;

const I = Object.fromEntries(Object.entries({
  son: '<path d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 8.5q3 3.5 0 7M18.7 6q5 6 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  retour: '<path d="M15 4L6 12l9 8v-5h5V9h-5z"/>', reglage: '<path d="M10.3 2h3.4l.6 2.7 1.9.8L18.500 4 21 6.500l-1.500 2.300.8 1.900 2.700.600v3.400l-2.700.6-.8 1.900 1.500 2.300-2.500 2.500-2.300-1.500-1.900.8-.6 2.700h-3.400l-.6-2.700-1.900-.8L5.500 22 3 19.500l1.500-2.300-.8-1.900L1 14.700v-3.400l2.700-.6.8-1.900L3 6.500 5.500 4l2.300 1.500 1.900-.8zM12 8.700a3.300 3.300 0 100 6.600 3.300 3.300 0 000-6.600z" fill-rule="evenodd"/>',
  etoile: '<path d="M12 1.800l3 6.700 7.300.8-5.400 5 1.500 7.200L12 17.800l-6.400 3.700 1.500-7.200-5.400-5 7.300-.8z"/>', cadenas: '<path d="M6 10V7.500a6 6 0 0112 0V10h1.500v11h-15V10zm3 0h6V7.500a3 3 0 00-6 0z"/>',
  bouclier: '<path d="M12 1.500l9 3.200v6.600c0 5.400-3.800 9.200-9 11.200-5.200-2-9-5.800-9-11.200V4.700z"/>', flamme: '<path d="M13.500 1c.8 4-4.500 6-4.500 10-1.300-.7-1.700-2-1.500-3.500C4.500 9.500 4 12 4 14.500A8 8 0 0012 23a8 8 0 008-8.300C20 9 15.500 6.500 13.500 1z"/>',
  salon: '<path d="M12 2.500L1.500 11H4v10h6v-6h4v6h6V11h2.500z"/>', pass: '<path d="M2 5h20v5a2 2 0 000 4v5H2v-5a2 2 0 000-4zm12 2.500v2h2v-2zm0 3.500v2h2v-2zm0 3.500v2h2v-2z" fill-rule="evenodd"/>',
  casier: '<path d="M8 2l4 3 4-3 6 4-2.500 5L17 10v12H7V10l-2.500 1L2 6z"/>', stats: '<path d="M2 13h5v9H2zM9.500 7h5v15h-5zM17 2h5v20h-5z"/>',
  ok: '<path d="M9 20l-7-7 3-3 4 4L19 4l3 3z"/>', croix: '<path d="M5 2l7 7 7-7 3 3-7 7 7 7-3 3-7-7-7 7-3-3 7-7-7-7z"/>', lent: '<path d="M4 17c-2 0-3-1-3-2h3c0-6 3.500-9 8-9s7 3 7.500 6c.500-2 1-3 2-3 1.500 0 2 1.500 1.500 3-.5 1.700-1.700 3-3 3.500V19h-3v-2H9v2H6v-2z"/>',
  effacer: '<path d="M8 4h14v16H8l-7-8zm3 4.500l3 3.500-3 3.500h3l1.500-2 1.500 2h3L17 12l3-3.500h-3l-1.500 2-1.500-2z" fill-rule="evenodd"/>',
}).map(([n, d]) => [n, `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`]));
const etoiles = (n) => `<span class="etoiles" aria-label="${n} étoiles sur 3">${[1, 2, 3].map((i) => `<i class="${i <= n ? "on" : ""}">${I.etoile}</i>`).join("")}</span>`;

function annoncer(texte, genre = "") {
  const a = document.createElement("div"); a.className = `annonce ${genre}`; a.innerHTML = texte;
  document.querySelector("#annonces").append(a); setTimeout(() => a.remove(), 3400);
}
function changer(html, classe, cadre) {
  taire(); arreterSuivi(); ecran.className = classe; ecran.innerHTML = html; ecran.scrollTop = 0; M.cadrer(cadre);
}
ecran.addEventListener("click", (e) => { if (e.target.closest("button, a")) { reveiller(); if (!e.target.closest(".reponse, .piece, .paire")) effet("clic"); } });

/* ---------- Entrée ---------- */
function accueil() {
  M.salon("salut");
  changer(`<div class="logo"><b>STORM</b><b>DROP</b><span>L'anglais, étage par étage</span></div>
    <form class="carton entree"><label for="pseudo">Ton pseudo</label><input id="pseudo" maxlength="16" autocomplete="off" spellcheck="false" placeholder="Pseudo"><button class="jaune grand">Entrer</button><p>Pas ton nom de famille : juste un pseudo.</p></form>`, "accueil", portraitEcran() ? { x: 0, y: 0.2, l: 1, h: 0.46 } : { x: 0.3, y: 0.05, l: 0.36, h: 0.9 });
  $("form").onsubmit = async (e) => { e.preventDefault(); const nom = $("#pseudo").value.trim(); if (!nom) return $("#pseudo").focus(); await E.prendre(nom); M.habiller(E.etat.tenue, E.etat.sac); salon(); };
}

/* ---------- Salon ---------- */
const entete = () => { const n = E.niveau(); const s = E.serie(); return `<header class="haut"><div class="badge"><small>NIV</small>${n.n}</div><div class="identite"><b>${h(E.etat.nom)}</b><div class="barre" aria-label="${n.xp} XP sur ${n.sur}"><i style="width:${(n.xp / n.sur) * 100}%"></i><span>${n.xp} / ${n.sur} XP</span></div></div><div class="serie ${s ? "on" : ""}" title="Jours d'affilée">${I.flamme}<b>${s}</b></div><button class="icone" data-va="reglages" aria-label="Réglages">${I.reglage}</button></header>`; };
const onglets = (actif) => `<nav class="onglets">${[["salon", "Salon"], ["pass", "Pass"], ["casier", "Casier"], ["stats", "Progrès"]].map(([id, t]) => `<button data-va="${id}" ${id === actif ? 'aria-current="page"' : ""}>${I[id]}<span>${t}</span></button>`).join("")}</nav>`;
const listeQuetes = () => E.quetes().map((q) => `<li class="${q.fait >= q.but ? "finie" : ""}"><span>${q.texte}</span><em>${q.fait >= q.but ? I.ok : `${q.fait}/${q.but}`}</em><div class="barre fine"><i style="width:${(q.fait / q.but) * 100}%"></i></div></li>`).join("");
function salon() {
  M.salon(null); const p = prochaine(); const revoir = E.aRevoir().length;
  changer(`${entete()}<section class="quetes carton"><h2>Quêtes du jour <small>+${E.XP_QUETE} XP</small></h2><ul>${listeQuetes()}</ul></section>
    <div class="actions"><button class="bleu" data-va="entrainement">Entraînement${revoir ? `<em>${revoir} à revoir</em>` : "<em>révise tes mots</em>"}</button><button class="jaune geant" data-va="carte">JOUER<em>${p ? `${ZONES[p[0]].nom} · ${PLANS[p[1]].nom}` : "Rejouer une zone"}</em></button></div>${onglets("salon")}`, "salon", portraitEcran() ? { x: 0, y: 0.1, l: 1, h: 0.47 } : { x: 0.2, y: 0.04, l: 0.6, h: 0.84 });
}
function prochaine() {
  for (let z = 0; z < ZONES.length; z++) for (let m = 0; m < E.MISSIONS; m++) if (E.missionOuverte(z, m) && !E.etoiles(z, m)) return [z, m];
  return null;
}
let doigt = null;
document.querySelector("#toile").addEventListener("pointerdown", (e) => (doigt = [e.clientX, e.clientX]));
addEventListener("pointermove", (e) => { if (doigt) { M.tourner(e.clientX - doigt[1]); doigt[1] = e.clientX; } });
addEventListener("pointerup", (e) => { if (doigt && Math.abs(e.clientX - doigt[0]) < 5 && ecran.classList.contains("salon")) { M.danser(E.etat.danse); setTimeout(() => ecran.classList.contains("salon") && M.danser("attente"), 4500); } doigt = null; });

const PAGES = { salon, carte, pass, casier, stats, reglages, entrainement: () => { const q = entrainement(); if (q.length < 4) return annoncer("Fais d'abord une mission : l'entraînement reprend les mots que tu as déjà vus."); jouer({ questions: q, revision: true }); } };
ecran.addEventListener("click", (e) => { const b = e.target.closest("[data-va]"); if (b) PAGES[b.dataset.va](); });

/* ---------- Carte ---------- */
let suivi = 0;
const arreterSuivi = () => { cancelAnimationFrame(suivi); suivi = 0; };
function carte(zone = null) {
  const ouvertes = ZONES.map((_, z) => E.zoneOuverte(z)); const p = prochaine(); M.carte(ouvertes);
  changer(`<header class="haut simple"><button class="icone" data-va="salon" aria-label="Retour au salon">${I.retour}</button><h1>Où tu atterris ?</h1></header>
    <div class="reperes">${ZONES.map((z, i) => { const n = [0, 1, 2, 3, 4].filter((m) => E.etoiles(i, m)).length; return `<button data-z="${i}" class="repere ${ouvertes[i] ? "" : "ferme"} ${p?.[0] === i ? "ici" : ""}">${ouvertes[i] ? "" : I.cadenas}<b>${z.nom}</b>${ouvertes[i] ? `<i style="--n:${n / 5}"></i>` : ""}</button>`; }).join("")}</div><div id="fiche"></div>`, "carte", { x: 0, y: 0.1, l: 1, h: portraitEcran() ? 0.86 : 0.88 });
  const r = [...ecran.querySelectorAll(".repere")];
  const suivre = () => { M.positions()?.forEach(([x, y], i) => { r[i].style.transform = `translate(${Math.min(innerWidth - r[i].offsetWidth / 2 - 6, Math.max(r[i].offsetWidth / 2 + 6, x))}px, ${y}px) translate(-50%, -100%)`; }); suivi = requestAnimationFrame(suivre); };
  suivre();
  for (const b of r) b.onclick = () => fiche(Number(b.dataset.z));
  if (zone !== null) fiche(zone);
}
function fiche(z) {
  const ouverte = E.zoneOuverte(z); M.viser(z); $(".reperes").classList.add("loin");
  M.cadrer(portraitEcran() ? { x: 0, y: 0.08, l: 1, h: 0.36 } : { x: 0, y: 0.05, l: 0.56, h: 0.95 });
  $("#fiche").innerHTML = `<section class="carton fiche"><button class="icone fermer" aria-label="Voir toute l'île">${I.croix}</button><h2>${ZONES[z].nom}</h2><p>${ZONES[z].sujet}</p>${ouverte ? `<ol>${PLANS.map((p, m) => { const o = E.missionOuverte(z, m); return `<li><button data-m="${m}" class="${p.finale ? "finale" : ""} ${o && !E.etoiles(z, m) ? "libre" : ""}" ${o ? "" : "disabled"}><b>${p.nom}</b><small>${p.but}</small>${o ? etoiles(E.etoiles(z, m)) : `<span class="verrou">${I.cadenas}</span>`}</button></li>`; }).join("")}</ol><p class="aide">Trop facile ? Tente la Finale tout de suite : la gagner ouvre la zone suivante.</p>` : `<p class="verrouille">${I.cadenas} Zone dans la tempête. Gagne la Finale de ${ZONES[z - 1].nom} pour l'ouvrir.</p>`}</section>`;
  $(".fermer").onclick = () => { $("#fiche").innerHTML = ""; $(".reperes").classList.remove("loin"); M.viser(null); M.cadrer({ x: 0, y: 0.1, l: 1, h: portraitEcran() ? 0.86 : 0.88 }); };
  for (const b of ecran.querySelectorAll("[data-m]")) b.onclick = () => jouer({ z, m: Number(b.dataset.m), questions: mission(z, Number(b.dataset.m)), finale: PLANS[b.dataset.m].finale });
}

/* ---------- Partie ---------- */
let P = null;
const JOUEURS = 50;
async function jouer(partie) {
  const but = partie.questions.length; const max = partie.finale ? 3 : 4;
  P = { ...partie, but, file: [...partie.questions], fait: 0, boucliers: max, max, combo: 0, meilleur: 0, erreurs: 0, xp: 0, debut: Date.now(), rates: new Map(), niveau: E.niveau().n };
  const moi = P;
  changer(`<div class="hud"><button class="icone" id="quitter" aria-label="Quitter la partie">${I.croix}</button><div class="etages">${partie.questions.map(() => "<i></i>").join("")}</div><div class="places"><b>${JOUEURS}</b><small>en course</small></div><div class="boucliers"></div><div class="combo"></div></div><section id="question" class="panneau"></section>`, "partie", portraitEcran() ? { x: 0, y: 0.13, l: 1, h: 0.35 } : { x: 0, y: 0.05, l: 0.52, h: 0.95 });
  hud(); $("#quitter").onclick = quitter; effet("chute");
  $("#question").innerHTML = `<div class="depart"><small>${P.revision ? "Entraînement" : ZONES[P.z].nom}</small><b>${P.revision ? "On consolide" : PLANS[P.m].nom}</b><p>${P.revision ? "Des mots et des phrases que tu as déjà vus. Rien à perdre." : "Chaque bonne réponse bâtit un étage. Reste au-dessus de la tempête !"}</p></div>`;
  await Promise.all([M.atterrir(but), pause(1900)]); if (P !== moi) return; effet("impact"); suivante();
}
function quitter() {
  const p = P; if (!p) return; const d = document.createElement("div"); d.className = "voile";
  d.innerHTML = `<div class="carton" role="dialog" aria-label="Quitter ?"><h2>Quitter la partie ?</h2><p>Tu gardes l'XP déjà gagnée, mais pas les étoiles.</p><button class="jaune">Continuer</button><button class="gris">Quitter</button></div>`; ecran.append(d);
  d.querySelector(".jaune").onclick = () => d.remove(); d.querySelector(".gris").onclick = () => { E.gagnerXp(p.xp); cloreTemps(p); E.garder(); P = null; if (p.revision) salon(); else carte(p.z); };
}
const cloreTemps = (p) => { E.etat.secondes += Math.min(1800, Math.round((Date.now() - p.debut) / 1000)); };
function hud() {
  $(".boucliers").innerHTML = P.revision ? "" : Array.from({ length: P.max }, (_, i) => `<i class="${i < P.boucliers ? "on" : ""}">${I.bouclier}</i>`).join("");
  ecran.querySelectorAll(".etages i").forEach((e, i) => e.classList.toggle("on", i < P.fait));
  $(".places b").textContent = P.revision ? `${P.fait}/${P.but}` : Math.max(1, Math.round(JOUEURS * (1 - P.fait / P.but) ** 1.3)); if (P.revision) $(".places small").textContent = "révisés";
  $(".combo").innerHTML = P.combo > 1 ? `<b>x${P.combo}</b> combo` : "";
}
const morceau = (t) => h(t).replace("___", '<span class="trou"></span>');
function suivante() {
  const q = (P.q = P.file.shift()); P.pret = true; P.t0 = performance.now(); const z = $("#question");
  const ecoute = q.audio ? `<div class="ecouter"><button class="ecoute" data-v="1" aria-label="Écouter">${I.son}</button><button class="ecoute lente" data-v="0.7" aria-label="Écouter lentement">${I.lent}</button></div>` : "";
  const enonce = `${q.revision && !P.revision ? '<span class="puce">Révision</span>' : ""}${q.seconde ? '<span class="puce">Deuxième chance</span>' : ""}<h2>${q.titre}</h2>${ecoute}${q.bulle ? `<div class="bulle"><button class="ecoute mini" data-v="1" aria-label="Réécouter">${I.son}</button><span lang="en">${h(q.bulle)}</span></div>` : ""}${q.texte ? `<div class="message" lang="en">${h(q.texte)}</div><p class="sous" lang="en"><b>${h(q.question)}</b></p>` : ""}${q.gros ? `<p class="gros">${q.type === "sens" ? `<button class="ecoute mini" data-v="1" aria-label="Écouter">${I.son}</button>` : ""}<span>${h(q.gros)}</span></p>` : ""}${q.phrase ? `<p class="phrase" lang="en">${morceau(q.phrase)}</p><p class="sous">${h(q.sousTitre)}</p>` : ""}`;
  let jeu = "";
  if (q.choix) jeu = `<div class="choix ${q.choix.some((c) => c.length > 15) ? "longs" : ""} n${q.choix.length}">${q.choix.map((c, i) => `<button class="reponse" data-c="${h(c)}"><kbd>${i + 1}</kbd>${h(c)}</button>`).join("")}</div>`;
  else if (q.forme === "paires") jeu = `<div class="paires"><div>${melange(q.ids).map((id) => `<button class="paire" data-id="${id}" data-l="en" lang="en">${h(element(id).en)}</button>`).join("")}</div><div>${melange(q.ids).map((id) => `<button class="paire" data-id="${id}" data-l="fr">${h(element(id).fr)}</button>`).join("")}</div></div>`;
  else jeu = `<div class="atelier ${q.forme}" lang="en"><div class="ligne"></div><div class="pieces">${q.pieces.map((p, i) => `<button class="piece" data-i="${i}">${h(p)}</button>`).join("")}</div><div class="outils"><button class="icone gris" id="effacer" aria-label="Effacer la dernière pièce">${I.effacer}</button><button class="jaune" id="valider" disabled>Construire</button></div></div>`;
  z.className = "panneau entre"; z.innerHTML = `<div class="contenu">${enonce}${jeu}</div><div class="retour"></div>`; z.scrollTop = 0;
  z.querySelectorAll(".ecoute").forEach((b) => (b.onclick = () => dire(q.dit, Number(b.dataset.v))));
  z.querySelectorAll(".reponse").forEach((b) => (b.onclick = () => { if (!P?.pret) return; const juste = b.dataset.c === q.bon; b.classList.add(juste ? "juste" : "faux"); if (!juste) z.querySelectorAll(".reponse").forEach((x) => x.dataset.c === q.bon && x.classList.add("juste")); if (q.phrase) z.querySelector(".trou").textContent = q.bon; repondre(juste); }));
  if (q.forme === "paires") paires(q); else if (q.forme) atelier(q);
  if (q.dit && (q.audio || q.type === "sens" || q.bulle)) dire(q.dit);
}
function paires(q) {
  let tenu = null; let reste = q.ids.length; let fautes = 0; const rates = new Set();
  for (const b of ecran.querySelectorAll(".paire")) b.onclick = () => {
    if (!P?.pret || b.disabled) return; effet("piece"); if (b.dataset.l === "en") dire(element(b.dataset.id).en);
    if (!tenu || tenu.dataset.l === b.dataset.l) { tenu?.classList.remove("tenu"); tenu = tenu === b ? null : b; tenu?.classList.add("tenu"); return; }
    const a = tenu; tenu = null; a.classList.remove("tenu");
    if (a.dataset.id === b.dataset.id) { for (const x of [a, b]) { x.disabled = true; x.classList.add("juste"); } effet("juste", 5 - reste); if (!--reste) { P.fautesPaires = rates; repondre(fautes < 3); } }
    else { fautes++; rates.add(a.dataset.id); for (const x of [a, b]) { x.classList.add("faux"); setTimeout(() => x.classList.remove("faux"), 420); } }
  };
}
function atelier(q) {
  const pris = []; const boutons = [...ecran.querySelectorAll(".piece")]; const ligne = $(".ligne"); const espaces = q.modele ? [...q.modele].reduce((r, c, i, t) => (c === " " ? [...r, i - r.length] : r), []) : [];
  const voir = () => {
    ligne.innerHTML = q.forme === "lettres" ? q.but.map((_, i) => `${espaces.includes(i) ? '<span class="espace"></span>' : ""}<span class="case ${pris[i] === undefined ? "" : "pleine"}">${pris[i] === undefined ? "" : h(q.pieces[pris[i]])}</span>`).join("") : pris.map((i, k) => `<button class="mot" data-k="${k}">${h(q.pieces[i])}</button>`).join("") + (pris.length ? `<span class="fin">${h(q.fin)}</span>` : '<span class="vide">Touche les mots dans l\'ordre</span>');
    boutons.forEach((b, i) => (b.disabled = pris.includes(i))); $("#valider").disabled = q.forme === "lettres" ? pris.length < q.but.length : !pris.length;
    ligne.querySelectorAll(".mot").forEach((b) => (b.onclick = () => { if (P?.pret) { pris.splice(Number(b.dataset.k), 1); effet("piece"); voir(); } }));
  };
  const poser = (i) => { if (!P?.pret || pris.includes(i) || (q.forme === "lettres" && pris.length >= q.but.length)) return; pris.push(i); effet("piece"); voir(); };
  boutons.forEach((b, i) => (b.onclick = () => poser(i)));
  $("#effacer").onclick = () => { if (P?.pret) { pris.pop(); voir(); } };
  $("#valider").onclick = () => { if (!P?.pret) return; const juste = pris.length === q.but.length && pris.every((i, k) => q.pieces[i] === q.but[k]); ligne.classList.add(juste ? "juste" : "faux"); $(".outils").hidden = true; $(".pieces").hidden = true; repondre(juste); };
  P.clavier = (e) => { if (e.key === "Backspace") { pris.pop(); voir(); } else if (e.key === "Enter") $("#valider").click(); else if (q.forme === "lettres" && e.key.length === 1) { const i = q.pieces.findIndex((p, k) => p === e.key.toLowerCase() && !pris.includes(k)); if (i >= 0) poser(i); } };
  voir();
}
addEventListener("keydown", (e) => {
  if (!P || $(".voile") || e.ctrlKey || e.metaKey) return;
  if (!P.pret) { if (e.key === "Enter") { const s = $("#suite"); if (s) { e.preventDefault(); s.click(); } } return; }
  if (P.q?.choix && /^[1-4]$/.test(e.key)) ecran.querySelectorAll(".reponse")[e.key - 1]?.click();
  else if (P.q?.forme && P.q.forme !== "paires" && (e.key === "Backspace" || e.key === "Enter" || e.key.length === 1)) { e.preventDefault(); P.clavier(e); }
});
const BRAVOS = ["Nice!", "Great!", "Perfect!", "Well done!", "Awesome!", "You got it!"];
const ENCORE = ["Not quite…", "So close!", "Almost!", "Try again later!"];
function quete(...a) { const q = E.avancer(...a); if (q) { annoncer(`<b>Quête réussie</b>${q.texte} · +${E.XP_QUETE} XP`, "quete"); effet("niveau"); } }
function repondre(juste) {
  const { q } = P; const moi = P; P.pret = false; const temps = (performance.now() - P.t0) / 1000;
  if (q.forme === "paires") for (const id of q.ids) E.noter([id], q.comp, !P.fautesPaires.has(id)); else E.noter(q.ids, q.comp, juste);
  let points = 0;
  if (juste) {
    P.fait++; P.combo++; P.meilleur = Math.max(P.meilleur, P.combo); points = 10 + Math.max(0, Math.round(5 - temps / 3)) + Math.min(5, P.combo - 1); P.xp += points; effet("juste", P.combo); setTimeout(() => P === moi && effet("construit"), 160);
    M.monter(P.combo >= 6 ? 2 : P.combo >= 3 ? 1 : 0); quete("juste"); if (["oreille", "grammaire", "ecriture"].includes(q.comp)) quete(q.comp); quete("combo", P.combo, true); E.etat.combo = Math.max(E.etat.combo, P.combo);
  } else {
    P.combo = 0; P.erreurs++; if (!P.revision) P.boucliers--; if (q.forme !== "paires") P.rates.set(q.id, q); effet("faux"); setTimeout(() => P === moi && effet("eclair"), 120); M.frapper(P.revision ? 3 : P.boucliers, P.revision ? 4 : P.max);
    // On redemande plus loin ce qui a été raté : il faut tout réussir pour arriver en haut.
    const autre = q.forme === "paires" ? "paires" : q.type; P.file.splice(Math.min(P.file.length, 3), 0, { ...fabriquer(autre, q.id), seconde: true });
  }
  E.garder(); hud(); if (q.apres) dire(q.apres);
  const l = [["trou"], ["sens", "mot", "ecoute", "epeler"]]; const r = $(".retour"); $("#question").classList.add("repondu");
  r.className = `retour ${juste ? "bon" : "rate"}`;
  r.innerHTML = `<div><b>${juste ? BRAVOS[Math.floor(Math.random() * BRAVOS.length)] : ENCORE[Math.floor(Math.random() * ENCORE.length)]}</b>${juste ? `<em>+${points} XP</em>` : ""}${q.bilan ? `<p lang="en">${h(q.bilan)}</p>` : ""}${q.regle && (!juste || !l[0].includes(q.type) || q.type === "trou") ? `<p class="regle">${h(q.regle)}</p>` : ""}</div><button id="suite" class="jaune">${!juste && P.boucliers <= 0 ? "Voir" : "Suite"}</button>`;
  r.scrollIntoView({ block: "nearest" });
  $("#suite").onclick = () => { if (P !== moi || P.pret) return; if (P.fait >= P.but) terminer(true); else if (P.boucliers <= 0) terminer(false); else suivante(); };
}

/* ---------- Fin de partie ---------- */
async function terminer(gagne) {
  const p = P; P = null; const avant = E.niveau(E.etat.xp); const n = gagne ? (p.erreurs === 0 ? 3 : p.erreurs <= 2 ? 2 : 1) : 0; const neuf = !p.revision && gagne && !E.etoiles(p.z, p.m);
  const bonus = p.revision ? 30 : gagne ? 40 + n * 20 + (p.finale ? 60 : 0) : 10; E.gagnerXp(p.xp + bonus); cloreTemps(p);
  if (!p.revision && gagne) { const c = `${p.z}-${p.m}`; E.etat.etoiles[c] = Math.max(E.etat.etoiles[c] ?? 0, n); quete("missions"); if (n === 3) quete("parfait"); } if (p.revision) quete("revision");
  E.garder(); const apres = E.niveau(); const objets = E.gagnesEntre(p.niveau, apres.n); const ouvre = neuf && p.finale && p.z < ZONES.length - 1 ? ZONES[p.z + 1].nom : null;
  if (gagne) { effet("victoire"); M.gagner(E.etat.danse); } else { effet("perdu"); M.perdre(); }
  const place = Math.max(2, Math.round(JOUEURS * (1 - p.fait / p.but) ** 1.3)); const rates = [...p.rates.values()];
  changer(`<div class="resultat ${gagne ? "victoire" : "defaite"}"><h1>${p.revision ? "Entraînement fini" : gagne ? "<small>#1</small> Victoire !" : `<small>#${place}</small> Rattrapé par la tempête`}</h1></div>
    <section class="panneau bilan"><div class="contenu">${p.revision || !gagne ? "" : etoiles(n)}<div class="chiffres"><div><b>+${p.xp + bonus}</b>XP</div><div><b>${Math.round((p.fait / (p.fait + p.erreurs || 1)) * 100)} %</b>de réussite</div><div><b>x${p.meilleur}</b>combo max</div></div>
    <div class="avance"><span>Niveau ${apres.n}</span><div class="barre"><i style="width:${apres.n > avant.n ? 0 : (avant.xp / avant.sur) * 100}%"></i><span>${apres.xp} / ${apres.sur} XP</span></div></div>
    ${ouvre ? `<p class="ouvre">Nouvelle zone ouverte : <b>${ouvre}</b></p>` : ""}${objets.map((id) => { const [g, nom, rare] = E.OBJETS[id]; return `<div class="gain ${rare}"><img alt="" src="${vignette(id)}"><div><small>${E.RARETES[rare]} · ${GENRES[g]}</small><b>${nom}</b></div><button class="bleu" data-equipe="${id}">Équiper</button></div>`; }).join("")}
    ${rates.length ? `<h3>À retenir</h3><ul class="retenir">${rates.map((q) => `<li><button class="ecoute mini" data-dire="${h(q.apres ?? q.dit ?? "")}" aria-label="Écouter">${I.son}</button><div><b lang="en">${h(q.bilan)}</b>${q.regle ? `<small>${h(q.regle)}</small>` : ""}</div></li>`).join("")}</ul>` : gagne ? '<p class="sansfaute">Aucune erreur. Impressionnant !</p>' : ""}</div>
    <div class="retour pied"><button class="gris" data-va="salon">Salon</button>${gagne ? `<button class="jaune" id="encore">${p.revision ? "Continuer" : "Mission suivante"}</button>` : '<button class="jaune" id="encore">Recommencer</button>'}</div></section>`, "partie fin", portraitEcran() ? { x: 0, y: 0.16, l: 1, h: 0.32 } : { x: 0, y: 0.14, l: 0.52, h: 0.86 });
  setTimeout(() => { const i = $(".avance i"); if (i) i.style.width = `${(apres.xp / apres.sur) * 100}%`; if (apres.n > p.niveau) { effet("niveau"); annoncer(`<b>Niveau ${apres.n} !</b>${objets.length ? "Tu gagnes une récompense" : "Continue comme ça"}`, "niveau"); } }, 900);
  brancher(); $("#encore").onclick = () => { if (p.revision) return salon(); if (!gagne) return jouer({ ...p, questions: mission(p.z, p.m) }); const s = prochaine(); carte(s ? (p.m < 4 && E.missionOuverte(p.z, p.m + 1) ? p.z : s[0]) : p.z); };
}
function brancher() {
  ecran.querySelectorAll("[data-dire]").forEach((b) => (b.onclick = () => dire(b.dataset.dire)));
  ecran.querySelectorAll("[data-equipe]").forEach((b) => (b.onclick = () => { equiper(b.dataset.equipe); b.textContent = "Équipé"; b.disabled = true; }));
}

/* ---------- Pass et casier ---------- */
const GENRES = { tenue: "Tenue", sac: "Sac à dos", danse: "Danse" };
const vignettes = {};
function vignette(id) {
  const g = E.OBJETS[id][0]; const c = g === "tenue" ? id : `${id}-${E.etat.tenue}`;
  return (vignettes[c] ??= M.portrait(g === "tenue" ? id : E.etat.tenue, g === "sac" ? id : "aucun", g === "danse" ? id : null));
}
function equiper(id) { const g = E.OBJETS[id][0]; E.etat[g] = id; E.garder(); if (g === "danse") M.danser(id); else M.habiller(E.etat.tenue, E.etat.sac); }
function pass() {
  M.salon(null); const n = E.niveau().n; const liste = Object.entries(E.OBJETS).filter(([, o]) => o[3] > 1);
  changer(`${entete()}<main class="page"><h1>Pass de la tempête</h1><p>Tout est gratuit et connu d'avance. Seule l'XP débloque les récompenses.</p><div class="pass">${liste.map(([id, [g, nom, rare, niv]]) => `<article class="lot ${rare} ${niv <= n ? "gagne" : ""}"><span class="niv">${niv <= n ? I.ok : ""}Niveau ${niv}</span><img alt="" src="${vignette(id)}"><small>${E.RARETES[rare]} · ${GENRES[g]}</small><b>${nom}</b></article>`).join("")}</div></main>${onglets("pass")}`, "salon plein", { x: 0, y: 0, l: 1, h: 1 });
  $(".lot:not(.gagne)")?.scrollIntoView({ block: "center", inline: "center" });
}
function casier(onglet = "tenue") {
  if (!(onglet in GENRES)) onglet = "tenue"; if (!ecran.classList.contains("casier")) M.salon(null);
  changer(`${entete()}<section class="panneau armoire"><div class="sous-onglets">${Object.entries(GENRES).map(([g, t]) => `<button data-g="${g}" ${g === onglet ? 'aria-current="true"' : ""}>${t}s</button>`.replace("Sac à doss", "Sacs à dos")).join("")}</div><div class="grille">${Object.entries(E.OBJETS).filter(([, o]) => o[0] === onglet).map(([id, [, nom, rare, niv]]) => { const a = E.possede(id); return `<button class="lot ${rare} ${a ? "" : "bloque"}" data-o="${id}" ${a ? "" : "disabled"} aria-pressed="${E.etat[onglet] === id}"><img alt="" src="${vignette(id)}"><b>${nom}</b>${a ? "" : `<span class="niv">${I.cadenas} Niv. ${niv}</span>`}</button>`; }).join("")}</div></section>${onglets("casier")}`, "salon casier", portraitEcran() ? { x: 0, y: 0.1, l: 1, h: 0.38 } : { x: 0, y: 0.08, l: 0.5, h: 0.8 });
  ecran.querySelectorAll("[data-g]").forEach((b) => (b.onclick = () => casier(b.dataset.g)));
  ecran.querySelectorAll("[data-o]").forEach((b) => (b.onclick = () => { equiper(b.dataset.o); if (onglet === "tenue") for (const k in vignettes) if (k.includes("-")) delete vignettes[k]; ecran.querySelectorAll("[data-o]").forEach((x) => x.setAttribute("aria-pressed", x === b)); }));
}

/* ---------- Progrès ---------- */
function stats() {
  M.salon(null); const e = E.etat; const motsVus = ZONES.flatMap((_, z) => ids(z, "m")); const acquis = motsVus.filter(E.maitrise).length; const jours = Array.from({ length: 14 }, (_, i) => E.ilYa(13 - i)); const maxi = Math.max(100, ...jours.map((j) => e.jours[j]?.xp ?? 0));
  const reps = Object.values(e.jours).reduce((a, j) => [a[0] + j.rep, a[1] + j.ok], [0, 0]); const comps = Object.entries(E.COMPETENCES).map(([id, nom]) => { const [ok, ko] = e.comp[id] ?? [0, 0]; return { id, nom, n: ok + ko, p: ok + ko ? Math.round((ok / (ok + ko)) * 100) : null }; });
  const assez = comps.filter((c) => c.n >= 5).sort((a, b) => b.p - a.p); const fragiles = E.fragiles().slice(0, 12); const min = Math.round(e.secondes / 60);
  changer(`${entete()}<main class="page stats"><h1>Ta progression</h1>
    <div class="tuiles"><div><b>${acquis}<small>/${motsVus.length}</small></b>mots maîtrisés</div><div><b>${reps[0] ? `${Math.round((reps[1] / reps[0]) * 100)} %` : "–"}</b>de bonnes réponses</div><div><b>${E.serie()}</b>jours d'affilée</div><div><b>${min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")}`}</b>de jeu</div></div>
    ${assez.length > 1 ? `<p class="conseil">Ton point fort : <b>${assez[0].nom.toLowerCase()}</b>. À travailler : <b>${assez.at(-1).nom.toLowerCase()}</b>.</p>` : ""}
    <section class="carton"><h2>XP des 14 derniers jours</h2><div class="histo">${jours.map((j, i) => { const x = e.jours[j]?.xp ?? 0; return `<div title="${j} : ${x} XP"><em>${x || ""}</em><i style="height:${(x / maxi) * 100}%" class="${x ? "" : "zero"}"></i><span>${i === 13 ? "auj." : Number(j.slice(8))}</span></div>`; }).join("")}</div></section>
    <section class="carton"><h2>Compétences <small>réussite depuis le début</small></h2>${comps.map((c) => `<div class="comp"><span>${c.nom}</span><div class="barre"><i style="width:${c.p ?? 0}%"></i></div><b>${c.p === null ? "–" : `${c.p} %`}</b></div>`).join("")}</section>
    <section class="carton large"><h2>Zones de l'île</h2><div class="zones">${ZONES.map((z, i) => { const l = ids(i, "m"); const a = l.filter(E.maitrise).length; const v = l.filter(E.vu).length; const s = [0, 1, 2, 3, 4].reduce((t, m) => t + E.etoiles(i, m), 0); return `<details ${E.zoneOuverte(i) ? "" : 'class="ferme"'}><summary><span><b>${z.nom}</b><small>${z.sujet}</small></span><em>${E.zoneOuverte(i) ? `${s}/15 ${I.etoile}` : I.cadenas}</em><div class="barre double"><i class="vu" style="width:${v * 5}%"></i><i style="width:${a * 5}%"></i></div><small class="part">${a} maîtrisés, ${v} vus sur 20</small></summary><ul class="mots">${z.mots.map((m, k) => `<li class="p${E.vu(l[k]) ? (E.maitrise(l[k]) ? 2 : 1) : 0}"><button class="ecoute mini" data-dire="${h(m.en)}" aria-label="Écouter ${h(m.en)}">${I.son}</button><b lang="en">${h(m.en)}</b><span>${h(m.fr)}</span></li>`).join("")}</ul></details>`; }).join("")}</div></section>
    <section class="carton large"><h2>À retravailler</h2>${fragiles.length ? `<ul class="retenir">${fragiles.map((id) => { const x = element(id); const t = id.includes(":t:") ? complete(x) : x.en; const s = x.fr ?? x.bon; return `<li><button class="ecoute mini" data-dire="${h(t)}" aria-label="Écouter">${I.son}</button><div><b lang="en">${h(t)}</b><small>${h(s)}</small></div></li>`; }).join("")}</ul><button class="jaune" data-va="entrainement">Lancer un entraînement</button>` : "<p>Rien pour l'instant : les erreurs apparaîtront ici, prêtes à être corrigées.</p>"}</section>
    <p class="note">Un mot est maîtrisé quand il a été réussi au moins 3 fois, sur plusieurs jours.</p></main>${onglets("stats")}`, "salon plein", { x: 0, y: 0, l: 1, h: 1 });
  brancher();
}
function reglages() {
  const d = document.createElement("div"); d.className = "voile"; const e = E.etat;
  d.innerHTML = `<div class="carton" role="dialog" aria-label="Réglages"><h2>Réglages</h2><label><input type="checkbox" id="mus" ${e.musique ? "checked" : ""}> Musique</label><label><input type="checkbox" id="eff" ${e.effets ? "checked" : ""}> Bruitages</label><button class="gris" id="autre">Changer de joueur</button><p class="note">Voix : Piper, modèles Cori, John et Kristin (domaine public). 3D : three.js (MIT).</p><button class="jaune">Fermer</button></div>`; ecran.append(d);
  d.querySelector("#mus").onchange = (x) => { e.musique = x.target.checked; E.garder(); volume(); }; d.querySelector("#eff").onchange = (x) => { e.effets = x.target.checked; E.garder(); };
  d.querySelector(".jaune").onclick = () => d.remove(); d.querySelector("#autre").onclick = (x) => { if (x.target.dataset.sur) { E.oublier(); accueil(); } else { x.target.dataset.sur = 1; x.target.textContent = MULTI ? "Confirmer (la partie reste enregistrée)" : "Confirmer : efface la partie de cet appareil"; } };
}
let MULTI = false;

const en3d = M.demarrer(document.querySelector("#toile")); if (!en3d) document.body.classList.add("sans3d");
E.ouvrir().then((m) => { MULTI = m; M.habiller(E.etat.tenue, E.etat.sac); if (E.etat.nom) salon(); else accueil(); });
let large = portraitEcran(); addEventListener("resize", () => { if (portraitEcran() === large) return; large = !large; if (P) M.cadrer(large ? { x: 0, y: 0.13, l: 1, h: 0.35 } : { x: 0, y: 0.05, l: 0.52, h: 0.95 }); else if (ecran.classList.contains("salon") && !ecran.classList.contains("plein")) (ecran.classList.contains("casier") ? casier : salon)(); else if (ecran.classList.contains("carte")) carte(); });
