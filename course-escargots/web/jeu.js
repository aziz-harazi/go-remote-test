import * as d from "./dessins.js";
import { etape, melange, nomDe, NOMBRE_ETAPES, question, QUESTIONS, tirage, THEMES } from "./exercices.js";
import { bruit, dire, reglerMusique, reveiller, silence } from "./sons.js";

const $ = (s) => document.querySelector(s);
const HEROS = ["lumi", "kapi", "goro", "kitsou"];
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
const pause = (ms) => new Promise((suite) => setTimeout(suite, ms));

/* ---------- Progression, gardée sur l'appareil ---------- */

const CLE = "petits-yokais";
let sauvegarde = { heros: null, musique: true, parcours: {} };
try {
  sauvegarde = { ...sauvegarde, ...JSON.parse(localStorage.getItem(CLE)) };
} catch { /* stockage indisponible : on joue sans */ }
const garder = () => {
  try { localStorage.setItem(CLE, JSON.stringify(sauvegarde)); } catch { /* idem */ }
};
const avance = () => sauvegarde.parcours[sauvegarde.heros] ?? 0; // nombre d'étapes réussies

/* ---------- Écrans ---------- */

let ecran = "titre";
function montrer(nom) {
  ecran = nom;
  silence();
  clearTimeout(rappel);
  document.body.classList.remove("parle");
  document.querySelectorAll(".ecran").forEach((e) => (e.hidden = e.id !== nom));
}
const COULEURS_LANTERNES = ["#ff4b3e", "#ffb400", "#22c3b5", "#ff5aa5", "#8b46ea"];
document.querySelectorAll(".guirlande").forEach((g) => {
  g.innerHTML = Array.from({ length: 9 }, (_, i) => `<i style="--i:${i}">${d.lanterne(COULEURS_LANTERNES[i % 5])}</i>`).join("");
});
$(".follets").innerHTML = Array.from({ length: 9 }, (_, i) => `<i style="--x:${(i * 37 + 9) % 100}%;--y:${(i * 23 + 20) % 80}%;--t:${6 + (i % 4) * 2}s;--d:-${i * 1.7}s"></i>`).join("");
for (const [id, nom] of [["jouer", "jouer"], ["parents", "parent"], ["retour", "carte"], ["ecouter", "son"], ["continuer", "suite"]]) $(`#${id}`).innerHTML = d.icone[nom];

$("#titre .bande").innerHTML = HEROS.map((h, i) => `<i style="--i:${i}">${d.yokai(h)}</i>`).join("");
$("#jouer").onclick = () => {
  reveiller();
  bruit("juste");
  if (sauvegarde.heros) allerCarte();
  else choisirYokai();
};

/* ---------- Choix du yokai ---------- */

function choisirYokai() {
  montrer("choix-yokai");
  $(".amis").innerHTML = HEROS.map((h, i) =>
    `<button type="button" data-h="${h}" style="--i:${i}" aria-label="${h}">${d.yokai(h)}<span class="jauge"><i style="width:${((sauvegarde.parcours[h] ?? 0) / NOMBRE_ETAPES) * 100}%"></i></span></button>`).join("");
  dire("bonjour");
}
$(".amis").onclick = async (e) => {
  const bouton = e.target.closest("button");
  if (!bouton || bouton.parentElement.dataset.choisi) return;
  bouton.parentElement.dataset.choisi = "1";
  bruit("saut");
  bouton.classList.add("choisi");
  sauvegarde.heros = bouton.dataset.h;
  garder();
  await dire(`moi-${bouton.dataset.h}`);
  delete bouton.parentElement.dataset.choisi;
  if (ecran === "choix-yokai") allerCarte();
};

/* ---------- La carte ---------- */

// Place des pierres dans une section de 400 × 860, de bas en haut.
const PIERRES = [[120, 740], [286, 636], [124, 520], [282, 404], [136, 300]];
const PASSAGE = [200, 150];
const tracer = (points) => points.slice(1).reduce((t, [x, y], i) => {
  const [a, b] = points[i];
  const m = (b - y) / 2;
  return `${t}C${a} ${b - m} ${x} ${y + m} ${x} ${y}`;
}, `M${points[0]}`);
const CHEMIN = tracer([[200, 900], ...PIERRES, PASSAGE, [200, -14]]);

