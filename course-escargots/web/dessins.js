// Tous les dessins du jeu, en SVG. Personnages originaux, inspirés du folklore japonais.

export const ENCRE = "#2a1650";
const TRAIT = `stroke="${ENCRE}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`;

const svg = (contenu, classe = "", boite = "0 0 200 200") =>
  `<svg class="${classe}" viewBox="${boite}" aria-hidden="true"><g ${TRAIT}>${contenu}</g></svg>`;

const oeil = (x, y, r) =>
  `<g class="oeil" style="transform-origin:${x}px ${y}px"><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.2}" fill="#fff" stroke-width="5"/>` +
  `<g stroke="none"><ellipse cx="${x}" cy="${y + 1}" rx="${r * 0.62}" ry="${r * 0.82}" fill="${ENCRE}"/><circle cx="${x + r * 0.2}" cy="${y - r * 0.35}" r="${r * 0.27}" fill="#fff"/></g></g>`;
const yeux = (x, y, ecart, r = 17) => oeil(x - ecart, y, r) + oeil(x + ecart, y, r);
const petitsYeux = (x, y, ecart, r = 9) =>
  [x - ecart, x + ecart].map((cx) => `<g class="oeil" stroke="none" style="transform-origin:${cx}px ${y}px"><ellipse cx="${cx}" cy="${y}" rx="${r}" ry="${r * 1.25}" fill="${ENCRE}"/><circle cx="${cx + r * 0.25}" cy="${y - r * 0.4}" r="${r * 0.38}" fill="#fff"/></g>`).join("");
const joues = (x, y, ecart, couleur = "#ff5d8a") =>
  `<g stroke="none" fill="${couleur}" opacity=".55"><ellipse cx="${x - ecart}" cy="${y}" rx="11" ry="7"/><ellipse cx="${x + ecart}" cy="${y}" rx="11" ry="7"/></g>`;
const sourire = (x, y, l = 13) => `<path d="M${x - l} ${y}q${l} ${l * 1.1} ${l * 2} 0" fill="none"/>`;
const rire = (x, y, l = 16) =>
  `<path d="M${x - l} ${y}h${l * 2}q-2 ${l * 1.4}-${l} ${l * 1.4}t-${l}-${l * 1.4}z" fill="#8f1239" stroke-width="5"/><path d="M${x - l * 0.5} ${y + l * 1.05}q${l * 0.5}-${l * 0.6} ${l} 0-${l * 0.5} ${l * 0.45}-${l} 0z" fill="#ff7f9f" stroke="none"/>`;
const miroir = (dessin) => dessin + `<g transform="matrix(-1 0 0 1 200 0)">${dessin}</g>`;

/* ---------- Les yokais ---------- */

