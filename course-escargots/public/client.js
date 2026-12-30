import { drawCharacter, drawFinish, drawHat, drawScene, icon } from './art.js';
import {
  applyRace, BADGES, buyHat, CHARACTERS, HATS, levelOf, newProfile, record, SKILLS, stars, toPractice,
} from './progress.js';

const PLACES = [
  { name: 'Le Grand Potager', story: 'La salade géante est enfin mûre. Qui la croquera en premier ?' },
  { name: 'La Forêt aux Champignons', story: "Le champignon rouge abrite de la pluie. Vite, avant l'orage !" },
  { name: 'La Nuit des Lucioles', story: 'Les lucioles ont allumé la lanterne. Suis leur lumière !' },
];
const COLORS = ['blue', 'purple', 'orange', 'green'];

const socket = io();
const $ = (id) => document.getElementById(id);
const all = (selector) => document.querySelectorAll(selector);
let room = null;
let timer = null;
let rewarded = false;

function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

// --- Sauvegarde : une progression par prénom, dans ce navigateur ---

const STORE = 'course-escargots';
let memory = { current: '', profiles: {}, muted: false };

function load() {
  try {
    memory = { ...memory, ...JSON.parse(localStorage.getItem(STORE)) };
  } catch { /* stockage indisponible : la progression dure le temps de la page */ }
  return memory;
}
const keyOf = (name) => name.trim().toLowerCase();
const open = (name) => ({ ...newProfile(name.trim()), ...load().profiles[keyOf(name)] });
let me = open(load().current);

function save() {
  load(); // un autre onglet a pu enregistrer un autre joueur
  memory.current = keyOf(me.name);
  if (me.name) memory.profiles[memory.current] = me;
  try { localStorage.setItem(STORE, JSON.stringify(memory)); } catch { /* voir load() */ }
}

// --- Sons ---

let audio = null;
function play(...notes) {
  if (memory.muted) return;
  try {
    audio ??= new AudioContext();
    notes.forEach((frequency, i) => {
      const start = audio.currentTime + i * 0.09;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.type = 'triangle';
      tone.frequency.value = frequency;
      volume.gain.setValueAtTime(0.18, start);
      volume.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      tone.connect(volume).connect(audio.destination);
      tone.start(start);
      tone.stop(start + 0.24);
    });
  } catch { /* pas de son : le jeu continue */ }
}
function drawSound() {
  $('sound').replaceChildren(icon(memory.muted ? 'mute' : 'sound'));
  $('sound').setAttribute('aria-label', memory.muted ? 'Activer le son' : 'Couper le son');
}

// --- Éléments communs ---

const say = (text = '') => { $('message').textContent = text; };
const label = (player) => player.name + (player.id === socket.id ? ' (toi)' : '');

function show(screen) {
  if (!$(screen).hidden) return;
  for (const id of ['home', 'lobby', 'race', 'done']) $(id).hidden = id !== screen;
  $('tabs').hidden = screen !== 'home';
  scrollTo(0, 0);
}

function setBar(bar, { into, need }) {
  bar.querySelector('i').style.width = `${(into / need) * 100}%`;
  bar.querySelector('span').textContent = `${into} / ${need} XP`;
}

function drawHud() {
  const progress = levelOf(me.xp);
  $('hud-face').replaceChildren(drawCharacter(me.character, me.hat));
  $('hud-name').textContent = me.name || 'Nouveau joueur';
  $('hud-level').textContent = `Niveau ${progress.level}`;
  setBar($('hud-bar'), progress);
  $('hud-bar').setAttribute('aria-valuemax', progress.need);
  $('hud-bar').setAttribute('aria-valuenow', progress.into);
  $('hud-coins').replaceChildren(icon('coin'), String(me.coins));
  for (const hero of all('#home .hero, #lobby .hero')) hero.replaceChildren(drawCharacter(me.character, me.hat));
}

function drawPlace(place) {
  document.body.dataset.place = place;
  for (const scene of all('.scene')) scene.replaceChildren(drawScene(place));
  document.querySelector('.place').textContent = PLACES[place].name;
  document.querySelector('.story').textContent = `${PLACES[place].name}. ${PLACES[place].story}`;
}

// --- Accueil et ses onglets ---