function dessinerCarte() {
  const fait = avance();
  $("#monde").innerHTML = d.MONDES.map((m, n) => {
    const libre = fait >= (n + 1) * THEMES.length;
    const pierres = PIERRES.map(([x, y], i) => {
      const numero = n * THEMES.length + i;
      const etat = numero < fait ? "faite" : numero === fait ? "prochaine" : "fermee";
      return `<button type="button" class="pierre ${etat}" data-n="${numero}" style="left:${x / 4}%;top:${y / 8.6}%" ${etat === "fermee" ? "disabled" : ""} aria-label="Étape ${numero + 1}">${d.icone[THEMES[i]]}</button>`;
    }).join("");
    return `<div class="section" style="--haut:${m.ciel[0]};--bas:${m.ciel[1]};--nuage:${m.nuage}"><div class="colonne">
      <svg class="decor" viewBox="0 0 400 860" aria-hidden="true"><g stroke="${d.ENCRE}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">${m.decor}</g>
      <path d="${CHEMIN}" class="route-bord"/><path d="${CHEMIN}" class="route"/><path d="${CHEMIN}" class="route-points"/></svg>
      <svg class="portique" viewBox="0 0 400 200" aria-hidden="true">${d.portique}</svg>
      <div class="ami ${libre ? "libre" : ""}">${d.yokai(m.ami)}</div>${pierres}</div><div class="nuages"></div></div>`;
  }).reverse().join("") + `<div id="marcheur">${d.yokai(sauvegarde.heros)}</div>`;
  $("#changer").innerHTML = d.yokai(sauvegarde.heros);
}
function placeDe(numero) {
  const pierre = $(`.pierre[data-n="${Math.min(numero, NOMBRE_ETAPES - 1)}"]`);
  const colonne = pierre.parentElement;
  return { x: colonne.offsetLeft + pierre.offsetLeft, y: colonne.parentElement.offsetTop + pierre.offsetTop, pierre };
}
function poserMarcheur(numero) {
  const { x, y } = placeDe(numero);
  $("#marcheur").style.translate = `${x}px ${y}px`;
  return y;
}
const defiler = (y, doux) => $("#carte").scrollTo({ top: y - innerHeight * 0.58, behavior: doux && !calme ? "smooth" : "instant" });

async function allerCarte(depuis = null) {
  montrer("carte");
  dessinerCarte();
  defiler(poserMarcheur(depuis ?? avance()));
  if (depuis !== null && avance() < NOMBRE_ETAPES) {
    await pause(450);
    if (ecran !== "carte") return;
    bruit("saut");
    $("#marcheur").classList.add("saute");
    defiler(poserMarcheur(avance()), true);
    await pause(900);
    $("#marcheur")?.classList.remove("saute");
  }
  if (ecran === "carte" && avance() < NOMBRE_ETAPES && !$("#reglages").open) dire("carte");
}
$("#monde").onclick = (e) => {
  const pierre = e.target.closest(".pierre");
  if (pierre) { bruit("touche"); commencer(Number(pierre.dataset.n)); }
};
$("#changer").onclick = () => { bruit("touche"); choisirYokai(); };
addEventListener("resize", () => { if (ecran === "carte") defiler(poserMarcheur(avance())); });

/* ---------- Une étape ---------- */

let partie = null;
let rappel = 0;

function commencer(numero) {
  const e = etape(numero);
  partie = { numero, e, suite: tirage(e), i: 0, erreurs: 0, pret: false };
  const m = d.MONDES[e.monde];
  const jeu = $("#jeu");
  jeu.style.setProperty("--haut", m.ciel[0]);
  jeu.style.setProperty("--bas", m.ciel[1]);
  $(".horizon").innerHTML = d.horizon(m);
  $("#pierres").innerHTML = Array.from({ length: QUESTIONS + 1 }, (_, i) => `<i class="${i === QUESTIONS ? "but" : ""}">${i === QUESTIONS ? d.lanterne("#ffb400") : ""}</i>`).join("") + `<div id="sauteur">${d.yokai(sauvegarde.heros)}</div>`;
  montrer("jeu");
  sauter(0);
  poser(`theme-${e.theme}`);
}
function sauter(i) {
  const s = $("#sauteur");
  s.style.left = `${((i + 0.5) / (QUESTIONS + 1)) * 100}%`;
  document.querySelectorAll("#pierres > i").forEach((p, n) => p.classList.toggle("allumee", n < i || (i === QUESTIONS && n === i)));
  if (!i) return;
  s.classList.remove("saute");
  void s.offsetWidth;
  s.classList.add("saute");
}

