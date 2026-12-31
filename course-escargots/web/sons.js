// La voix (fichiers MP3), les petits bruits et la musique (fabriqués par le navigateur).

let contexte, bruits, fond, minuterie, temps = 0;
let musique = true;
const voix = new Audio();
let tour = 0;
let fini = () => {};

/** À appeler pendant un appui : les navigateurs interdisent le son avant. */
export function reveiller() {
  if (!contexte) {
    contexte = new (window.AudioContext || window.webkitAudioContext)();
    bruits = contexte.createGain();
    bruits.gain.value = 0.35;
    fond = contexte.createGain();
    fond.gain.value = musique ? 0.09 : 0;
    bruits.connect(contexte.destination);
    fond.connect(contexte.destination);
    jouerMusique();
  }
  if (contexte.state !== "running") contexte.resume().catch(() => {});
}

const volumeFond = (v) => contexte && fond.gain.setTargetAtTime(musique ? v : 0, contexte.currentTime, 0.12);
export function reglerMusique(active) {
  musique = active;
  volumeFond(0.09);
}

export function silence() {
  tour++;
  voix.pause();
  fini();
  volumeFond(0.09);
}

/** Dit des phrases à la suite. Répond `true` si rien ne les a interrompues. */
export async function dire(...phrases) {
  silence();
  const moi = tour;
  volumeFond(0.03);
  document.body.classList.add("parle");
  for (const phrase of phrases) {
    await new Promise((suite) => {
      const secours = setTimeout(suite, 9000);
      fini = () => { clearTimeout(secours); suite(); };
      voix.onended = voix.onerror = fini;
      voix.src = `voix/${phrase}.mp3`;
      voix.play().catch(() => fini());
    });
    if (moi !== tour) return false;
  }
  document.body.classList.remove("parle");
  volumeFond(0.09);
  return true;
}

function note(frequence, debut, duree, { type = "triangle", force = 1, vers = bruits, glisse } = {}) {
  const o = contexte.createOscillator();
  const g = contexte.createGain();
  o.type = type;
  o.frequency.setValueAtTime(frequence, debut);
  if (glisse) o.frequency.exponentialRampToValueAtTime(glisse, debut + duree);
  g.gain.setValueAtTime(0, debut);
  g.gain.linearRampToValueAtTime(force, debut + 0.012);
  g.gain.exponentialRampToValueAtTime(0.001, debut + duree);
  o.connect(g).connect(vers);
  o.start(debut);
  o.stop(debut + duree + 0.02);
}

const BRUITS = {
  touche: (t) => note(520, t, 0.12, { glisse: 780 }),
  juste: (t) => [659, 784, 988, 1319].forEach((f, i) => note(f, t + i * 0.075, 0.3)),
  faux: (t) => { note(330, t, 0.18, { type: "sine", glisse: 262 }); note(262, t + 0.17, 0.28, { type: "sine", glisse: 220 }); },
  saut: (t) => note(300, t, 0.26, { type: "sine", glisse: 900 }),
  compte: (t) => note(880, t, 0.16, { type: "sine" }),
  fete: (t) => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => note(f, t + i * 0.12, 0.42)),
};
export const bruit = (nom) => contexte && BRUITS[nom](contexte.currentTime + 0.01);

// Une ritournelle de fête d'été, sur une gamme pentatonique japonaise, avec un petit tambour.
const NOTES = [0, 220, 247, 262, 330, 349, 440, 494, 523, 659];
const AIR = "6 0 7 8 7 6 4 0 6 0 4 3 4 0 0 0 3 0 4 6 4 3 2 0 1 0 2 3 1 0 0 0".split(" ").map(Number);
function jouerMusique() {
  let pas = 0;
  temps = contexte.currentTime + 0.1;
  clearInterval(minuterie);
  minuterie = setInterval(() => {
    if (contexte.state !== "running") return;
    if (temps < contexte.currentTime) temps = contexte.currentTime + 0.05;
    for (; temps < contexte.currentTime + 0.35; temps += 0.23, pas++) {
      const n = AIR[pas % AIR.length];
      if (n) note(NOTES[n] * 2, temps, 0.42, { vers: fond });
      if (pas % 4 === 0) note(110, temps, 0.24, { type: "sine", force: 1.3, glisse: 55, vers: fond });
      if (pas % 8 === 6) note(165, temps, 0.12, { type: "sine", force: 0.7, glisse: 90, vers: fond });
    }
  }, 120);
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    silence();
    contexte?.suspend();
  } else contexte?.resume().catch(() => {});
});