function drawPath() {
  const { level } = levelOf(me.xp);
  const last = Math.max(10, level + 1);
  $('path').replaceChildren(...Array.from({ length: last }, (_, i) => {
    const n = i + 1;
    // Le niveau 1 offre deux personnages : on montre le premier.
    const gift = CHARACTERS.find((c) => c.level === n);
    const li = el('li', `${n <= level ? 'on' : ''} ${n === level ? 'now' : ''}`,
      el('div', 'node', gift ? drawCharacter(gift.id) : String(n)),
      n === level ? 'Tu es ici' : `Niveau ${n}`);
    return li;
  }));
  const now = $('path').querySelector('.now');
  $('path').scrollLeft = now.offsetLeft - $('path').clientWidth / 2 + 41;
}

function change(action) {
  action();
  save();
  drawHome();
}

function cardButton(text, className, onclick, disabled = false) {
  const button = el('button', className, text);
  button.type = 'button';
  button.disabled = disabled;
  button.onclick = onclick;
  return button;
}

function drawHeroes() {
  const { level } = levelOf(me.xp);
  $('characters').replaceChildren(...CHARACTERS.map((c) => {
    const locked = c.level > level;
    const active = c.id === me.character;
    return el('div', `card ${locked ? 'locked' : ''} ${active ? 'active' : ''}`,
      drawCharacter(c.id, active ? me.hat : null), el('span', '', c.name), el('small', '', c.kind),
      locked ? el('small', '', icon('lock'), ` Niveau ${c.level}`)
        : cardButton(active ? 'Choisi' : 'Choisir', 'green', () => change(() => { me.character = c.id; }), active));
  }));
  $('hats').replaceChildren(...HATS.map((hat) => {
    const owned = me.hats.includes(hat.id);
    const worn = me.hat === hat.id;
    const price = el('span', '', icon('coin'), ` ${hat.price}`);
    return el('div', `card ${worn ? 'active' : ''}`, drawHat(hat.id), el('span', '', hat.name),
      owned
        ? cardButton(worn ? 'Enlever' : 'Mettre', 'blue', () => change(() => { me.hat = worn ? null : hat.id; }))
        : cardButton(price, 'orange', () => change(() => { if (buyHat(me, hat.id)) play(660, 880, 1100); }), me.coins < hat.price));
  }));
}

function starRow(count) {
  const row = el('span', 'stars', ...[1, 2, 3].map((n) => icon('star', `icon ${n <= count ? 'won' : ''}`)));
  row.setAttribute('role', 'img');
  row.setAttribute('aria-label', `${count} étoiles sur 3`);
  return row;
}

function drawBook() {
  const weak = toPractice(me);
  $('advice').textContent = weak
    ? `À travailler en ce moment : ${weak.name.toLowerCase()}.`
    : "Gagne des étoiles en répondant juste. Choisis ce que tu veux travailler.";
  $('skills').replaceChildren(...SKILLS.map((skill) => el('div', 'skill',
    el('span', '', skill.name), starRow(stars(me.skills[skill.id])),
    cardButton("S'entraîner", weak?.id === skill.id ? 'orange' : 'blue', () => enter('create', { solo: true, focus: skill.id })))));
}

function drawBadges() {
  $('badges').replaceChildren(...BADGES.map((badge) => el('div', `card ${me.badges.includes(badge.id) ? 'active' : 'locked'}`,
    icon('cup', 'icon medal'), el('span', '', badge.name), el('small', '', badge.goal))));
}

function drawHome() {
  drawHud();
  drawPath();
  drawHeroes();
  drawBook();
  drawBadges();
}

function openTab(name) {
  for (const button of all('#tabs button')) {
    const active = button.dataset.tab === name;
    button.toggleAttribute('aria-current', active);
    $(`tab-${button.dataset.tab}`).hidden = !active;
  }
  scrollTo(0, 0);
}

// --- Échanges avec le serveur ---

function send(event, data, then) {
  if (!socket.connected) return say('Pas de connexion au serveur. Réessaie dans un instant.');
  socket.emit(event, data, (result) => {
    say(result.ok ? '' : result.error);
    if (result.ok) then?.(result);
  });
}

function enter(event, extra) {
  if (!me.name) {
    openTab('play');
    $('name').focus();
    return say("Écris d'abord ton prénom.");
  }
  const player = { name: me.name, level: me.difficulty, character: me.character, hat: me.hat };
  send(event, { ...player, ...extra }, () => { if (extra.solo) send('start', {}); });
}