const YOKAIS = {
  // Lanterne de papier
  lumi: `<path class="flamme" d="M100 34c-15-8-13-20 0-31 0 9 14 12 13 21-1 7-6 9-13 10z" fill="#ffd21f"/>
    <path d="M44 112q-20-2-27 15M156 112q20-2 27 15" fill="none" stroke-width="12"/>
    <path d="M80 176l-5 15M120 176l5 15" stroke-width="13"/>
    <path d="M66 46h68c30 22 38 98 0 126H66C28 144 36 68 66 46z" fill="#ff4b3e"/>
    <path d="M48 76q52 14 104 0M42 142q58 14 116 0" fill="none" stroke="#c51f3c" stroke-width="5"/>
    <path d="M60 60q-11 19-11 40" fill="none" stroke="#ffb199" stroke-width="8"/>
    <rect x="62" y="34" width="76" height="17" rx="7" fill="#3f2a86"/><rect x="62" y="165" width="76" height="17" rx="7" fill="#3f2a86"/>
    ${yeux(100, 98, 24, 19)}${joues(100, 124, 44, "#ffd21f")}${rire(100, 122, 17)}`,
  // Kappa
  kapi: `<ellipse cx="100" cy="150" rx="53" ry="38" fill="#a8622d"/><path d="M72 180l-6 11M128 180l6 11" stroke-width="15" stroke="${ENCRE}"/>
    <ellipse cx="100" cy="153" rx="36" ry="32" fill="#ffe59a"/><path d="M57 142q-23 0-29 18M143 142q23 0 29 18" fill="none" stroke-width="13"/>
    <circle cx="100" cy="88" r="57" fill="#36c26b"/>
    <path d="M42 70L30 47l27 3 1-21 23 13 19-17 19 17 23-13 1 21 27-3-12 23c-22-18-94-18-116 0z" fill="#15705a"/>
    <ellipse cx="100" cy="42" rx="33" ry="11" fill="#7fe6ff"/><path d="M83 40q9-4 17-3" stroke="#fff" stroke-width="4" fill="none"/>
    ${yeux(100, 86, 25, 18)}${joues(100, 110, 45)}
    <path d="M74 112q26-17 52 0-7 22-26 22t-26-22z" fill="#ffc52e"/><path d="M78 114q22 9 44 0" fill="none" stroke-width="4"/>`,
  // Petit nuage d'orage
  goro: `<path class="flamme" d="M108 58l-20-6 14-31 24 4-9 14 16 2z" fill="#ffd21f"/>
    <path d="M52 158c-34 0-45-40-17-54-6-34 32-50 50-32 14-24 60-16 60 14 32-2 44 32 24 50 6 28-32 36-44 20-16 18-46 18-55 0-5 3-11 3-18 2z" fill="#5cc6ff"/>
    <path d="M44 106q-3-24 18-29" fill="none" stroke="#d3f3ff" stroke-width="8"/>
    <path d="M70 172l-9 14h13l-7 12M133 170l-9 14h13l-7 12" fill="none" stroke="#ffd21f" stroke-width="6"/>
    ${yeux(103, 108, 25, 18)}${joues(103, 132, 46)}${rire(103, 130, 14)}`,
  // Renardeau aux flammes turquoise
  kitsou: `<g class="flamme"><path d="M146 160c38 0 48-36 34-66-4 13-14 11-18 4-11 21-12 34-32 48z" fill="#22d3c5"/><path d="M152 148c16-3 20-18 16-32-6 10-13 17-22 24z" fill="#c8fff6" stroke="none"/></g>
    <path d="M62 188c-6-34 6-58 38-58s44 24 38 58z" fill="#fff3dc"/><path d="M84 188v-14M116 188v-14" />
    <path d="M44 74L38 16l46 30zM156 74l6-58-46 30z" fill="#fff3dc"/><path d="M53 56l-3-22 19 14zM147 56l3-22-19 14z" fill="#22d3c5" stroke="none"/>
    <path d="M100 36c42 0 66 28 66 58 0 20-36 48-66 48S34 114 34 94c0-30 24-58 66-58z" fill="#fff3dc"/>
    <path class="flamme" d="M100 66c-12-8-9-20 0-29 9 9 12 21 0 29z" fill="#ff4b8b" stroke-width="4"/>
    ${yeux(100, 90, 29, 17)}${joues(100, 114, 47)}<path d="M93 107h14l-7 8z" fill="${ENCRE}" stroke-width="4"/><path d="M86 119q7 8 14 0 7 8 14 0" fill="none" stroke-width="5"/>
    <path d="M66 141q34 20 68 0l-3 15q-31 15-62 0z" fill="#ff4b8b"/>`,
  // Vieux parapluie
  paraplou: `<path d="M100 130v38q0 20 18 18" fill="none" stroke-width="16"/><path d="M100 130v38q0 20 18 18" fill="none" stroke="#ffd9a8" stroke-width="5"/>
    <path d="M44 112q-22 4-28 22M156 112q22 4 28 22" fill="none" stroke-width="11"/><path d="M100 24V8" stroke-width="10"/>
    <path d="M100 20c14 30 58 70 74 108-14-9-24-7-36 6-12-11-26-11-38 0-12-11-26-11-38 0-12-13-22-15-36-6 16-38 60-78 74-108z" fill="#8b46ea"/>
    <path d="M100 20c-8 34-28 72-38 114M100 20c8 34 28 72 38 114" fill="none" stroke="#5a22b5" stroke-width="5"/>
    ${yeux(100, 88, 22, 17)}${joues(100, 112, 38, "#ff9ad5")}${rire(100, 110, 13)}`,
  // Tanuki
  tanou: `<path d="M48 186c-10-38 14-58 52-58s62 20 52 58z" fill="#a86838"/><ellipse cx="100" cy="168" rx="32" ry="27" fill="#ffeccb"/>
    <circle cx="48" cy="54" r="19" fill="#7a4524"/><circle cx="152" cy="54" r="19" fill="#7a4524"/>
    <path d="M100 38c44 0 68 26 68 56 0 28-34 46-68 46s-68-18-68-46c0-30 24-56 68-56z" fill="#c98549"/>
    <path d="M91 88c-6-20-48-14-53 8 6 22 44 22 53-8zM109 88c6-20 48-14 53 8-6 22-44 22-53-8z" fill="#5b3018" stroke="none"/>
    ${yeux(100, 89, 28, 15)}<ellipse cx="100" cy="116" rx="26" ry="19" fill="#ffeccb" stroke-width="4"/><ellipse cx="100" cy="106" rx="9" ry="6" fill="${ENCRE}" stroke="none"/>${sourire(100, 117, 10)}
    <path d="M100 40c-28-4-34-26-26-36 16 0 30 14 26 36zM100 40c4-24 24-32 38-26 0 18-16 28-38 26z" fill="#4ccf5b"/>`,
  // Champignon de la forêt
  moki: `<path d="M64 102h72c8 34 14 60-2 78-18 10-50 10-68 0-16-18-10-44-2-78z" fill="#fff0d2"/><path d="M60 136q-20 2-26 20M140 136q20 2 26 20" fill="none" stroke-width="11"/>
    <path d="M18 104C16 48 56 16 100 16s84 32 82 88c-24 14-140 14-164 0z" fill="#ff5aa5"/>
    <g fill="#fff" stroke-width="4"><ellipse cx="100" cy="42" rx="20" ry="14"/><ellipse cx="50" cy="76" rx="14" ry="16"/><ellipse cx="150" cy="76" rx="14" ry="16"/><ellipse cx="100" cy="88" rx="13" ry="9"/></g>
    ${yeux(100, 131, 19, 14)}${joues(100, 150, 27)}${sourire(100, 152, 10)}`,
  // Petit dragon
  rio: `<path d="M144 172c36 4 46-28 26-44 2 12-10 20-30 18z" fill="#ffb400"/><path d="M58 188c-8-40 12-60 42-60s50 20 42 60z" fill="#ffc928"/><path d="M80 188c-4-26 4-40 20-40s24 14 20 40z" fill="#fff4c4" stroke-width="4"/>
    <path d="M62 50C44 44 40 26 46 8c8 14 24 14 32 30zM138 50c18-6 22-24 16-42-8 14-24 14-32 30z" fill="#ff5b3a"/>
    <path d="M36 86l-22-10 6 26-14 12 32 8zM164 86l22-10-6 26 14 12-32 8z" fill="#ff5b3a"/>
    <path d="M100 32c42 0 66 24 66 56 0 34-30 54-66 54S34 122 34 88c0-32 24-56 66-56z" fill="#ffc928"/>
    <path d="M100 34l-13 22h26z" fill="#ff5b3a"/>
    ${yeux(100, 84, 28, 18)}${joues(100, 108, 48)}<path d="M92 104h.1M108 104h.1" stroke-width="7"/><path d="M76 114q24 20 48 0" fill="none"/><path d="M84 119l5 9 6-6zM116 119l-5 9-6-6z" fill="#fff" stroke-width="3"/>`,
};
export const yokai = (nom) => svg(YOKAIS[nom], `yokai ${nom}`);

