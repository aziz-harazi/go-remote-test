// Voix enregistrées, bruitages et musique. Bruitages et musique sont fabriqués par le navigateur.
import { cle } from "./contenu.js";
import { etat } from "./etat.js";

let ctx, effets, fond, souffle, minuteur;
const voix = new Audio();
const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";
export function reveiller() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const limite = ctx.createDynamicsCompressor();
    limite.connect(ctx.destination);
    effets = ctx.createGain(); effets.gain.value = 0.4; effets.connect(limite);
    fond = ctx.createGain(); fond.gain.value = 0; fond.connect(limite);
    const t = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = t.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    souffle = t;
    boucle();
    volume();
    // L'iPhone n'autorise la voix que si elle a déjà joué pendant un appui.
    if (voix.paused) { voix.src = SILENCE; voix.play().catch(() => {}); }
  }
  if (ctx.state !== "running") ctx.resume().catch(() => {});
}
let ambiance = 1;
export const volume = (a = ambiance) => { ambiance = a; if (ctx) fond.gain.setTargetAtTime(etat.musique ? 0.15 * a : 0, ctx.currentTime, 0.2); };

export const source = { url: (c) => `voix/${c}.mp3` };
export function dire(texte, vitesse = 1) {
  if (!texte) return;
  volume(0.25);
  voix.onended = voix.onerror = () => { volume(1); document.body.classList.remove("parle"); };
  voix.src = source.url(cle(texte));
  voix.playbackRate = vitesse;
  document.body.classList.add("parle");
  voix.play().catch(() => voix.onended());
}
export const taire = () => { voix.pause(); document.body.classList.remove("parle"); volume(1); };

function note(f, t, duree, { type = "square", force = 0.5, vers = effets, glisse, filtre } = {}) {
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (glisse) o.frequency.exponentialRampToValueAtTime(glisse, t + duree);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(force, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + duree);
  if (filtre) { const b = ctx.createBiquadFilter(); b.type = "lowpass"; b.frequency.value = filtre; o.connect(b).connect(g); } else o.connect(g);
  g.connect(vers); o.start(t); o.stop(t + duree + 0.02);
}
function bruitBlanc(t, duree, { force = 0.5, frequence = 2000, type = "bandpass", vers = effets, glisse } = {}) {
  const s = ctx.createBufferSource(); const f = ctx.createBiquadFilter(); const g = ctx.createGain();
  s.buffer = souffle; s.loop = true; f.type = type; f.frequency.setValueAtTime(frequence, t);
  if (glisse) f.frequency.exponentialRampToValueAtTime(glisse, t + duree);
  g.gain.setValueAtTime(force, t); g.gain.exponentialRampToValueAtTime(0.001, t + duree);
  s.connect(f).connect(g).connect(vers); s.start(t, Math.random() * 0.5); s.stop(t + duree);
}
const E = {
  clic: (t) => note(700, t, 0.06, { type: "triangle", glisse: 1000 }),
  piece: (t) => note(420, t, 0.07, { type: "triangle", glisse: 560 }),
  juste: (t, n) => { const b = 520 * 2 ** (Math.min(n, 8) / 12); note(b, t, 0.12, { force: 0.25 }); note(b * 1.5, t + 0.08, 0.22, { force: 0.25 }); },
  faux: (t) => { note(190, t, 0.32, { type: "sawtooth", glisse: 80, filtre: 700 }); bruitBlanc(t, 0.3, { frequence: 400 }); },
  construit: (t) => [0, 0.1, 0.2].forEach((d) => { note(150, t + d, 0.09, { type: "triangle", glisse: 70, force: 0.9 }); bruitBlanc(t + d, 0.06, { frequence: 1700, force: 0.4 }); }),
  chute: (t) => bruitBlanc(t, 1.9, { frequence: 400, glisse: 2600, force: 0.35 }),
  impact: (t) => { note(120, t, 0.35, { type: "sine", glisse: 38, force: 1 }); bruitBlanc(t, 0.25, { frequence: 500 }); },
  eclair: (t) => { bruitBlanc(t, 0.12, { frequence: 5000, force: 0.6 }); bruitBlanc(t + 0.08, 1.4, { type: "lowpass", frequence: 260, force: 0.9 }); },
  victoire: (t) => [[523, 0], [659, 0.13], [784, 0.26], [1047, 0.42], [784, 0.62], [1047, 0.74], [1319, 0.88]].forEach(([f, d]) => { note(f, t + d, 0.35, { force: 0.3 }); note(f / 2, t + d, 0.35, { type: "sawtooth", force: 0.2, filtre: 1600 }); }),
  perdu: (t) => [392, 349, 311, 233].forEach((f, i) => note(f, t + i * 0.2, 0.36, { type: "sawtooth", force: 0.3, filtre: 1200 })),
  niveau: (t) => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => note(f, t + i * 0.07, 0.4, { force: 0.25 })),
};
export const effet = (nom, n = 0) => { if (ctx && etat.effets) E[nom](ctx.currentTime + 0.01, n); };

// Une boucle electro originale : grosse caisse, claque, basse et arpège.
const BASSE = [55, 55, 65.4, 49]; const ARP = [0, 7, 12, 15, 12, 7, 10, 3];
function boucle() {
  let pas = 0; let t = ctx.currentTime + 0.1; const d = 60 / 104 / 4;
  clearInterval(minuteur);
  minuteur = setInterval(() => {
    if (ctx.state !== "running") return;
    if (t < ctx.currentTime) t = ctx.currentTime + 0.05;
    for (; t < ctx.currentTime + 0.35; t += d, pas++) {
      const p = pas % 16; const mesure = Math.floor(pas / 16); const b = BASSE[mesure % 4];
      if ([0, 6, 10].includes(p)) note(130, t, 0.22, { type: "sine", glisse: 42, force: 1.6, vers: fond });
      if (p === 4 || p === 12) bruitBlanc(t, 0.16, { frequence: 1800, force: 0.9, vers: fond });
      if (p % 2 === 0) bruitBlanc(t, 0.03, { type: "highpass", frequence: 7000, force: p % 4 ? 0.35 : 0.2, vers: fond });
      if ([0, 3, 6, 8, 11, 14].includes(p)) note(b, t, 0.2, { type: "sawtooth", force: 0.9, filtre: 420, vers: fond });
      if (mesure % 8 > 1 && p % 2 === 0) note(b * 4 * 2 ** (ARP[(pas / 2) % 8] / 12), t, 0.16, { force: 0.22, filtre: 2400, vers: fond });
    }
  }, 110);
}
document.addEventListener("visibilitychange", () => { if (document.hidden) { taire(); ctx?.suspend(); } else ctx?.resume().catch(() => {}); });