// --- Salon, course, arrivée ---

function drawLobby() {
  $('room-code').textContent = room.code;
  $('racers').replaceChildren(...room.players.map((player) => el('li', '',
    drawCharacter(player.character, player.hat), el('span', '', `${label(player)}, ${player.level}`))));
  const host = room.hostId === socket.id;
  $('start').hidden = !host;
  $('start').disabled = room.players.length < 2;
  $('waiting').textContent = room.players.length < 2
    ? 'On attend un autre joueur.'
    : host ? '' : 'La course va bientôt commencer.';
}

function drawTrack() {
  // Les couloirs sont gardés d'un tour à l'autre pour que les personnages avancent en douceur.
  const track = $('track');
  const key = [room.place, ...room.players.map((player) => player.id)].join();
  if (track.dataset.key !== key) {
    track.dataset.key = key;
    track.replaceChildren(...room.players.map((player) => el('div', `lane l${player.color}`,
      el('span', 'who'), el('div', 'path', drawFinish(room.place), drawCharacter(player.character, player.hat, 'runner')))));
  }
  room.players.forEach((player, i) => {
    track.children[i].querySelector('.who').textContent = `${label(player)} ${player.position}/${room.goal}`;
    track.children[i].querySelector('.runner').style.left = `calc((100% - 104px) * ${player.position / room.goal})`;
  });
}

function confetti() {
  for (let i = 0; i < 40; i++) {
    const bit = el('i', 'confetti');
    bit.style.left = `${Math.random() * 100}%`;
    bit.style.background = ['#ffb400', '#ef4e35', '#2f7de1', '#7ed957', '#ff7fae'][i % 5];
    bit.style.animationDelay = `${Math.random() * 0.8}s`;
    bit.onanimationend = () => bit.remove();
    document.body.append(bit);
  }
}

function reward(player) {
  const won = room.winnerId === player.id;
  const prize = applyRace(me, { player, won, solo: room.solo, place: room.place });
  save();
  drawHud();
  $('gains').replaceChildren(
    el('span', '', icon('coin'), ` +${player.reward.coins + prize.gift}`),
    el('span', 'xp', `+${player.reward.xp} XP`),
  );
  setBar($('done-bar'), levelOf(me.xp));
  const cards = [];
  if (prize.levelUp) cards.push(el('div', 'unlock', icon('star'), el('span', '', `Niveau ${prize.level} atteint !`)));
  for (const c of prize.characters) cards.push(el('div', 'unlock', drawCharacter(c.id), el('span', '', `${c.name} ${c.kind} rejoint ton équipe !`)));
  for (const b of prize.badges) cards.push(el('div', 'unlock', icon('cup'), el('span', '', `Trophée gagné : ${b.name}`)));
  $('unlocks').replaceChildren(...cards);
  if (won || cards.length) confetti();
  if (won) play(523, 659, 784, 1047);
  else play(523, 659);
}

function drawDone() {
  const winner = room.players.find((player) => player.id === room.winnerId);
  const mine = room.players.find((player) => player.id === socket.id);
  $('winner').textContent = !winner ? 'Course terminée !'
    : winner !== mine ? `${winner.name} a gagné !`
      : room.solo ? 'Bravo, arrivée !' : 'Tu as gagné !';
  const star = winner ?? mine;
  document.querySelector('#done .hero').replaceChildren(drawCharacter(star.character, star.hat));
  if (!rewarded) {
    rewarded = true;
    reward(mine);
  }

  const rows = [];
  if (!room.solo) {
    const ranking = [...room.players].sort((a, b) => b.position - a.position);
    rows.push(...ranking.map((p) => el('div', '', el('span', '', label(p)), el('span', '', `${p.position} / ${room.goal}`))));
  }
  if (mine.missed.length) {
    rows.push(el('h2', '', 'Tes calculs à retenir'));
    rows.push(...mine.missed.map((m) => el('div', '', el('span', '', `${m.text} = ${m.answer}`),
      el('span', m.fixed ? 'fixed' : '', m.fixed ? 'Corrigé !' : 'À revoir'))));
  } else {
    rows.push(el('h2', '', 'Aucune erreur, bravo !'));
  }
  $('results').replaceChildren(...rows);

  const host = room.hostId === socket.id;
  const alone = !room.solo && room.players.length < 2;
  $('again').hidden = !host || alone;
  $('again-wait').textContent = alone ? 'Les autres joueurs sont partis.'
    : host ? '' : 'Le créateur de la partie peut lancer la course suivante.';
}