/* ---------- Les animaux ---------- */

const ANIMAUX = {
  chat: `${miroir(`<path d="M42 84L36 22l48 32z" fill="#ff9d3c"/><path d="M52 62l-3-20 18 13z" fill="#ffc7d2" stroke="none"/>`)}
    <ellipse cx="100" cy="108" rx="70" ry="62" fill="#ff9d3c"/><path d="M100 48v24M78 52l4 18M122 52l-4 18" stroke="#c55f13" stroke-width="8"/>
    ${petitsYeux(100, 102, 30, 11)}<ellipse cx="100" cy="134" rx="29" ry="20" fill="#fff" stroke="none"/><path d="M92 120h16l-8 9z" fill="#ff5d8a" stroke-width="4"/><path d="M84 134q8 10 16-3 8 13 16 3" fill="none" stroke-width="5"/>
    <path d="M50 122l-34-7M50 134l-34 5M150 122l34-7M150 134l34 5" stroke-width="4"/>`,
  chien: `<ellipse cx="100" cy="104" rx="62" ry="66" fill="#d99a5b"/>
    ${miroir(`<path d="M50 54C14 48 6 96 20 132c12 14 30 2 32-20z" fill="#7d4522"/>`)}
    ${petitsYeux(100, 92, 27, 11)}<ellipse cx="100" cy="132" rx="36" ry="28" fill="#fff1dc" stroke-width="4"/><ellipse cx="100" cy="117" rx="15" ry="11" fill="${ENCRE}"/>
    <path d="M90 146h20v18q-10 12-20 0z" fill="#ff6f8f" stroke-width="5"/><path d="M78 138q11 14 22 0 11 14 22 0" fill="none" stroke-width="5"/>`,
  vache: `${miroir(`<path d="M62 50C40 48 32 30 38 14c10 12 24 12 38 24z" fill="#ffe9b8"/><path d="M46 78C18 62 4 78 8 90c10 14 30 14 42 6z" fill="#fff"/>`)}
    <path d="M100 36c44 0 58 30 54 66-2 34-14 52-54 52s-52-18-54-52c-4-36 10-66 54-66z" fill="#fff"/>
    <path d="M112 38c34 2 46 30 41 62-26 4-44-24-41-62z" fill="#33284a" stroke="none"/><path d="M47 104c10-8 18 0 16 14-4 10-10 10-14 8z" fill="#33284a" stroke="none"/>
    <g class="oeil" style="transform-origin:128px 88px"><circle cx="128" cy="88" r="14" fill="#fff" stroke="none"/></g>${petitsYeux(100, 88, 28, 10)}
    <ellipse cx="100" cy="142" rx="52" ry="31" fill="#ffb3c4"/><path d="M80 136v5M120 136v5" stroke-width="10"/><path d="M84 156q16 9 32 0" fill="none" stroke-width="5"/>`,
  cochon: `${miroir(`<path d="M46 80C28 50 34 28 42 24c20 2 36 14 42 28z" fill="#ff86ad"/>`)}
    <ellipse cx="100" cy="108" rx="72" ry="62" fill="#ffa9c4"/>${petitsYeux(100, 90, 36, 10)}${joues(100, 122, 52, "#ff4f86")}
    <ellipse cx="100" cy="118" rx="30" ry="22" fill="#ff7ba6"/><path d="M90 114v8M110 114v8" stroke-width="9"/><path d="M82 148q18 12 36 0" fill="none"/>`,
  mouton: `<path d="M100 22c16-12 36-6 40 10 20-2 34 14 28 32 18 8 20 32 6 42 8 20-6 38-24 36-6 20-32 26-50 14-18 12-44 6-50-14-18 2-32-16-24-36-14-10-12-34 6-42-6-18 8-34 28-32 4-16 24-22 40-10z" fill="#fff"/>
    ${miroir(`<path d="M60 88C36 76 22 90 24 102c12 12 26 10 38 4z" fill="#5a4470"/>`)}
    <path d="M100 62c30 0 42 20 40 50-2 34-18 58-40 58s-38-24-40-58c-2-30 10-50 40-50z" fill="#6d5587"/>
    <path d="M66 74c4-22 24-26 34-16 10-10 30-6 34 16-10 12-24 8-34 2-10 6-24 10-34-2z" fill="#fff" stroke-width="5"/>
    ${yeux(100, 104, 18, 12)}<path d="M92 134l8 7 8-7M100 141v7M88 152q12 8 24 0" fill="none" stroke-width="5"/>`,
  lapin: `${miroir(`<path d="M86 84C62 62 50 28 64 10c22-4 32 30 32 68z" fill="#e9e4f5"/><path d="M80 62C70 46 66 30 70 24c10 2 14 20 14 38z" fill="#ffafc6" stroke="none"/>`)}
    <ellipse cx="100" cy="124" rx="60" ry="55" fill="#e9e4f5"/>${petitsYeux(100, 114, 27, 11)}${joues(100, 138, 42)}
    <path d="M92 130h16l-8 9z" fill="#ff5d8a" stroke-width="4"/><path d="M92 146h16v17H92z" fill="#fff" stroke-width="4"/><path d="M100 146v17" stroke-width="3"/><path d="M82 143q9 9 18 0 9 9 18 0" fill="none" stroke-width="5"/>`,
  canard: `<path d="M94 34c-6-16 2-26 12-28 0 10 10 12 14 8 2 14-6 22-14 22z" fill="#ffd21f"/><ellipse cx="100" cy="96" rx="62" ry="64" fill="#ffd93b"/>
    ${petitsYeux(100, 80, 28, 11)}${joues(100, 104, 46, "#ff8a3c")}<path d="M54 118q46-32 92 0c6 14-6 22-18 20q-28 14-56 0c-12 2-24-6-18-20z" fill="#ff8a1f"/><path d="M58 122q42 16 84 0" fill="none" stroke-width="5"/><path d="M90 108h.1M110 108h.1" stroke-width="7"/>`,
  grenouille: `<circle cx="58" cy="58" r="30" fill="#59cf4d"/><circle cx="142" cy="58" r="30" fill="#59cf4d"/><ellipse cx="100" cy="114" rx="80" ry="55" fill="#59cf4d"/>
    <path d="M36 128q64 62 128 0-12 38-64 38t-64-38z" fill="#d6f7a8" stroke="none"/>${yeux(100, 57, 42, 18)}<path d="M42 118q58 48 116 0" fill="none"/>${joues(100, 116, 66)}<path d="M92 98h.1M108 98h.1" stroke-width="6"/>`,
  lion: `<path d="M100 8l20 14 24-6 8 23 24 8-3 25 19 17-15 20 8 24-22 11-5 25-25-2-16 19-17-13-17 13-16-19-25 2-5-25-22-11 8-24-15-20 19-17-3-25 24-8 8-23 24 6z" fill="#c4581a"/>
    <circle cx="56" cy="62" r="15" fill="#ffb938"/><circle cx="144" cy="62" r="15" fill="#ffb938"/><ellipse cx="100" cy="102" rx="54" ry="52" fill="#ffc34a"/>
    ${petitsYeux(100, 92, 23, 10)}<ellipse cx="100" cy="126" rx="28" ry="20" fill="#fff1cf" stroke="none"/><path d="M88 108h24l-12 12z" fill="${ENCRE}" stroke-width="4"/><path d="M82 128q9 10 18-3 9 13 18 3M100 118v8" fill="none" stroke-width="5"/>`,
  poisson: `<path d="M146 100c14-32 32-38 44-36-8 22-8 50 0 72-12 2-30-4-44-36z" fill="#ff5a4b"/><path d="M74 54c8-26 38-28 54-20-8 6-8 20-6 30zM82 146c8 22 30 24 42 18-6-6-6-14-4-24z" fill="#ff5a4b"/>
    <path d="M10 102c20-38 54-54 84-50 32 2 50 26 62 48-12 24-30 48-62 50-30 4-64-12-84-48z" fill="#19b5c9"/><path d="M92 54q22 46 0 94M122 66q14 34 0 70" fill="none" stroke="#8ff0f5" stroke-width="7"/>
    ${oeil(54, 90, 15)}<path d="M24 114q12 10 24 4" fill="none" stroke-width="5"/>`,
  elephant: `${miroir(`<path d="M60 58C22 26 0 56 6 96c6 36 34 44 58 28z" fill="#8fa9d8"/><path d="M52 74C32 58 20 72 24 94c4 20 18 24 30 18z" fill="#ffb7cd" stroke="none"/>`)}
    <path d="M100 34c40 0 56 28 52 62-3 28-22 38-34 42v26c0 26-36 28-40 4-2-12 14-14 18-4v-22C66 142 50 126 48 96c-4-34 12-62 52-62z" fill="#a6bde6"/>
    ${petitsYeux(100, 88, 28, 10)}${joues(100, 112, 38)}<path d="M92 124q14 5 25 0M96 140q10 4 21 0" fill="none" stroke-width="4"/>`,
  singe: `<circle cx="30" cy="98" r="23" fill="#8a4f2b"/><circle cx="170" cy="98" r="23" fill="#8a4f2b"/><circle cx="30" cy="98" r="11" fill="#ffcf9f" stroke="none"/><circle cx="170" cy="98" r="11" fill="#ffcf9f" stroke="none"/>
    <path d="M100 28c-2-12 6-18 14-18-2 8 2 10 6 10-2 10-10 14-20 8z" fill="#8a4f2b"/><circle cx="100" cy="98" r="68" fill="#8a4f2b"/>
    <path d="M100 72c12-20 48-14 46 16-1 14-6 20-6 26 6 32-14 46-40 46s-46-14-40-46c0-6-5-12-6-26-2-30 34-36 46-16z" fill="#ffcf9f" stroke-width="4"/>
    ${petitsYeux(100, 92, 23, 10)}<path d="M94 114h.1M106 114h.1" stroke-width="6"/><path d="M74 128q26 26 52 0" fill="none"/>`,
};
export const animal = (nom) => svg(ANIMAUX[nom], "animal");

