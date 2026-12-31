// Les personnages : modelés en code, avec tenues, sacs à dos et danses.
import * as THREE from "./vendor/three.module.min.js";
import { RoundedBoxGeometry } from "./vendor/RoundedBoxGeometry.js";

const cache = new Map();
export const matiere = (couleur, o = {}) => {
  const c = `${couleur}${JSON.stringify(o)}`;
  if (!cache.has(c)) cache.set(c, new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.62, metalness: 0.02, ...o }));
  return cache.get(c);
};
export const lueur = (couleur, force = 1.6) => matiere(couleur, { emissive: couleur, emissiveIntensity: force });
export const piece = (geometrie, m, x = 0, y = 0, z = 0) => {
  const p = new THREE.Mesh(geometrie, m);
  p.position.set(x, y, z);
  p.castShadow = p.receiveShadow = true;
  return p;
};
const boite = (l, h, p, r = 0.08) => new RoundedBoxGeometry(l, h, p, 3, r);
const cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
const boule = (r) => new THREE.SphereGeometry(r, 18, 14);

const PEAUX = ["#f2b98f", "#c98255", "#8d5535"];
const TENUES = {
  rookie: { peau: 0, haut: "#ff8a1f", bas: "#31456e", bras: "#ff8a1f", detail: "#fff1c9", pied: "#f4f6ff", tete: "cheveux", poil: "#5b321c" },
  blaze: { peau: 1, haut: "#e0263c", bas: "#231a2b", bras: "#231a2b", detail: "#ffb400", pied: "#ffb400", tete: "flamme", poil: "#ff6a00" },
  frost: { peau: 0, haut: "#59c9f5", bas: "#e9f7ff", bras: "#59c9f5", detail: "#ffffff", pied: "#2b5f9e", tete: "capuche", poil: "#ffffff" },
  volt: { peau: 2, haut: "#ffe11c", bas: "#23283a", bras: "#23283a", detail: "#19e3ff", pied: "#ffe11c", tete: "casque", poil: "#ffe11c", visiere: "#19e3ff" },
  koi: { peau: 0, haut: "#f5f2ea", bas: "#1c2030", bras: "#ff5a26", detail: "#ff5a26", pied: "#1c2030", tete: "ninja", poil: "#1c2030" },
  cosmo: { peau: 1, haut: "#eef1fb", bas: "#eef1fb", bras: "#eef1fb", detail: "#8b46ff", pied: "#8b46ff", tete: "casque", poil: "#eef1fb", visiere: "#ff9d2e" },
  cactus: { peau: null, couleurPeau: "#3fb457", haut: "#3fb457", bas: "#8a5a34", bras: "#3fb457", detail: "#ffd23f", pied: "#5d3a20", tete: "cactus", poil: "#ff5aa8" },
  orage: { peau: null, couleurPeau: "#2a1950", haut: "#3b1d86", bas: "#17102f", bras: "#3b1d86", detail: "#d06bff", pied: "#d06bff", tete: "orage", poil: "#d06bff", yeux: "#8df6ff" },
};