function ask(question) {
  if (!question) return;
  $('tip').hidden = true;
  $('question').textContent = question.text;
  if (question.review) $('combo').textContent = 'Il revient ! Tu peux le corriger.';
  $('choices').replaceChildren(...question.choices.map((choice, i) => {
    const button = el('button', COLORS[i], String(choice));
    button.type = 'button';
    button.onclick = () => answer(choice);
    return button;
  }));
}

function answer(choice) {
  const buttons = [...$('choices').children];
  for (const button of buttons) button.disabled = true;
  const asked = $('question').textContent;
  send('answer', { choice }, (result) => {
    if (result.ignored) return;
    record(me, result.skill, result.correct);
    save();
    if (result.correct) {
      const streak = room.players.find((player) => player.id === socket.id)?.streak ?? 0;
      $('combo').replaceChildren(...(streak >= 2
        ? [icon('star'), ` Série de ${streak}${streak % 5 === 0 ? ' : +3 pièces !' : ''}`] : ['Bien joué !']));
      play(660, 880);
      return ask(result.next);
    }
    play(300, 240);
    $('combo').textContent = '';
    for (const button of buttons) {
      if (button.textContent === String(result.answer)) button.className = 'right';
      else if (button.textContent === String(choice)) button.className = 'wrong';
    }
    $('tip-title').textContent = `Presque ! ${asked} = ${result.answer}`;
    $('tip-text').textContent = `Astuce : ${result.tip}.`;
    $('tip').hidden = false;
    $('tip-ok').disabled = true;
    $('tip-ok').onclick = () => ask(result.next);
    timer = setTimeout(() => { $('tip-ok').disabled = false; }, result.wait);
    $('tip').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
}

function goHome() {
  clearTimeout(timer);
  room = null;
  drawPlace(0);
  show('home');
  drawHome();
}

socket.on('room', (view) => {
  const before = room;
  room = view;
  if (before?.place !== room.place) drawPlace(room.place);
  // En solo, on passe directement à la course.
  if (room.state === 'lobby' && !room.solo) { drawLobby(); show('lobby'); }
  if (room.state === 'race') { rewarded = false; drawTrack(); show('race'); }
  if (room.state === 'done') { clearTimeout(timer); drawDone(); show('done'); }
});
socket.on('question', (question) => {
  clearTimeout(timer);
  $('combo').textContent = 'À toi de jouer !';
  ask(question);
});
socket.on('disconnect', () => {
  if (room) goHome();
  say('Connexion perdue. Ta progression est gardée, relance une partie.');
});
socket.on('connect', () => { if (/^(Pas de|Connexion)/.test($('message').textContent)) say(); });

// --- Boutons ---

function fillForm() {
  $('name').value = me.name;
  document.querySelector(`[name=level][value=${me.difficulty}]`).checked = true;
}
function readForm() {
  const name = $('name').value.trim();
  if (keyOf(name) !== keyOf(me.name)) {
    me = open(name); // chaque prénom a sa propre progression
    fillForm();
  }
  save();
  drawHome();
}
$('name').onchange = readForm;
for (const radio of all('[name=level]')) {
  radio.onchange = () => { me.difficulty = radio.value; save(); };
}
$('entry').onsubmit = (event) => {
  event.preventDefault();
  readForm();
  // Entrée dans le champ du code doit rejoindre, pas lancer une partie seul.
  const action = document.activeElement === $('code') ? 'join' : event.submitter?.value ?? 'solo';
  if (action === 'join') enter('join', { code: $('code').value });
  else enter('create', { solo: action === 'solo' });
};
$('start').onclick = () => send('start', {});
$('again').onclick = () => send('start', {});
for (const button of all('.quit')) button.onclick = () => send('leave', {}, goHome);
for (const button of all('#tabs button')) {
  button.prepend(icon(button.dataset.icon));
  button.onclick = () => openTab(button.dataset.tab);
}
$('sound').onclick = () => {
  load();
  memory.muted = !memory.muted;
  save();
  drawSound();
  play(660);
};

fillForm();
drawSound();
drawPlace(0);
openTab('play');
drawHome();