const COULEURS_FORMES = ["#ff5aa5", "#1f8ff0", "#ffb400", "#22b98a", "#8b46ea"];
function carteReponse(q, x, couleur) {
  if (q.theme === "couleur") return d.flamme(x);
  if (q.theme === "forme") return d.forme(x, couleur);
  if (q.theme === "animal") return d.animal(x);
  return `<b>${x}</b>`;
}

function poser(...avant) {
  const q = (partie.q = question(partie.e, partie.suite[partie.i]));
  partie.erreurs = 0;
  partie.pret = true;
  const couleur = melange(COULEURS_FORMES)[0];
  $("#choses").innerHTML = q.chose ? Array.from({ length: Number(q.bonne) }, (_, i) => `<i style="--i:${i}">${d.chose(q.chose)}</i>`).join("") : "";
  $("#scene").classList.toggle("avec-choses", !!q.chose);
  $("#reponses").dataset.nombre = q.choix.length;
  $("#reponses").innerHTML = q.choix.map((x, i) =>
    `<button type="button" class="reponse" data-x="${x}" style="--i:${i};--c:${COULEURS_FORMES[i]}" aria-label="Réponse ${i + 1}"><span>${carteReponse(q, x, couleur)}</span></button>`).join("");
  demander(...avant);
}
/** Pose la question, et la répète si l'enfant ne touche rien. */
async function demander(...avant) {
  clearTimeout(rappel);
  const q = partie.q;
  const complet = await dire(...avant, q.consigne);
  if (complet && ecran === "jeu" && partie.q === q && partie.pret) rappel = setTimeout(demander, 11000);
}
$("#ecouter").onclick = () => {
  if (!partie.pret) return;
  bruit("touche");
  demander();
};

async function compter() {
  const choses = [...document.querySelectorAll("#choses > i")];
  choses.forEach((c) => c.classList.remove("comptee"));
  for (const [i, c] of choses.entries()) {
    c.classList.add("comptee");
    if (!(await dire(`n-${i + 1}`))) return false;
  }
  return true;
}

$("#reponses").onclick = async (e) => {
  const bouton = e.target.closest(".reponse");
  if (!bouton || !partie.pret || bouton.disabled) return;
  clearTimeout(rappel);
  const { q } = partie;
  const ici = () => ecran === "jeu" && partie?.q === q;
  if (bouton.dataset.x !== q.bonne) {
    bruit("faux");
    bouton.disabled = true;
    partie.erreurs++;
    // À la deuxième erreur, la bonne réponse se met à briller.
    if (partie.erreurs > 1) $(`.reponse[data-x="${q.bonne}"]`).classList.add("aide");
    if (q.chose) {
      if ((await dire("comptons")) && ici() && (await compter()) && ici()) demander();
    } else demander(nomDe(q.theme, bouton.dataset.x));
    return;
  }
  partie.pret = false;
  bruit("juste");
  bouton.classList.add("gagnee");
  $("#reponses").classList.add("repondu");
  const r = bouton.getBoundingClientRect();
  lancer(r.left + r.width / 2, r.top + r.height / 2, 26);
  setTimeout(() => { if (ici()) { bruit("saut"); sauter(partie.i + 1); } }, 420);
  await Promise.all([dire(`bravo-${1 + Math.floor(Math.random() * 4)}`, nomDe(q.theme, q.bonne)), pause(1100)]);
  if (!ici()) return;
  $("#reponses").classList.remove("repondu");
  if (++partie.i < QUESTIONS) poser();
  else gagner();
};
$("#retour").onclick = () => { bruit("touche"); allerCarte(); };

/* ---------- Fin d'une étape ---------- */

function gagner() {
  const { numero, e } = partie;
  const nouvelle = numero === avance();
  if (nouvelle) {
    sauvegarde.parcours[sauvegarde.heros] = numero + 1;
    garder();
  }
  const ami = nouvelle && (numero + 1) % THEMES.length === 0 ? d.MONDES[e.monde].ami : null;
  montrer("victoire");
  $("#victoire").style.setProperty("--haut", d.MONDES[e.monde].ciel[0]);
  $("#victoire").style.setProperty("--bas", d.MONDES[e.monde].ciel[1]);
  $(".heros-fete").innerHTML = [sauvegarde.heros, ...(ami ? [ami] : [])].map((h, i) => `<i style="--i:${i}">${d.yokai(h)}</i>`).join("");
  $("#continuer").onclick = () => { bruit("touche"); allerCarte(nouvelle ? numero : null); };
  bruit("fete");
  feu(ami ? 9 : 5);
  if (ami) dire("ami", `moi-${ami}`, ...(numero + 1 === NOMBRE_ETAPES ? ["fin"] : []));
  else dire("gagne");
}