export function creerHeros(tenue = "rookie", sac = "aucun") {
  const t = TENUES[tenue];
  const corps = new THREE.Group();
  const m = (c) => matiere(c);
  const peau = m(t.couleurPeau ?? PEAUX[t.peau]);
  const bassin = new THREE.Group(); bassin.position.y = 1.02; corps.add(bassin);
  bassin.add(piece(boite(0.62, 0.3, 0.42, 0.1), m(t.bas)), piece(boite(0.66, 0.1, 0.46, 0.04), m(t.detail), 0, 0.16));
  const torse = new THREE.Group(); torse.position.y = 0.14; bassin.add(torse);
  torse.add(piece(boite(0.84, 0.86, 0.5, 0.17), m(t.haut), 0, 0.46));
  torse.add(piece(boite(0.16, 0.72, 0.06, 0.02), m(t.detail), 0, 0.46, 0.24));
  torse.add(piece(boite(0.24, 0.2, 0.05, 0.03), tenue === "orage" || tenue === "volt" ? lueur(t.detail) : m(t.bas), 0.23, 0.6, 0.245));
  torse.add(piece(new THREE.CylinderGeometry(0.14, 0.17, 0.16, 12), peau, 0, 0.93));

  const tete = new THREE.Group(); tete.position.y = 0.98; tete.scale.setScalar(1.24); torse.add(tete);
  tete.add(piece(boite(0.68, 0.66, 0.62, 0.24), peau, 0, 0.33));
  const oeil = t.yeux ? lueur(t.yeux, 2.4) : m("#18142a");
  const paupieres = [];
  for (const s of [-1, 1]) {
    if (!t.yeux) tete.add(piece(boite(0.17, 0.19, 0.03, 0.014), m("#ffffff"), s * 0.155, 0.36, 0.305));
    const o = piece(boite(0.115, 0.16, 0.03, 0.014), oeil, s * 0.145, 0.355, 0.323); paupieres.push(o); tete.add(o);
    const sourcil = piece(boite(0.2, 0.05, 0.04, 0.015), m(t.yeux ? t.poil : tenue === "frost" || tenue === "koi" ? "#4a3222" : t.poil === "#eef1fb" || tenue === "volt" ? "#241a18" : t.poil), s * 0.155, 0.505, 0.315);
    sourcil.rotation.z = -s * 0.13; tete.add(sourcil);
  }
  if (!t.yeux && t.tete !== "ninja") { const bouche = piece(new THREE.TorusGeometry(0.1, 0.024, 8, 16, 2.4), m("#7a2030"), 0.02, 0.2, 0.31); bouche.rotation.z = Math.PI + 0.37 + 0.12; tete.add(bouche); }
  COIFFES[t.tete](tete, t, m);

  const membres = {};
  for (const [nom, s] of [["g", 1], ["d", -1]]) {
    const epaule = new THREE.Group(); epaule.position.set(s * 0.5, 0.76, 0); torse.add(epaule);
    epaule.add(piece(new THREE.CapsuleGeometry(0.135, 0.24, 5, 12), m(t.bras), 0, -0.18));
    const coude = new THREE.Group(); coude.position.y = -0.38; epaule.add(coude);
    coude.add(piece(new THREE.CapsuleGeometry(0.115, 0.2, 5, 12), peau, 0, -0.14), piece(boite(0.25, 0.14, 0.25, 0.05), m(t.detail), 0, -0.24), piece(boule(0.15), m(t.bas), 0, -0.38));
    const hanche = new THREE.Group(); hanche.position.set(s * 0.18, -0.1, 0); bassin.add(hanche);
    hanche.add(piece(new THREE.CapsuleGeometry(0.155, 0.22, 5, 12), m(t.bas), 0, -0.17));
    const genou = new THREE.Group(); genou.position.y = -0.4; hanche.add(genou);
    genou.add(piece(new THREE.CapsuleGeometry(0.135, 0.18, 5, 12), m(t.bas), 0, -0.14), piece(boite(0.29, 0.22, 0.46, 0.08), m(t.pied), 0, -0.4, 0.07));
    Object.assign(membres, { [`epaule${nom}`]: epaule, [`coude${nom}`]: coude, [`hanche${nom}`]: hanche, [`genou${nom}`]: genou });
  }
  const dos = new THREE.Group(); dos.position.set(0, 0.5, -0.27); torse.add(dos);
  SACS[sac]?.(dos, m);
  const planeur = creerPlaneur(t.detail, t.haut); planeur.visible = false; planeur.position.y = 3.3; corps.add(planeur);

  const os = { bassin, torse, tete, ...membres };
  let pose = "attente"; let debut = 0;
  corps.userData = {
    planeur,
    pose(p, temps) { if (p !== pose) { pose = p; debut = temps ?? performance.now() / 1000; } },
    animer(temps) {
      for (const [n, o] of Object.entries(os)) { o.rotation.set(0, 0, 0); if (n === "bassin") o.position.set(0, 1.02, 0); }
      POSES[pose](os, temps, temps - debut);
      const ferme = temps % 3.7 < 0.12 ? 0.12 : 1; for (const o of paupieres) o.scale.y = ferme;
      dos.userData.animer?.(temps);
    },
  };
  return corps;
}

