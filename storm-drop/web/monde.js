// Le monde en 3D : le salon, l'île et la montée au-dessus de la tempête.
import * as THREE from "./vendor/three.module.min.js";
import { creerHeros, lueur, matiere, piece } from "./heros.js";

const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
let rendu, scene, camera, soleil, ciel, heros, temps = 0, mode = "", secousse = 0, eclat = 0;
let cadre = { x: 0, y: 0, l: 1, h: 1 }; // part de l'écran laissée libre par l'interface
const groupes = {};
const vise = { pos: new THREE.Vector3(0, 3, 9), but: new THREE.Vector3(0, 1.5, 0), vite: 2.5 };
const regard = new THREE.Vector3(0, 1.5, 0);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const alea = (graine) => () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
const petit = Math.min(screen.width, screen.height) < 600;

export function demarrer(toile) {
  try {
    rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: !petit || devicePixelRatio < 2, powerPreference: "high-performance" });
  } catch { return false; }
  rendu.shadowMap.enabled = true;
  rendu.shadowMap.type = THREE.PCFSoftShadowMap;
  rendu.toneMapping = THREE.NeutralToneMapping;
  rendu.toneMappingExposure = 1.0;
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog("#7fc4ff", 60, 190);
  camera = new THREE.PerspectiveCamera(42, 1, 0.1, 500);
  scene.add(new THREE.HemisphereLight("#d6ecff", "#7d5bd0", 1.55));
  soleil = new THREE.DirectionalLight("#ffe9bd", 2.5);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(petit ? 1024 : 2048, petit ? 1024 : 2048);
  soleil.shadow.normalBias = 0.05;
  scene.add(soleil, soleil.target);
  const contre = new THREE.DirectionalLight("#b46bff", 1.2); contre.position.set(-8, 5, -10); scene.add(contre);
  creerCiel(); creerNuages(); creerIle(); creerSalon(); creerMontee(); creerEclats();
  addEventListener("resize", taille);
  taille();
  let avant = performance.now();
  rendu.setAnimationLoop((n) => { const d = Math.min(0.05, (n - avant) / 1000); avant = n; if (!document.hidden) image(d); });
  return true;
}
function taille() {
  rendu.setPixelRatio(Math.min(devicePixelRatio, petit ? 1.75 : 2));
  rendu.setSize(innerWidth, innerHeight, false);
  cadrer(cadre);
}
/** Recentre l'image dans la zone que l'interface ne couvre pas. */
export function cadrer(c) {
  cadre = c;
  if (!camera) return;
  const l = innerWidth; const h = innerHeight;
  camera.aspect = l / h;
  camera.setViewOffset(l, h, -(c.x + c.l / 2 - 0.5) * l, -(c.y + c.h / 2 - 0.5) * h, l, h);
  const libre = (c.l * l) / (c.h * h);
  camera.fov = THREE.MathUtils.clamp(2 * Math.atan(Math.tan(0.34) / Math.min(1, libre * 1.05) / c.h) * 57.3, 30, 82);
  camera.updateProjectionMatrix();
}