/* ---------- Couleurs, formes, choses à compter ---------- */

export const TEINTES = {
  rouge: "#f0252f", bleu: "#1f6ff0", jaune: "#ffd91a", vert: "#22b14c", orange: "#ff8a0f",
  violet: "#8433dd", rose: "#ff8ec7", marron: "#8a4f2b", noir: "#25222c", blanc: "#ffffff",
};
// Un petit feu follet de la couleur demandée
export function flamme(couleur) {
  const sombre = couleur === "noir";
  const bouche = sombre ? `<g stroke="#fff">${sourire(98, 136, 13)}</g>` : sourire(98, 136, 13);
  return svg(`<path class="flamme" d="M96 184c-44 0-68-28-66-62 2-40 38-48 34-84-1-10-4-18-8-26 34 6 52 26 54 50 6-6 8-14 7-24 32 20 50 50 50 84 0 36-27 62-71 62z" fill="${TEINTES[couleur]}"/>
    <path d="M50 134q-3-28 18-44" fill="none" stroke="#fff" stroke-opacity="${sombre ? 0.35 : 0.65}" stroke-width="9"/>${yeux(98, 114, 23, 15)}${bouche}`, "feu");
}

const FORMES = {
  rond: '<circle cx="100" cy="100" r="74"/>', carre: '<rect x="32" y="32" width="136" height="136" rx="5"/>',
  triangle: '<path d="M100 28l80 142H20z"/>', rectangle: '<rect x="14" y="54" width="172" height="92" rx="5"/>',
  etoile: '<path d="M100 18l25 53 57 8-42 40 11 58-51-28-51 28 11-58-42-40 57-8z"/>',
  coeur: '<path d="M100 174C44 134 18 104 22 70c4-38 56-46 78-8 22-38 74-30 78 8 4 34-22 64-78 104z"/>',
  losange: '<path d="M100 14l60 86-60 86-60-86z"/>', ovale: '<ellipse cx="100" cy="100" rx="84" ry="50"/>',
};
export const forme = (nom, couleur) => svg(`<g fill="${couleur}">${FORMES[nom]}</g>`, "forme");