const COIFFES = {
  cheveux(t, c, m) {
    t.add(piece(boite(0.74, 0.28, 0.7, 0.13), m(c.poil), 0, 0.62, -0.02), piece(boite(0.74, 0.42, 0.24, 0.1), m(c.poil), 0, 0.42, -0.26));
    [[-0.24, 0.72, 0.26, 0.5], [0, 0.78, 0.28, 0.1], [0.23, 0.74, 0.25, -0.4]].forEach(([x, y, z, r]) => { const p = piece(cone(0.14, 0.34, 5), m(c.poil), x, y, z); p.rotation.set(0.75, 0, r); t.add(p); });
  },
  flamme(t, c, m) {
    t.add(piece(boite(0.73, 0.2, 0.68, 0.09), m("#231a2b"), 0, 0.6));
    [[0, 0.95, -0.05, 0.27, 0.75, 0], [-0.22, 0.82, 0.05, 0.19, 0.5, 0.4], [0.23, 0.85, 0, 0.19, 0.55, -0.4], [0, 0.82, 0.2, 0.16, 0.4, 0], [0.05, 0.8, -0.28, 0.2, 0.5, 0]].forEach(([x, y, z, r, h, a], i) => { const p = piece(cone(r, h, 6), lueur(i % 2 ? "#ffb400" : c.poil, 0.9), x, y, z); p.rotation.z = a; t.add(p); });
  },
  capuche(t, c, m) {
    t.add(piece(boite(0.86, 0.8, 0.6, 0.27), m(c.haut), 0, 0.4, -0.14));
    const f = piece(new THREE.TorusGeometry(0.39, 0.1, 10, 22), m(c.poil), 0, 0.36, 0.17); f.scale.y = 1.06; t.add(f);
    for (const s of [-1, 1]) t.add(piece(boule(0.13), m(c.poil), s * 0.32, 0.86, -0.1));
  },
  casque(t, c, m) {
    t.add(piece(boite(0.84, 0.82, 0.78, 0.3), m(c.poil), 0, 0.37, -0.02));
    t.add(piece(boite(0.66, 0.36, 0.2, 0.1), matiere(c.visiere, { emissive: c.visiere, emissiveIntensity: 0.55, metalness: 0.5, roughness: 0.15 }), 0, 0.4, 0.33));
    for (const s of [-1, 1]) t.add(piece(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 14).rotateZ(Math.PI / 2), m("#23283a"), s * 0.44, 0.36, 0));
    t.add(piece(boite(0.1, 0.16, 0.62, 0.04), m(c.detail), 0, 0.8, -0.04));
  },
  ninja(t, c, m) {
    t.add(piece(boite(0.74, 0.32, 0.7, 0.14), m(c.poil), 0, 0.64), piece(boite(0.73, 0.3, 0.68, 0.12), m(c.poil), 0, 0.1, 0.01), piece(boite(0.76, 0.12, 0.7, 0.04), m(c.detail), 0, 0.57, 0.01));
    for (const s of [-1, 1]) { const b = piece(boite(0.12, 0.5, 0.04, 0.02), m(c.detail), s * 0.1, 0.4, -0.42); b.rotation.set(0.5, 0, s * 0.3); t.add(b); }
    t.add(piece(boule(0.15), m(c.poil), 0, 0.86, -0.1));
  },
  cactus(t, c, m) {
    t.add(piece(new THREE.CapsuleGeometry(0.33, 0.24, 8, 16), m("#3fb457"), 0, 0.56, -0.05));
    for (let i = 0; i < 8; i++) { const a = i * 0.785; t.add(piece(boite(0.05, 0.5, 0.05, 0.02), m("#2c8a40"), Math.cos(a) * 0.33, 0.7, Math.sin(a) * 0.33 - 0.05)); }
    for (let i = 0; i < 6; i++) { const a = i * 1.047; t.add(piece(boule(0.11), m(c.poil), Math.cos(a) * 0.14, 1.03, Math.sin(a) * 0.14 - 0.05)); }
    t.add(piece(boule(0.1), m("#ffd23f"), 0, 1.09, -0.05));
  },
  orage(t, c, m) {
    t.add(piece(boite(0.82, 0.5, 0.74, 0.2), m("#17102f"), 0, 0.62, -0.06));
    for (const s of [-1, 1]) { const a = piece(cone(0.13, 0.62, 6), lueur(c.poil, 1.4), s * 0.36, 0.98, -0.05); a.rotation.z = -s * 0.5; t.add(a); }
    const d = piece(cone(0.1, 0.36, 4), lueur("#8df6ff", 2), 0, 0.93, 0.2); t.add(d);
  },
};
const SACS = {
  explorateur(d, m) { d.add(piece(boite(0.62, 0.72, 0.34, 0.12), m("#3d8b5a"), 0, 0, -0.16), piece(boite(0.5, 0.26, 0.14, 0.05), m("#ffd23f"), 0, -0.14, -0.36), piece(new THREE.CylinderGeometry(0.12, 0.12, 0.72, 12).rotateZ(1.571), m("#c06b3a"), 0, 0.43, -0.16)); },
  bouclier(d, m) { const b = piece(new THREE.CylinderGeometry(0.52, 0.52, 0.09, 6).rotateX(1.571), matiere("#2f7dff", { metalness: 0.5, roughness: 0.3 }), 0, 0, -0.12); d.add(b, piece(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 6).rotateX(1.571), m("#ffe11c"), 0, 0, -0.14)); },
  jetpack(d, m) {
    const feux = [];
    for (const s of [-1, 1]) { d.add(piece(new THREE.CapsuleGeometry(0.17, 0.46, 6, 14), matiere("#dfe6f5", { metalness: 0.5, roughness: 0.3 }), s * 0.2, 0, -0.17), piece(cone(0.17, 0.2, 14), m("#ff4b3e"), s * 0.2, 0.45, -0.17)); const f = piece(cone(0.12, 0.5, 8).rotateX(Math.PI), lueur("#ffb400", 2.5), s * 0.2, -0.6, -0.17); feux.push(f); d.add(f); }
    d.userData.animer = (t) => feux.forEach((f, i) => f.scale.setY(0.7 + Math.sin(t * 31 + i * 2) * 0.3));
  },
  ailes(d) {
    const l = [];
    for (const s of [-1, 1]) { const g = new THREE.Group(); [0.7, 0.35, 0].forEach((a, i) => { const p = piece(boite(1.05 - i * 0.2, 0.17, 0.04, 0.02), lueur(["#19e3ff", "#ff4bd8", "#8b46ff"][i], 1.8), s * (0.55 - i * 0.08), 0, 0); const h = new THREE.Group(); h.rotation.z = s * a; h.add(p); g.add(h); }); g.position.z = -0.08; l.push([g, s]); d.add(g); }
    d.userData.animer = (t) => l.forEach(([g, s]) => (g.rotation.y = s * (0.35 + Math.sin(t * 3) * 0.25)));
  },
  cristal(d) {
    const g = new THREE.Group(); g.position.z = -0.35; d.add(g);
    g.add(piece(new THREE.OctahedronGeometry(0.32), lueur("#d06bff", 1.3)));
    for (let i = 0; i < 3; i++) { const a = i * 2.094; g.add(piece(new THREE.OctahedronGeometry(0.11), lueur("#8df6ff", 2), Math.cos(a) * 0.5, Math.sin(a) * 0.5)); }
    d.userData.animer = (t) => { g.rotation.z = t; };
  },
};
function creerPlaneur(c1, c2) {
  const g = new THREE.Group();
  for (let i = -3; i <= 3; i++) { const p = piece(boite(0.62, 0.07, 1.9 - Math.abs(i) * 0.16, 0.03), matiere(i % 2 ? c1 : c2), i * 0.58, -(Math.abs(i) ** 1.7) * 0.09); p.rotation.z = -i * 0.11; g.add(p); }
  for (const s of [-1, 1]) { const f = piece(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 5), matiere("#23283a"), s * 0.5, -0.62); f.rotation.z = -s * 0.25; g.add(f); }
  return g;
}