/* ---------- Ciel et nuages ---------- */
function creerCiel() {
  ciel = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { t: { value: 0 }, orage: { value: 0 }, eclat: { value: 0 } },
    vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 p; uniform float t, orage, eclat;
      float h(vec2 v){ return fract(sin(dot(v, vec2(12.98, 78.23))) * 43758.5); }
      float n(vec2 v){ vec2 i = floor(v), f = fract(v); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){
        float y = p.y;
        vec3 c = mix(vec3(.36,.8,1.), vec3(.03,.27,.95), smoothstep(-.05,.55,y));
        c = mix(c, vec3(.05,.13,.55), smoothstep(.5,1.,y));
        float mur = smoothstep(.55,.0,abs(y+.06) + n(p.xz*3.2+vec2(t*.05, y*6.-t*.08))*.35);
        float cote = mix(smoothstep(.1,-.9,p.z), 1., orage);
        vec3 v = mix(vec3(.36,.08,.72), vec3(.95,.36,.95), n(p.xz*6.+vec2(-t*.12, y*12.+t*.1)));
        c = mix(c, v, mur*cote*.88);
        c = mix(c, mix(vec3(.42,.12,.8), vec3(.05,.06,.34), smoothstep(-.1,.6,y)), orage*.85);
        gl_FragColor = vec4(c + eclat*vec3(.7,.6,1.), 1.);

#include <colorspace_fragment>
      }`,
  }));
  ciel.renderOrder = -1;
  scene.add(ciel);
}
let nuages;
function creerNuages() {
  const r = alea(7); const n = 90;
  nuages = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, flatShading: true, emissive: "#8fb6ff", emissiveIntensity: 0.28 }), n);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const g = Math.floor(i / 5); const a = g * 2.4; const d = 34 + (g % 6) * 11;
    o.position.set(Math.cos(a) * d + (r() - 0.5) * 9, -9 + (g % 4) * 7 + r() * 2, Math.sin(a) * d + (r() - 0.5) * 6);
    o.scale.set(2.2 + r() * 3, 1.1 + r() * 1.4, 2 + r() * 2); o.updateMatrix(); nuages.setMatrixAt(i, o.matrix);
  }
  scene.add(nuages);
}

/* ---------- Matières dessinées ---------- */
function texture(dessin) {
  const t = document.createElement("canvas"); t.width = t.height = 256; const c = t.getContext("2d"); dessin(c);
  const x = new THREE.CanvasTexture(t); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x;
}
const planches = texture((c) => { for (let i = 0; i < 5; i++) { c.fillStyle = ["#d99a55", "#c98644", "#e0a561", "#cf8f4c", "#d49450"][i]; c.fillRect(0, i * 51.2, 256, 52); c.fillStyle = "#7d4a20"; c.fillRect(0, i * 51.2, 256, 5); c.fillStyle = "#5b3516"; for (const x of [18, 238]) c.fillRect(x - 4, i * 51.2 + 24, 8, 8); } c.strokeStyle = "#a9692f"; c.lineWidth = 16; c.strokeRect(8, 8, 240, 240); });
const briques = texture((c) => { c.fillStyle = "#e6d3c3"; c.fillRect(0, 0, 256, 256); for (let j = 0; j < 6; j++) for (let i = -1; i < 4; i++) { c.fillStyle = ["#c9583f", "#b74a35", "#d4674c"][(i * 7 + j * 3 + 9) % 3]; c.fillRect(i * 72 + (j % 2) * 36 + 4, j * 43 + 4, 64, 35); } });
const plaques = texture((c) => { const g = c.createLinearGradient(0, 0, 256, 256); g.addColorStop(0, "#dff0ff"); g.addColorStop(0.5, "#8fb2d6"); g.addColorStop(1, "#c4ddf5"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); c.strokeStyle = "#48688c"; c.lineWidth = 9; c.strokeRect(5, 5, 246, 246); c.beginPath(); c.moveTo(0, 128); c.lineTo(256, 128); c.moveTo(128, 0); c.lineTo(128, 256); c.stroke(); c.fillStyle = "#35506f"; for (const x of [24, 104, 152, 232]) for (const y of [24, 104, 152, 232]) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); } });
const STRUCTURES = [
  new THREE.MeshStandardMaterial({ map: planches, roughness: 0.8 }), new THREE.MeshStandardMaterial({ map: briques, roughness: 0.85 }),
  new THREE.MeshStandardMaterial({ map: plaques, roughness: 0.3, metalness: 0.45 }),
];

/* ---------- Petits décors ---------- */
const B = (l, h, p) => new THREE.BoxGeometry(l, h, p);
const Cy = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const Co = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n);
const plat = (c) => matiere(c, { flatShading: true, roughness: 0.85 });
function arbre(x, y, z, e = 1, type = 0) {
  const g = new THREE.Group(); g.add(piece(Cy(0.12, 0.18, 0.9, 6), plat("#8a5530"), 0, 0.45));
  if (type) g.add(piece(new THREE.IcosahedronGeometry(0.75, 0), plat("#6ed13f"), 0, 1.35), piece(new THREE.IcosahedronGeometry(0.5, 0), plat("#95e552"), 0.4, 1.7, 0.1));
  else [[0.85, 1, 1.05], [0.66, 0.9, 1.6], [0.45, 0.8, 2.1]].forEach(([r, h, py], i) => g.add(piece(Co(r, h), plat(["#1f9a4c", "#29b257", "#3fcb66"][i]), 0, py)));
  g.position.set(x, y, z); g.scale.setScalar(e); return g;
}
function maison(x, z, e, mur, toit) {
  const g = new THREE.Group(); const t = piece(Co(1.2, 0.8, 4), plat(toit), 0, 1.5); t.rotation.y = 0.785;
  g.add(piece(B(1.5, 1.1, 1.4), plat(mur), 0, 0.55), t, piece(B(0.35, 0.65, 0.06), plat("#6b3f22"), 0, 0.33, 0.71), piece(B(0.3, 0.3, 0.06), lueur("#ffe27a", 0.8), 0.45, 0.62, 0.71), piece(B(0.3, 0.3, 0.06), lueur("#ffe27a", 0.8), -0.45, 0.62, 0.71));
  g.position.set(x, 0, z); g.scale.setScalar(e); return g;
}
function coffre() {
  const g = new THREE.Group(); const or = matiere("#ffc928", { metalness: 0.6, roughness: 0.25 }); const bleu = matiere("#2f6bff", { metalness: 0.2, roughness: 0.4 });
  g.add(piece(B(1.5, 0.7, 0.95), bleu, 0, 0.35), piece(B(1.56, 0.12, 1), or, 0, 0.68), piece(B(1.56, 0.12, 1), or, 0, 0.07));
  const c = new THREE.Group(); c.position.set(0, 0.74, -0.47);
  const d = piece(Cy(0.48, 0.48, 1.5, 14).rotateZ(1.571), bleu, 0, 0, 0.47); d.scale.y = 0.8; c.add(d);
  for (const s of [-0.6, 0, 0.6]) { const p = piece(Cy(0.5, 0.5, 0.13, 14).rotateZ(1.571), or, s, 0, 0.47); p.scale.y = 0.82; c.add(p); }
  c.add(piece(B(0.3, 0.32, 0.1), or, 0, -0.05, 0.97)); g.add(c);
  const l = piece(B(1.2, 0.1, 0.7), lueur("#fff0a0", 3), 0, 0.68); g.add(l);
  g.userData = { couvercle: c }; return g;
}

/* ---------- L'île ---------- */
export const LIEUX = [[-9, 11], [2, 13.5], [12.5, 8.5], [14, -2.5], [2.5, 3], [-12.5, 0.5], [-7, -9.5], [5.5, -11]];
const hauteurs = [0.9, 0.9, 1, 1.1, 1.5, 1.2, 1.6, 4.6];
const bruit2 = (x, z) => Math.sin(x * 0.55 + 1.3) * Math.cos(z * 0.47) * 0.6 + Math.sin(x * 1.25 + z * 0.9) * 0.3 + Math.cos(z * 1.7 - x * 0.6) * 0.18;
function altitude(x, z) {
  const d = Math.hypot(x * 0.95, z) + bruit2(x * 0.5, z * 0.5) * 2.4;
  let y = THREE.MathUtils.smoothstep(21 - d, 0, 5) * 1.6 - 0.7 + Math.max(0, bruit2(x, z)) * 0.9 * THREE.MathUtils.smoothstep(18 - d, 0, 4);
  const pic = Math.hypot(x - 8.5, z + 13.5); y += Math.max(0, 1 - pic / 6.5) ** 1.4 * 9.5;
  LIEUX.forEach(([lx, lz], i) => { const k = THREE.MathUtils.smoothstep(4.3 - Math.hypot(x - lx, z - lz), 0, 2); y = y * (1 - k) + hauteurs[i] * k; });
  return y;
}
const domes = [];
function creerIle() {
  const g = (groupes.ile = new THREE.Group());
  const sol = new THREE.PlaneGeometry(60, 60, 84, 84).rotateX(-Math.PI / 2); const p = sol.attributes.position; const couleurs = [];
  const teinte = new THREE.Color(); const r = alea(11);
  for (let i = 0; i < p.count; i++) p.setY(i, altitude(p.getX(i), p.getZ(i)));
  const facettes = sol.toNonIndexed(); const q = facettes.attributes.position;
  for (let i = 0; i < q.count; i += 3) {
    const y = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3; const x = q.getX(i); const z = q.getZ(i);
    const neige = x > 0 && z < -6; const l = LIEUX.map(([a, b]) => Math.hypot(x - a, z - b)); const proche = l.indexOf(Math.min(...l));
    let c = y < 0.28 ? "#ffe39a" : y > 6.5 ? "#ffffff" : y > 3 && neige ? "#8d84a8" : ["#7bdc4a", "#a4d84b", "#6fd45a", "#e9c25a", "#3fae57", "#8fe04f", "#7fa0b8", "#b9b2cf"][proche];
    if (l[proche] < 2.6 && y > 0.3 && [1, 2, 6].includes(proche)) c = ["", "#b9a58c", "#d3c8b4", "", "", "", "#4a5570"][proche];
    teinte.set(c).multiplyScalar(0.93 + r() * 0.14);
    for (let k = 0; k < 3; k++) couleurs.push(teinte.r, teinte.g, teinte.b);
  }
  facettes.setAttribute("color", new THREE.Float32BufferAttribute(couleurs, 3)); facettes.computeVertexNormals();
  const terre = new THREE.Mesh(facettes, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 })); terre.receiveShadow = terre.castShadow = true; g.add(terre);
  const mer = new THREE.Mesh(new THREE.CircleGeometry(150, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#1290e6", roughness: 0.18, metalness: 0.1 })); mer.position.y = -0.05; mer.receiveShadow = true;
  const ecume = new THREE.Mesh(new THREE.RingGeometry(20.5, 23.5, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#b8f3ff", transparent: true, opacity: 0.35 })); ecume.position.y = 0.0;
  g.add(mer, ecume); g.userData.ecume = ecume;
  for (let i = 0, n = 0; i < 900 && n < 105; i++) {
    const x = (r() - 0.5) * 40; const z = (r() - 0.5) * 40; const y = altitude(x, z);
    const pres = Math.min(...LIEUX.map(([a, b], k) => Math.hypot(x - a, z - b) - (k === 4 ? -9 : 0)));
    if (y > 0.45 && y < 4.4 && pres > 3.1) { g.add(arbre(x, y - 0.05, z, 0.5 + r() * 0.35, r() > 0.62 ? 1 : 0)); n++; }
  }
  const lieu = LIEUX.map(([x, z], i) => { const l = new THREE.Group(); l.position.set(x, hauteurs[i], z); l.scale.setScalar(0.95); g.add(l); return l; });
  lieu[0].add(maison(-1.3, -0.5, 1, "#ffe9cf", "#e84a3c"), maison(0.9, 0.7, 0.85, "#cfeaff", "#2f6bff"), maison(0.9, -1.4, 0.9, "#ffd7e6", "#ff9d2e"));
  lieu[1].add(piece(B(2.9, 1.3, 1.8), plat("#c65b3c"), 0, 0.65), piece(B(3, 0.16, 1.9), plat("#5a3a4a"), 0, 1.36), piece(Cy(0.22, 0.28, 2.4), plat("#e8e0d8"), -0.8, 1.9, -0.4), piece(Cy(0.22, 0.28, 2), plat("#e8e0d8"), 0, 1.7, -0.4), piece(B(0.8, 0.9, 0.1), plat("#ffc928"), 0.6, 0.45, 0.92)); [[2, 0.9], [2.1, -0.3], [-2, 1]].forEach(([x, z]) => { const c = coffre(); c.scale.setScalar(0.45); c.position.set(x, 0, z); lieu[1].add(c); });
  lieu[2].add(piece(B(3.2, 1.2, 1.3), plat("#fff1d8"), 0, 0.6), piece(B(1, 2, 1.4), plat("#ffd23f"), 0, 1), piece(Co(0.95, 0.8, 4).rotateY(0.785), plat("#2f6bff"), 0, 2.4), piece(Cy(0.3, 0.3, 0.06, 18).rotateX(1.571), plat("#ffffff"), 0, 1.55, 0.72), piece(B(0.05, 0.22, 0.04), plat("#231a2b"), 0, 1.62, 0.76)); [-1.1, 1.1].forEach((x) => lieu[2].add(piece(B(0.6, 0.45, 0.06), lueur("#8fe3ff", 0.5), x, 0.7, 0.66)));
  lieu[3].add(piece(B(2.2, 1, 1.4), plat("#ff4b3e"), 0, 0.5), piece(B(2.4, 0.18, 1.9), plat("#ffffff"), 0, 1.08, 0.15), piece(Cy(0.75, 0.6, 0.3, 14), plat("#d98a3a"), 0, 1.42), piece(Cy(0.82, 0.82, 0.12, 14), plat("#5bc236"), 0, 1.62), piece(Cy(0.8, 0.8, 0.16, 14), plat("#7a3a1e"), 0, 1.75), piece(new THREE.SphereGeometry(0.8, 14, 8, 0, 6.3, 0, 1.571), plat("#eca04c"), 0, 1.83)); [[-1.9, 1], [1.9, 0.8]].forEach(([x, z]) => lieu[3].add(piece(Cy(0.05, 0.05, 1), plat("#ffffff"), x, 0.5, z), piece(Co(0.6, 0.35, 8), plat("#ffc928"), x, 1.1, z)));
  [[-1, 0.5, 1.3], [0.9, 0.9, 1.1], [1.2, -1, 1.5], [-0.6, -1.3, 1.6], [0.1, -0.2, 1.8]].forEach(([x, z, e]) => lieu[4].add(arbre(x, 0, z, e, 0))); lieu[4].add(piece(Cy(0.9, 1, 0.12), plat("#c98644"), 1.9, 1.1, 0.8));
  const piste = piece(new THREE.TorusGeometry(1.55, 0.42, 6, 28).rotateX(1.571), plat("#ff6a3c"), 0, 0.02); piste.scale.set(1.25, 0.3, 0.9); lieu[5].add(piste, piece(Cy(1.4, 1.4, 0.1, 24), plat("#39c75a"), 0, 0.06)); [-2.4, 2.4].forEach((x) => lieu[5].add(piece(B(0.7, 0.9, 2.4), plat("#2f6bff"), x, 0.45), piece(Cy(0.06, 0.06, 2.6), plat("#dfe6f5"), x, 1.3, -1.6), piece(B(0.8, 0.45, 0.12), lueur("#ffffff", 1.6), x, 2.6, -1.6)));
  [[-1.2, 0.3, 3], [0, -0.9, 4.2], [1.2, 0.2, 2.5], [0.1, 0.9, 1.7], [-1.4, -1.3, 2.2]].forEach(([x, z, h], i) => { lieu[6].add(piece(B(0.95, h, 0.95), plat(["#29355c", "#39246b", "#1f4a6b", "#4b2a72", "#23305a"][i]), x, h / 2, z)); for (let k = 0.5; k < h; k += 0.55) lieu[6].add(piece(B(0.99, 0.1, 0.99), lueur(["#19e3ff", "#ff4bd8", "#ffe11c", "#6bff8f", "#ff8a1f"][i], 1.8), x, k, z)); });
  lieu[7].add(piece(Cy(0.1, 0.35, 3.4, 4), plat("#dfe6f5"), 0, 1.7), piece(new THREE.OctahedronGeometry(0.55), lueur("#d06bff", 2), 0, 3.8), maison(-1.4, 0.8, 0.8, "#8a5a34", "#ffffff"), maison(1.4, 0.7, 0.7, "#8a5a34", "#ffffff"));
  const voile = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, eclat: { value: 0 } }, vertexShader: VS, fragmentShader: FS_DOME });
  LIEUX.forEach(([x, z], i) => { const d = new THREE.Mesh(new THREE.SphereGeometry(i === 7 ? 4.6 : 3.4, 28, 18), voile); d.position.set(x, hauteurs[i], z); d.scale.y = 1.05; domes.push(d); g.add(d); });
  g.userData.voile = voile;
  scene.add(g);
}
const VS = "varying vec3 p, n, v; varying vec2 u; void main(){ p = position; u = uv; vec4 m = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = -normalize(m.xyz); gl_Position = projectionMatrix * m; }";
const BRUIT = "float h(vec2 v){ return fract(sin(dot(v, vec2(12.98, 78.23))) * 43758.5); } float n2(vec2 v){ vec2 i = floor(v), f = fract(v); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); } float fbm(vec2 v){ return n2(v)*.55 + n2(v*2.1+7.)*.3 + n2(v*4.3+3.)*.15; }";
const FS_DOME = `varying vec3 p, n, v; varying vec2 u; uniform float t, eclat; ${BRUIT}
  void main(){ float f = pow(1. - abs(dot(n, v)), 1.4); float b = fbm(p.xz * .7 + vec2(t*.25, p.y*.5 - t*.35)); vec3 c = mix(vec3(.17,.02,.55), vec3(.7,.2,1.), smoothstep(.25,.75,b)); gl_FragColor = vec4(c, clamp(.55 + f*.4 + b*.25, 0., .95));
#include <colorspace_fragment>
  }`;

/* ---------- Le salon ---------- */
function creerSalon() {
  const g = (groupes.salon = new THREE.Group());
  g.add(piece(Cy(2.5, 2.7, 0.3, 6), matiere("#28345f", { metalness: 0.5, roughness: 0.35 }), 0, -0.16), piece(new THREE.TorusGeometry(2.45, 0.05, 8, 6).rotateX(1.571).rotateY(0.524), lueur("#19e3ff", 2.4), 0, 0.01), piece(Cy(1.8, 1.8, 0.05, 6), matiere("#ffd21f", { roughness: 0.5 }), 0, 0.01), piece(Cy(1.68, 1.68, 0.06, 6), matiere("#1d2a56", { metalness: 0.4, roughness: 0.4 }), 0, 0.02));
  const roc = new THREE.Mesh(new THREE.ConeGeometry(9.5, 11, 11, 4), plat("#7b5a86")); roc.rotation.x = Math.PI; roc.position.set(0, -5.95, -2.6); g.add(roc);
  const herbe = piece(Cy(9.6, 9.4, 0.5, 11), plat("#74d64a"), 0, -0.52, -2.6); g.add(herbe);
  const r = alea(5);
  [[-4.6, -4.5, 1.5, 0], [-6.4, -2.2, 1.2, 1], [4.9, -5.2, 1.7, 0], [6.6, -2.8, 1.3, 1], [-2.6, -7.6, 1.6, 0], [2.4, -8, 1.4, 1], [-7.4, -5, 1.4, 0], [7.4, -6, 1.5, 0]].forEach(([x, z, e, t]) => g.add(arbre(x, -0.3, z, e, t)));
  const c = coffre(); c.position.set(3.7, -0.27, -1.7); c.rotation.y = -0.6; c.userData.couvercle.rotation.x = -1; g.add(c);
  const rampe = piece(B(2.6, 0.16, 3), STRUCTURES[0], -4.1, 0.65, -2.2); rampe.rotation.set(-0.6, 0.7, 0, "YXZ"); g.add(rampe);
  const mur = piece(B(2.8, 2.6, 0.16), STRUCTURES[1], 5, 1, -3.8); mur.rotation.y = -0.45; g.add(mur);
  for (let i = 0; i < 16; i++) g.add(piece(new THREE.IcosahedronGeometry(0.12 + r() * 0.2, 0), plat("#b9b2cf"), (r() - 0.5) * 14, -0.2, -r() * 7));
  scene.add(g);
}

/* ---------- La montée ---------- */
const montee = { marches: [], rampes: [], n: 0, place: 0, tempeteY: -3, tempeteBut: -3 };
const PAS = 0.72; const RAYON = 6.4; const MONTE = 2.1;
const marche = (i) => V(Math.sin(i * PAS) * RAYON, i * MONTE, Math.cos(i * PAS) * RAYON);
function creerMontee() {
  const g = (groupes.montee = new THREE.Group());
  const tour = new THREE.Group(); g.add(tour); montee.tour = tour;
  const t = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, eclat: { value: 0 } }, vertexShader: VS,
    fragmentShader: `varying vec3 p, n, v; varying vec2 u; uniform float t, eclat; ${BRUIT}
      void main(){ float d = length(p.xz); float a = atan(p.x, p.z); float b = fbm(p.xz*.16 + vec2(t*.12, -t*.09)); float g = t*.12 - d*.045; vec2 r = mat2(cos(g), -sin(g), sin(g), cos(g)) * p.xz; float w = fbm(r*.2 + 9.);
        vec3 c = mix(vec3(.09,.01,.34), vec3(.66,.12,.98), smoothstep(.3,.78,w)); c = mix(c, vec3(1.,.8,1.), smoothstep(.62,.95,b*w*2.1)*.7); c += eclat*vec3(.6,.6,1.);
        gl_FragColor = vec4(c, .93*smoothstep(85.,40.,d));
#include <colorspace_fragment>
      }` });
  const nappe = new THREE.PlaneGeometry(170, 170, 60, 60).rotateX(-Math.PI / 2);
  montee.tempete = new THREE.Mesh(nappe, t); montee.tempete.userData.base = nappe.attributes.position.array.slice(); g.add(montee.tempete);
  const bouffees = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: "#8a3df0", emissive: "#6a1fd0", emissiveIntensity: 0.6, flatShading: true, transparent: true, opacity: 0.9 }), 46); montee.bouffees = bouffees; g.add(bouffees);
  const foudre = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: "#f3dcff", side: THREE.DoubleSide, transparent: true, opacity: 0 })); montee.foudre = foudre; g.add(foudre);
  montee.coffre = coffre(); montee.coffre.scale.setScalar(0.8); g.add(montee.coffre);
  montee.faisceau = new THREE.Mesh(Cy(0.9, 0.9, 60, 20), new THREE.MeshBasicMaterial({ color: "#ffe27a", transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })); g.add(montee.faisceau);
  scene.add(g); g.visible = false;
}
function eclairs() {
  const pts = []; const a = Math.random() * 6.3; let x = Math.cos(a) * 26; let z = Math.sin(a) * 26; let y = montee.tempeteY + 26;
  while (y > montee.tempeteY) { const nx = x + (Math.random() - 0.5) * 4; const nz = z + (Math.random() - 0.5) * 4; const ny = y - 2.4; pts.push(x - 0.16, y, z, x + 0.16, y, z, nx, ny, nz, x + 0.16, y, z, nx + 0.3, ny, nz, nx, ny, nz); x = nx; y = ny; z = nz; }
  montee.foudre.geometry.dispose(); montee.foudre.geometry = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); montee.foudre.material.opacity = 1; eclat = 1;
}
function dalle(i, m) { const p = marche(i); const d = piece(B(3, 0.22, 3), m, p.x, p.y - 0.11, p.z); d.rotation.y = i * PAS; return d; }
function pont(i, m) { const a = marche(i); const b = marche(i + 1); const dir = b.clone().sub(a); const plat2 = Math.hypot(dir.x, dir.z); const g = new THREE.Group(); const r = piece(B(2.1, 0.2, dir.length() - 1.7), m); g.add(r); g.position.copy(a).add(b).multiplyScalar(0.5).add(V(0, -0.1, 0)); g.rotation.set(-Math.atan2(dir.y, plat2), Math.atan2(dir.x, dir.z), 0, "YXZ"); return g; }

/* ---------- Éclats (particules) ---------- */
let eclats; const grains = [];
function creerEclats() {
  eclats = new THREE.InstancedMesh(B(0.2, 0.2, 0.05), new THREE.MeshBasicMaterial(), 260); eclats.frustumCulled = false; eclats.count = 0; scene.add(eclats);
}
function jaillir(p, n, couleurs, force = 5) {
  if (calme) return;
  for (let i = 0; i < n && grains.length < 260; i++) grains.push({ p: p.clone(), v: V((Math.random() - 0.5) * force, Math.random() * force, (Math.random() - 0.5) * force), r: V(Math.random() * 6, Math.random() * 6, 0), vie: 1, e: 0.5 + Math.random(), c: new THREE.Color(couleurs[i % couleurs.length]) });
}

/* ---------- Commandes ---------- */
const tweens = new Set();
function glisse(duree, f, courbe = (k) => k) { return new Promise((fin) => tweens.add({ t: 0, duree: calme ? 0.01 : duree, f: (k) => f(courbe(k)), fin })); }
const rebond = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
const doux = (k) => k * k * (3 - 2 * k);
let jeton = 0;

export function habiller(tenue, sac) {
  if (!rendu) return;
  const avant = heros; heros = creerHeros(tenue, sac);
  if (avant) { heros.position.copy(avant.position); heros.rotation.copy(avant.rotation); scene.remove(avant); }
  scene.add(heros);
  if (mode === "salon") jaillir(V(0, 1.4, 0), 24, ["#19e3ff", "#ffe11c", "#ffffff"], 4);
}
function passer(m) {
  mode = m; jeton++; tweens.clear();
  groupes.salon.visible = m === "salon"; groupes.montee.visible = m === "montee"; groupes.ile.visible = m !== "salon"; heros.visible = m !== "carte";
  groupes.ile.position.y = m === "montee" ? -17 : 0; groupes.ile.scale.setScalar(1);
  heros.userData.planeur.visible = false; ciel.material.uniforms.orage.value = m === "montee" ? 0.55 : 0;
  scene.fog.near = m === "carte" ? 90 : 45; scene.fog.far = m === "carte" ? 230 : 150; scene.fog.color.set(m === "montee" ? "#5a2fc0" : "#8fd0ff");
  const o = m === "carte" ? 30 : m === "montee" ? 13 : 8; Object.assign(soleil.shadow.camera, { left: -o, right: o, top: o, bottom: -o, near: 1, far: 120 }); soleil.shadow.camera.updateProjectionMatrix();
}
const centrer = (p) => { soleil.target.position.copy(p); soleil.position.copy(p).add(V(18, 34, 20)); };
const placer = () => { camera.position.copy(vise.pos); regard.copy(vise.but); };

export function salon(danse) {
  if (!rendu) return; passer("salon"); heros.position.set(0, 0.05, 0); heros.rotation.set(0, 0.18, 0); heros.userData.pose(danse ?? "attente", temps);
  vise.pos.set(0, 2.5, 7.8); vise.but.set(0, 1.55, 0); vise.vite = 2.2; centrer(V(0, 0, 0)); camera.position.set(2.5, 3.6, 11); regard.copy(vise.but);
}
export const danser = (d) => { if (rendu && mode === "salon") heros.userData.pose(d, temps); };
export const tourner = (dx) => { if (rendu && mode === "salon") heros.rotation.y += dx * 0.012; };

let choisie = null;
export function carte(ouvertes, z = null) {
  if (!rendu) return; const deja = mode === "carte"; if (!deja) passer("carte");
  domes.forEach((d, i) => (d.visible = !ouvertes[i])); viser(z); centrer(V(0, 0, 0)); if (!deja) { placer(); camera.position.y += 14; }
}
const portraitCarte = () => innerWidth < innerHeight;
export function viser(z) {
  choisie = z; if (!rendu) return; vise.vite = 2.6;
  if (z === null) { vise.but.set(0, 0, -0.5); vise.pos.set(0, 40, portraitCarte() ? 24 : 32); } else { const [x, y] = LIEUX[z]; vise.but.set(x, hauteurs[z] + 0.8, y); vise.pos.set(x - 2, hauteurs[z] + 10, y + 13); }
}
const proj = new THREE.Vector3();
export function positions() {
  if (!rendu || mode !== "carte") return null;
  return LIEUX.map(([x, z], i) => { proj.set(x, hauteurs[i] + (i === 7 ? 5 : i === 6 ? 4.6 : 3.4), z).project(camera); return [(proj.x * 0.5 + 0.5) * innerWidth, (-proj.y * 0.5 + 0.5) * innerHeight]; });
}

/** Prépare la montée de n étages, et fait atterrir le héros en planeur. */
export async function atterrir(n) {
  if (!rendu) return; passer("montee"); const j = jeton;
  Object.assign(montee, { n, place: 0, tempeteY: -6, tempeteBut: -3.2 }); montee.tour.clear();
  montee.tour.add(dalle(0, STRUCTURES[2]));
  const haut = marche(n); montee.coffre.position.copy(haut).add(V(0, 0.1, 0)); montee.coffre.rotation.y = n * PAS; montee.coffre.userData.couvercle.rotation.x = 0; montee.faisceau.position.copy(haut).add(V(0, 30, 0));
  const socle = dalle(n, STRUCTURES[2]); montee.tour.add(socle);
  heros.userData.pose("vol", temps); heros.userData.planeur.visible = true; heros.rotation.set(0, Math.PI, 0); suivre(0); vise.vite = 3;
  const but = marche(0); const depart = but.clone().add(V(-7, 17, 9)); heros.position.copy(depart); camera.position.copy(depart).add(V(0, 4, 11)); regard.copy(depart); centrer(but);
  await glisse(1.9, (k) => { heros.position.lerpVectors(depart, but, k); heros.position.y += Math.sin(k * Math.PI) * 1.2; heros.rotation.y = Math.PI + (1 - k) * 0.9; }, (k) => 1 - (1 - k) ** 1.7);
  if (j !== jeton) return;
  heros.userData.planeur.visible = false; heros.userData.pose("attente", temps); heros.rotation.y = 0.35; secousse = 0.35; jaillir(but, 18, ["#ffffff", "#c9d6ff"], 4);
}
function suivre(i) {
  const a = i * PAS; const p = marche(i);
  vise.but.copy(p).add(V(0, 1.7, 0)); vise.pos.set(Math.sin(a + 0.38) * (RAYON + 8.8), p.y + 3.3, Math.cos(a + 0.38) * (RAYON + 8.8));
}
/** Bonne réponse : une rampe se construit, et le héros la monte. `qualite` : 0 bois, 1 brique, 2 métal. */
export async function monter(qualite) {
  if (!rendu) return; const j = jeton; const i = montee.place++; const m = STRUCTURES[qualite]; const { pose } = heros.userData;
  const r = pont(i, m); montee.tour.add(r); const a = marche(i); const b = marche(i + 1); const cap = Math.atan2(b.x - a.x, b.z - a.z);
  heros.rotation.y = cap; pose("batir", temps); jaillir(a.clone().lerp(b, 0.5), 14, [["#e0a561", "#8a5530"], ["#d4674c", "#e6d3c3"], ["#dff0ff", "#19e3ff"]][qualite], 4);
  const angle = r.rotation.x; await glisse(0.32, (k) => { r.scale.set(k, k, k); r.rotation.x = angle + (1 - k) * 0.9; }, rebond);
  if (j !== jeton) return;
  if (i + 1 < montee.n) { const d = dalle(i + 1, m); montee.tour.add(d); glisse(0.35, (k) => d.scale.setScalar(k), rebond); }
  suivre(i + 1); montee.tempeteBut = Math.max(montee.tempeteBut, marche(i + 1).y - 5.2 - 1); pose("course", temps);
  await glisse(0.75, (k) => { heros.position.lerpVectors(a, b, k); centrer(heros.position); });
  if (j !== jeton) return; pose("attente", temps); heros.rotation.y = (i + 1) * PAS + 0.35;
}
/** Erreur : la tempête monte d'un coup. */
export function frapper(restants, total) {
  if (!rendu) return; heros.userData.pose("touche", temps); secousse = 0.6; eclairs();
  montee.tempeteBut = marche(montee.place).y - 0.6 - (restants / total) * 4.2; const j = jeton;
  setTimeout(() => { if (j === jeton && restants > 0) heros.userData.pose("attente", temps); }, 900);
}
export async function gagner(danse) {
  if (!rendu) return; const j = jeton; const p = marche(montee.n); vise.vite = 1.6;
  const a = montee.n * PAS; const avant = p.clone().add(V(Math.sin(a) * 1.35, 0, Math.cos(a) * 1.35)); heros.position.copy(avant.add(V(Math.cos(a) * -0.75, 0, Math.sin(a) * 0.75))); heros.rotation.y = a; montee.coffre.position.add(V(Math.cos(a) * 0.95, 0, Math.sin(a) * -0.95));
  vise.but.copy(p).add(V(0, 1.35, 0)); vise.pos.set(Math.sin(a) * (RAYON + 9.5), p.y + 2.6, Math.cos(a) * (RAYON + 9.5)); montee.tempeteBut = p.y - 9; heros.userData.pose(danse, temps);
  await glisse(0.6, (k) => { montee.coffre.userData.couvercle.rotation.x = -1.9 * k; }, rebond); if (j !== jeton) return;
  for (let i = 0; i < 4 && j === jeton; i++) { jaillir(montee.coffre.position.clone().add(V(0, 1, 0)), 46, ["#ffe11c", "#19e3ff", "#ff4bd8", "#ffffff", "#8b46ff"], 9); await glisse(0.55, () => {}); }
}
export async function perdre() {
  if (!rendu) return; const y = heros.position.y; montee.tempeteBut = y + 1.6; heros.userData.pose("vol", temps); heros.userData.planeur.visible = true; eclairs();
  await glisse(1.8, (k) => { heros.position.y = y + k * 5; heros.rotation.y += 0.05; }, doux);
}

/* ---------- Chaque image ---------- */
let prochainEclair = 4;
function image(d) {
  temps += d;
  for (const t of [...tweens]) { t.t += d; const k = Math.min(1, t.t / t.duree); t.f(k); if (k === 1) { tweens.delete(t); t.fin(); } }
  if (!mode) return;
  const k = 1 - Math.exp(-d * vise.vite); camera.position.lerp(vise.pos, k); regard.lerp(vise.but, k);
  const flotte = calme ? 0 : 1; const x = Math.sin(temps * 0.4) * 0.12 * flotte; const y = Math.sin(temps * 0.55) * 0.08 * flotte;
  secousse = Math.max(0, secousse - d * 1.6); const s = calme ? 0 : secousse * 0.35;
  camera.position.x += x * 0.03; camera.up.set(Math.sin(temps * 37) * s * 0.12, 1, 0);
  const tx = regard.x + Math.sin(temps * 43) * s; const ty = regard.y + y * 0.4 + Math.cos(temps * 51) * s; camera.lookAt(tx, ty, regard.z);
  ciel.position.copy(camera.position); eclat = Math.max(0, eclat - d * 3.5);
  ciel.material.uniforms.t.value = temps; ciel.material.uniforms.eclat.value = calme ? 0 : eclat * 0.5;
  nuages.rotation.y = temps * 0.006; nuages.visible = mode !== "carte"; heros.userData.animer(temps);
  if (mode === "carte") { groupes.ile.userData.voile.uniforms.t.value = temps; const e = groupes.ile.userData.ecume; e.scale.setScalar(1 + Math.sin(temps) * 0.012); }
  if (mode === "montee") {
    montee.tempeteY += (montee.tempeteBut - montee.tempeteY) * (1 - Math.exp(-d * 2)); const t = montee.tempete; t.position.y = montee.tempeteY; t.material.uniforms.t.value = temps; t.material.uniforms.eclat.value = eclat;
    const p = t.geometry.attributes.position; const b = t.userData.base; for (let i = 0; i < p.count; i++) p.array[i * 3 + 1] = Math.sin(b[i * 3] * 0.35 + temps * 1.6) * 0.42 + Math.cos(b[i * 3 + 2] * 0.3 - temps * 1.2) * 0.42; p.needsUpdate = true;
    for (let i = 0; i < 46; i++) { const a = i * 2.4 + temps * 0.22; const q = 9 + (i % 9) * 3.4; objet.position.set(Math.cos(a) * q, montee.tempeteY + Math.sin(temps + i) * 0.5 - 0.3, Math.sin(a) * q); objet.rotation.set(i, a, 0); objet.scale.setScalar(0.9 + (i % 5) * 0.45); objet.updateMatrix(); montee.bouffees.setMatrixAt(i, objet.matrix); } montee.bouffees.instanceMatrix.needsUpdate = true;
    montee.foudre.material.opacity = Math.max(0, montee.foudre.material.opacity - d * 3); prochainEclair -= d; if (prochainEclair < 0 && !calme) { eclairs(); prochainEclair = 5 + Math.random() * 7; } montee.faisceau.material.opacity = 0.17 + Math.sin(temps * 3) * 0.05;
  }
  for (let i = grains.length - 1; i >= 0; i--) { const g = grains[i]; g.vie -= d * 0.75; g.v.y -= d * 9; g.p.addScaledVector(g.v, d); if (g.vie <= 0) grains.splice(i, 1); }
  grains.forEach((g, i) => { objet.position.copy(g.p); objet.rotation.set(g.r.x + temps * 5, g.r.y + temps * 4, 0); objet.scale.setScalar(g.e * Math.min(1, g.vie * 2)); objet.updateMatrix(); eclats.setMatrixAt(i, objet.matrix); eclats.setColorAt(i, g.c); });
  eclats.count = grains.length; if (grains.length) { eclats.instanceMatrix.needsUpdate = true; eclats.instanceColor.needsUpdate = true; }
  rendu.render(scene, camera);
}
const objet = new THREE.Object3D();

/** Une vignette pour le casier et le pass. */
let atelier;
export function portrait(tenue, sac, danse) {
  if (!rendu) return "";
  if (!atelier) { const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(220, 260); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0; const s = new THREE.Scene(); s.add(new THREE.HemisphereLight("#ffffff", "#7a63c9", 1.7)); const l = new THREE.DirectionalLight("#fff4d8", 2.3); l.position.set(3, 5, 6); s.add(l); atelier = { r, s, c: new THREE.PerspectiveCamera(30, 220 / 260, 0.1, 50) }; }
  const h = creerHeros(tenue, sac); if (danse) h.userData.pose(danse, 0); h.userData.animer(danse ? 1.15 : 1);
  const { r, s, c } = atelier; const dos = sac !== "aucun"; h.rotation.y = dos ? 2.65 : 0.4; s.add(h);
  if (danse) { c.position.set(0, 1.6, 7.6); c.lookAt(0, 1.45, 0); } else { c.position.set(0, 2.2, dos ? 6 : 5.4); c.lookAt(0, dos ? 1.75 : 1.95, 0); }
  r.render(s, c); const u = r.domElement.toDataURL("image/webp", 0.85); s.remove(h); return u;
}