const CHOSES = {
  luciole: `<circle cx="100" cy="116" r="66" fill="#fff27a" opacity=".35" stroke="none"/><path d="M92 74C64 30 24 44 30 70c6 22 40 26 62 12zM108 74c28-44 68-30 62-4-6 22-40 26-62 12z" fill="#d9f6ff"/><ellipse cx="100" cy="118" rx="38" ry="48" fill="#ffd91a"/><path d="M64 104c2-26 18-36 36-36s34 10 36 36q-36 12-72 0z" fill="#4a2f86"/>${yeux(100, 90, 14, 9)}<path d="M66 134q34 12 68 0" fill="none" stroke-width="5"/>`,
  gateau: `<path d="M100 40v150" stroke="#b9793a" stroke-width="13"/><circle cx="100" cy="46" r="34" fill="#ff9ac0"/><circle cx="100" cy="96" r="34" fill="#fff"/><circle cx="100" cy="146" r="34" fill="#8edb63"/>${petitsYeux(100, 94, 12, 5)}${sourire(100, 104, 7)}`,
  champignon: `<path d="M76 104h48c4 30 12 50 2 68-14 8-38 8-52 0-10-18-2-38 2-68z" fill="#fff0d2"/><path d="M22 108C22 52 60 24 100 24s78 28 78 84c-24 12-132 12-156 0z" fill="#f0353b"/><g fill="#fff" stroke="none"><circle cx="100" cy="52" r="14"/><circle cx="56" cy="80" r="12"/><circle cx="144" cy="80" r="12"/></g>${petitsYeux(100, 136, 13, 6)}`,
};
export const chose = (nom) => svg(CHOSES[nom], "chose");