const s = Math.sin; const c = Math.cos;
const POSES = {
  attente(o, t) { o.torse.rotation.x = 0.03 + s(t * 1.8) * 0.025; o.tete.rotation.y = s(t * 0.6) * 0.3; o.epauleg.rotation.set(0.05, 0, 0.16 + s(t * 1.8) * 0.03); o.epauled.rotation.set(0.05, 0, -0.16 - s(t * 1.8) * 0.03); o.coudeg.rotation.x = o.couded.rotation.x = -0.3; o.hancheg.rotation.z = 0.08; o.hanched.rotation.z = -0.08; o.bassin.position.y = 1.02 + s(t * 1.8) * 0.012; },
  course(o, t) { const v = t * 12; o.bassin.position.y = 1.0 + Math.abs(s(v)) * 0.1; o.torse.rotation.x = 0.22; o.torse.rotation.y = s(v) * 0.16; o.hancheg.rotation.x = s(v) * 0.95; o.hanched.rotation.x = -s(v) * 0.95; o.genoug.rotation.x = Math.max(0, c(v)) * 1.3; o.genoud.rotation.x = Math.max(0, -c(v)) * 1.3; o.epauleg.rotation.x = -s(v) * 0.95; o.epauled.rotation.x = s(v) * 0.95; o.coudeg.rotation.x = o.couded.rotation.x = -1.3; o.tete.rotation.x = -0.15; },
  vol(o, t) { o.epauleg.rotation.set(-0.15, 0, 2.75); o.epauled.rotation.set(-0.15, 0, -2.75); o.hancheg.rotation.x = 0.35 + s(t * 3) * 0.2; o.hanched.rotation.x = 0.15 - s(t * 3) * 0.2; o.genoug.rotation.x = 0.6; o.genoud.rotation.x = 0.4; o.torse.rotation.z = s(t * 2) * 0.06; },
  touche(o, t, d) { const k = Math.max(0, 1 - d * 1.2); o.torse.rotation.x = 0.45 * k; o.torse.rotation.z = s(d * 40) * 0.12 * k; o.epauleg.rotation.set(-1.9 * k, 0, 0.4); o.epauled.rotation.set(-1.9 * k, 0, -0.4); o.coudeg.rotation.x = o.couded.rotation.x = -1.4 * k - 0.2; o.hancheg.rotation.x = o.hanched.rotation.x = -0.5 * k; o.genoug.rotation.x = o.genoud.rotation.x = 0.9 * k; o.bassin.position.y = 1.02 - 0.18 * k; },
  batir(o, t) { o.epauled.rotation.x = -1.9 + s(t * 16) * 0.7; o.couded.rotation.x = -0.7; o.epauleg.rotation.set(-0.7, 0, 0.3); o.coudeg.rotation.x = -0.9; o.torse.rotation.x = 0.12; },
  salut(o, t) { o.epauled.rotation.set(0, 0, -2.6 + s(t * 9) * 0.35); o.couded.rotation.z = -0.2; o.epauleg.rotation.set(0, 0, 0.5); o.coudeg.rotation.set(-1.4, 0, -0.8); o.bassin.position.y = 1.02 + Math.abs(s(t * 4.5)) * 0.08; o.tete.rotation.z = s(t * 4.5) * 0.12; o.bassin.rotation.z = s(t * 4.5) * 0.05; },
  robotdance(o, t) { const k = Math.floor(t * 3.4) % 4; o.epauleg.rotation.set([-1.57, 0, -1.57, 0][k], 0, [0, 1.57, 0, 1.57][k]); o.epauled.rotation.set([0, -1.57, 0, -1.57][k], 0, [-1.57, 0, -1.57, 0][k]); o.coudeg.rotation.x = [-1.57, 0, 0, -1.57][k]; o.couded.rotation.x = [0, -1.57, -1.57, 0][k]; o.torse.rotation.y = [0.4, -0.4, 0.4, -0.4][k]; o.tete.rotation.y = [-0.6, 0.6, 0, 0][k]; o.bassin.position.y = [1.02, 0.96, 1.02, 0.96][k]; },
  toupie(o, t) { const v = t * 7; o.bassin.rotation.y = v; o.bassin.position.y = 1.02 + Math.abs(s(v / 2)) * 0.22; o.epauleg.rotation.z = 1.5 + s(v) * 0.2; o.epauled.rotation.z = -1.5 - s(v) * 0.2; o.hancheg.rotation.x = -0.5; o.genoug.rotation.x = 1.4; },
  vague(o, t) { const v = t * 5; o.epauleg.rotation.z = 1.57 + s(v) * 0.45; o.coudeg.rotation.z = s(v - 0.9) * 0.7; o.epauled.rotation.z = -1.57 + s(v - 2.4) * 0.45; o.couded.rotation.z = s(v - 3.3) * 0.7; o.torse.rotation.z = s(v - 1.6) * 0.16; o.bassin.position.x = s(v / 2) * 0.16; o.bassin.rotation.z = -s(v / 2) * 0.1; o.genoug.rotation.x = 0.2 + s(v / 2) * 0.2; o.hancheg.rotation.x = -0.1 - s(v / 2) * 0.1; o.tete.rotation.z = s(v - 1.6) * -0.2; },
};