/* ---------- Confettis ---------- */

const toile = $("#confettis");
const crayon = toile.getContext("2d");
let grains = [];
function lancer(x, y, nombre) {
  if (calme) return;
  if (!grains.length) {
    toile.width = innerWidth;
    toile.height = innerHeight;
    requestAnimationFrame(peindre);
  }
  for (let i = 0; i < nombre; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = 3 + Math.random() * 8;
    grains.push({ x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 4, r: 5 + Math.random() * 7, a: angle, vie: 1, c: melange(["#ff4b3e", "#ffd21f", "#22d3c5", "#ff5aa5", "#fff"])[0], etoile: i % 3 === 0 });
  }
}
function peindre() {
  crayon.clearRect(0, 0, toile.width, toile.height);
  grains = grains.filter((g) => (g.vie -= 0.013) > 0);
  for (const g of grains) {
    g.x += g.vx *= 0.97;
    g.y += g.vy += 0.22;
    g.a += 0.12;
    crayon.save();
    crayon.translate(g.x, g.y);
    crayon.rotate(g.a);
    crayon.globalAlpha = Math.min(1, g.vie * 2);
    crayon.fillStyle = g.c;
    crayon.beginPath();
    if (g.etoile) for (let k = 0; k < 10; k++) crayon.lineTo(Math.cos(k * 0.628) * g.r * (k % 2 ? 0.5 : 1.2), Math.sin(k * 0.628) * g.r * (k % 2 ? 0.5 : 1.2));
    else crayon.rect(-g.r / 2, -g.r / 3, g.r, g.r * 0.66);
    crayon.fill();
    crayon.restore();
  }
  if (grains.length) requestAnimationFrame(peindre);
}
async function feu(fois) {
  for (let i = 0; i < fois && ecran === "victoire"; i++) {
    lancer(innerWidth * (0.15 + Math.random() * 0.7), innerHeight * (0.12 + Math.random() * 0.35), 34);
    await pause(380);
  }
}

/* ---------- Espace parents : appui long, pour que l'enfant n'y entre pas ---------- */

let appui = 0;
$("#parents").onpointerdown = (e) => {
  e.currentTarget.classList.add("appui");
  appui = setTimeout(() => {
    silence();
    $("#musique").checked = sauvegarde.musique;
    $("#reglages").showModal();
  }, 1200);
};
for (const nom of ["pointerup", "pointerleave", "pointercancel"]) {
  $("#parents").addEventListener(nom, (e) => { clearTimeout(appui); e.currentTarget.classList.remove("appui"); });
}
$("#parents").oncontextmenu = (e) => e.preventDefault();
$("#musique").onchange = (e) => { sauvegarde.musique = e.target.checked; garder(); reglerMusique(sauvegarde.musique); };
const changerParcours = (n) => { sauvegarde.parcours[sauvegarde.heros] = n; garder(); $("#reglages").close(); allerCarte(); };
$("#tout-ouvrir").onclick = () => changerParcours(NOMBRE_ETAPES);
$("#effacer").onclick = (e) => {
  if (e.target.dataset.sur) changerParcours(0);
  else { e.target.dataset.sur = "1"; e.target.textContent = "Appuyer encore pour tout effacer"; }
};
$("#reglages").onclose = () => { delete $("#effacer").dataset.sur; $("#effacer").textContent = "Recommencer ce parcours"; };
$("#fermer").onclick = () => $("#reglages").close();
document.addEventListener("visibilitychange", () => {
  clearTimeout(rappel);
  if (!document.hidden && ecran === "jeu" && partie.pret) demander();
});
reglerMusique(sauvegarde.musique);
// Le jeu des grands n'existe que sur le serveur de la maison.
fetch("grands/client.js", { method: "HEAD" }).then((r) => ($("#grands").hidden = !r.ok)).catch(() => {});