/* ---------- Icônes ---------- */

export const icone = {
  couleur: svg(`<path d="M60 176c-26 0-40-16-40-36 0-24 40-60 40-60s40 36 40 60c0 20-14 36-40 36z" fill="#f0252f"/><path d="M140 176c-26 0-40-16-40-36 0-24 40-60 40-60s40 36 40 60c0 20-14 36-40 36z" fill="#1f6ff0"/><path d="M100 112c-26 0-40-16-40-36 0-24 40-60 40-60s40 36 40 60c0 20-14 36-40 36z" fill="#ffd91a"/>`),
  forme: svg(`<rect x="96" y="96" width="78" height="78" rx="4" fill="#1f6ff0"/><circle cx="64" cy="130" r="42" fill="#ff5aa5"/><path d="M100 18l44 76H56z" fill="#22b14c"/>`),
  animal: svg(ANIMAUX.lapin),
  lettre: `<b>A</b>`,
  chiffre: `<b>3</b>`,
  son: svg(`<path d="M24 78h34l46-40v124l-46-40H24z" fill="#fff"/><path class="onde" d="M130 74q20 26 0 52M154 52q38 48 0 96" fill="none" stroke-width="13"/>`),
  jouer: svg(`<path d="M62 34q-12-6-12 8v116q0 14 12 8l100-58q11-8 0-16z" fill="#fff"/>`),
  suite: svg(`<path d="M22 78h76V34l82 66-82 66v-44H22z" fill="#fff"/>`),
  carte: svg(`<path d="M20 100l80-72 80 72h-22v68H42v-68z" fill="#fff"/><path d="M84 168v-42h32v42" fill="#ffb938"/>`),
  parent: svg(`<path d="M100 66a34 34 0 100 68 34 34 0 000-68zM88 18h24l5 22 18 8 20-12 17 17-12 20 8 18 22 5v24l-22 5-8 18 12 20-17 17-20-12-18 8-5 22H88l-5-22-18-8-20 12-17-17 12-20-8-18-22-5V96l22-5 8-18-12-20 17-17 20 12 18-8z" fill="#fff" fill-rule="evenodd"/>`),
  cadenas: svg(`<path d="M64 92V66c0-48 72-48 72 0v26" fill="none" stroke-width="14"/><rect x="42" y="90" width="116" height="84" rx="16" fill="#cfc4ec"/><circle cx="100" cy="126" r="11" fill="${ENCRE}"/>`),
};

/* ---------- Décors ---------- */

export const lanterne = (couleur = "#ff4b3e") =>
  `<svg viewBox="0 0 80 130" aria-hidden="true"><g ${TRAIT} stroke-width="5"><path d="M40 0v22" /><path d="M22 28h36c22 16 22 56 0 70H22C0 84 0 44 22 28z" fill="${couleur}"/><path d="M8 50q32 9 64 0M8 76q32 9 64 0" fill="none" stroke-width="3" opacity=".5"/><rect x="22" y="20" width="36" height="11" rx="4" fill="#3f2a86"/><rect x="22" y="94" width="36" height="11" rx="4" fill="#3f2a86"/><path d="M40 105v20" stroke="#ffd21f"/></g><ellipse cx="40" cy="62" rx="13" ry="20" fill="#fff6b0" opacity=".8"/></svg>`;

export const portique = `<g ${TRAIT}><rect x="118" y="60" width="18" height="118" fill="#f0353b"/><rect x="264" y="60" width="18" height="118" fill="#f0353b"/><rect x="112" y="166" width="30" height="16" rx="3" fill="#33284a"/><rect x="258" y="166" width="30" height="16" rx="3" fill="#33284a"/><rect x="104" y="72" width="192" height="15" fill="#f0353b"/><path d="M84 32q116 22 232 0l-8 26q-108 14-216 0z" fill="#f0353b"/><path d="M80 24q120 22 240 0l-4 13q-116 20-232 0z" fill="#33284a"/><rect x="186" y="50" width="28" height="30" rx="3" fill="#ffd21f"/></g>`;

const maison = (x, y, e, mur, toit) => `<g transform="translate(${x} ${y}) scale(${e})"><rect x="-44" y="-62" width="88" height="62" fill="${mur}"/><path d="M-68-56Q-40-66-26-104H26Q40-66 68-56z" fill="${toit}"/><rect x="-30" y="-44" width="24" height="24" fill="#ffe66b"/><path d="M-18-44v24M-30-32h24" stroke-width="3"/><rect x="8" y="-46" width="24" height="46" fill="#ffe66b"/><path d="M20-46V0" stroke-width="3"/></g>`;
const bambou = (x, y, h, c) => `<path d="M${x} ${y}v-${h}" stroke-width="24"/><path d="M${x} ${y}v-${h}" stroke="${c}" stroke-width="14" stroke-dasharray="44 5"/><path d="M${x + 6} ${y - h * 0.7}q30-30 52-12-20 20-52 12zM${x - 6} ${y - h * 0.45}q-30-26-52-8 24 20 52 8z" fill="#7be05a" stroke-width="4"/>`;
const nenuphar = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="42" ry="15" fill="#23b777"/><path d="M${x} ${y - 6}c-24-4-26-22-22-28 10 2 14 6 14 6 0-10 8-16 8-16s8 6 8 16c0 0 4-4 14-6 4 6 2 24-22 28z" fill="#ff9acb"/>`;
const cerisier = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M-9 0Q-4-44-2-84M-4-40Q-26-52-38-78M-3-48Q20-60 34-86" stroke-width="19" fill="none"/><path d="M-9 0Q-4-44-2-84M-4-40Q-26-52-38-78M-3-48Q20-60 34-86" stroke="#8a4f2b" stroke-width="8" fill="none"/><path d="M-26-68c-26 10-54-8-46-34-14-24 12-46 32-36 8-26 50-28 60-4 26-12 52 10 42 34 18 22-6 48-32 38-14 14-44 14-56 2z" fill="#ff8fc8"/><path d="M-52-104q2-18 20-18M-10-136q12-8 24 2M30-104q14-10 24 2M-20-88q12 10 26 0" stroke="#ffd0ea" stroke-width="7" fill="none"/><path d="M-78-30q8-8 12 2-8 8-12-2zM58-22q8-8 12 2-8 8-12-2z" fill="#ffc4e4" stroke-width="3"/></g>`;
const colline = (y, h, c) => `<path d="M-900 ${y + 400}V${y}Q-700 ${y - h} -500 ${y}T-100 ${y}T300 ${y}T700 ${y}T1100 ${y}T1500 ${y}V${y + 400}z" fill="${c}" stroke="none"/>`;

const cotes = (dessin) => [-560, -330, 640, 870].map((x, i) => dessin(x, 330 + (i % 2) * 260) + dessin(x + 90, 700)).join("");
export const MONDES = [
  { nom: "village", ciel: ["#ff5b7f", "#ffa04a"], nuage: "#ffd6a0", sol: "#e0457a", ami: "paraplou",
    decor: `<circle cx="318" cy="128" r="46" fill="#fff0a0" stroke="none"/>` + maison(330, 330, 0.72, "#fff1d6", "#5b3bb5") + maison(56, 470, 0.68, "#ffd9e6", "#2f8fd0") + maison(344, 800, 0.76, "#d9f1ff", "#e0453d") + maison(40, 250, 0.55, "#fff1d6", "#e0453d") + cotes((x, y) => maison(x, y, 0.9, "#fff1d6", "#5b3bb5")) },
  { nom: "bambous", ciel: ["#0d8f83", "#54cf7c"], nuage: "#c9f7c0", sol: "#0b7a66", ami: "moki",
    decor: bambou(24, 900, 420, "#a4e84c") + bambou(382, 900, 330, "#7ed957") + bambou(362, 420, 300, "#a4e84c") + bambou(16, 380, 260, "#7ed957") + cotes((x, y) => bambou(x, y + 160, 420, "#7ed957")) },
  { nom: "riviere", ciel: ["#1c2f9c", "#1590d8"], nuage: "#a5dcff", sol: "#16409a", ami: "tanou",
    decor: `<circle cx="70" cy="150" r="42" fill="#fff6c0" stroke="none"/><path d="M-900 420h2600M-900 620h2600M-900 800h2600" stroke="#6cc8ff" stroke-width="5" stroke-dasharray="70 60" opacity=".5"/>` + nenuphar(340, 470) + nenuphar(52, 640) + nenuphar(346, 790) + nenuphar(60, 380) + cotes(nenuphar) },
  { nom: "fete", ciel: ["#1d0f58", "#7a2bc4"], nuage: "#e2b4ff", sol: "#3d1a86", ami: "rio",
    decor: `<g fill="#fff6c0" stroke="none">${[[40, 60], [350, 50], [100, 150], [320, 180], [30, 300], [370, 380]].map(([x, y]) => `<circle class="astre" cx="${x}" cy="${y}" r="4"/>`).join("")}</g>` + cerisier(344, 350, 0.8) + cerisier(48, 500, 0.8) + cerisier(352, 820, 0.85) + cotes((x, y) => cerisier(x, y, 1.1)) },
];
export const horizon = (monde) => `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g ${TRAIT}>${colline(170, 70, monde.nuage + "88")}${[
  maison(60, 225, 0.8, "#fff1d6", "#5b3bb5") + maison(340, 225, 0.8, "#ffd9e6", "#2f8fd0") + [-420, -200, 580, 800].map((x) => maison(x, 225, 0.9, "#fff1d6", "#5b3bb5")).join(""),
  [20, 70, 340, 388, -300, -160, -80, 480, 590, 720].map((x, i) => bambou(x, 260, 190 + (i % 3) * 40, "#7ed957")).join(""),
  [40, 350, -260, -90, 520, 690].map((x) => nenuphar(x, 205)).join(""),
  [40, 360, -280, -110, 520, 700].map((x) => cerisier(x, 225, 0.85)).join(""),
][MONDES.indexOf(monde)]}${colline(230, 34, monde.sol)}</g></svg>`;
