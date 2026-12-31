// Affichage du jeu. Les règles, les calculs et la progression sont dans le serveur Rust.
import {
  BATTLE_VIEW, buildingFile, drawWorld, spot,
} from './world.js';

const COLORS = ['blue', 'purple', 'orange', 'green'];

const $ = (id) => document.getElementById(id);
const all = (selector) => document.querySelectorAll(selector);
let me = null; // le joueur, tel que le serveur le décrit
let you = null; // son numéro dans la partie
let room = null;
let prize = null;
let timer = null;
let target = 0; // bâtiment visé pendant une attaque
let afterName = null; // action à reprendre une fois le prénom donné

function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

function picture(file, className = '') {
  const image = el('img', className);
  image.src = `dessins/${file}`;
  image.alt = '';
  image.draggable = false;
  return image;
}
const icon = (name) => picture(`icones/${name}.svg`, 'icon');

function hero(character, hat = null) {
  return el('span', 'hero-art', picture(`heros/${character}.svg`), ...(hat ? [picture(`chapeaux/${hat}.svg`)] : []));
}

// --- Ce navigateur retient seulement le dernier joueur et le son.
// `profiles` vient de l'ancienne version du jeu : le serveur la reprend une fois.

const STORE = 'course-escargots';
let memory = { player: '', muted: false, current: '', profiles: {} };
try {
  memory = { ...memory, ...JSON.parse(localStorage.getItem(STORE)) };
} catch { /* stockage indisponible : on redemandera le prénom */ }
memory.player ||= memory.profiles[memory.current]?.name ?? '';

function remember(values) {
  Object.assign(memory, values);
  try { localStorage.setItem(STORE, JSON.stringify(memory)); } catch { /* voir plus haut */ }
}

// --- Connexion au serveur ---

let socket = null;
let lastId = 0;
let waiting = new Map();
let retry = null;

// Reconnaît cette page après une coupure. Propre à l'onglet.
let token = String(Math.random());
try {
  token = sessionStorage.getItem('token') ?? token;
  sessionStorage.setItem('token', token);
} catch { /* sans stockage, le retour marche tant que la page reste ouverte */ }

function send(type, data = {}, then = null) {
  if (socket?.readyState !== WebSocket.OPEN) return say('Pas de connexion au serveur. Réessaie dans un instant.');
  lastId += 1;
  waiting.set(lastId, then);
  socket.send(JSON.stringify({ ...data, type, id: lastId }));
}

function hello(name, difficulty, then) {
  const legacy = memory.profiles[name.trim().toLowerCase()];
  send('hello', { name, difficulty, legacy, token }, ({ resumed }) => {
    remember({ player: me.name });
    if (!resumed && $('home').hidden) goHome(); // la partie n'existe plus
    then?.();
  });
}

const handlers = {
  reply({ id, error, ...result }) {
    const then = waiting.get(id);
    waiting.delete(id);
    say(error);
    if (!error) then?.(result);
  },
  me(message) {
    me = message.me;
    drawHud();
    if (!$('home').hidden) drawHome();
  },
  room(message) {
    const before = room;
    ({ room, you } = message);
    if (before?.place !== room.place) drawScenes(room.place);
    // Seul, on passe directement à l'attaque.
    if (room.state === 'lobby' && !room.solo) { drawLobby(); show('lobby'); }
    if (room.state === 'battle') { drawBattle(); show('quiz'); }
    if (room.state === 'done') { clearTimeout(timer); drawDone(); show('done'); }
  },
  question({ question }) {
    clearTimeout(timer);
    target = 0;
    drawBattle();
    $('combo').textContent = room.solo ? "Touche ta cible. Vise d'abord la tour !" : 'Touche le bâtiment à viser.';
    ask(question);
  },
  prize(message) { prize = message.prize; },
};

function connect() {
  clearTimeout(retry);
  socket = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  socket.onopen = () => {
    say();
    if (memory.player) hello(memory.player);
    else askName();
  };
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    handlers[message.type]?.(message);
  };
  socket.onclose = lost;
}

function lost() {
  waiting = new Map();
  for (const button of $('choices').children) button.disabled = true;
  say(room ? 'Connexion perdue. Ta place est gardée, on revient…' : 'Connexion perdue. Ta progression est gardée.');
  clearTimeout(retry);
  retry = setTimeout(connect, 1500);
}

/** Au réveil du téléphone, la connexion peut sembler ouverte alors qu'elle est morte. */
function wake() {
  if (document.hidden || !me) return;
  const checked = socket;
  if (checked.readyState === WebSocket.CONNECTING) return;
  const restart = () => {
    if (socket !== checked) return;
    checked.onclose = null;
    checked.onmessage = null;
    checked.close();
    lost();
    connect();
  };
  if (checked.readyState !== WebSocket.OPEN) return restart();
  const timeout = setTimeout(restart, 2000);
  send('refresh', {}, () => clearTimeout(timeout));
}
document.addEventListener('visibilitychange', wake);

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
  $('sound').replaceChildren(icon(memory.muted ? 'muet' : 'son'));
  $('sound').setAttribute('aria-label', memory.muted ? 'Activer le son' : 'Couper le son');
}

// --- Éléments communs ---

function say(text = '') { $('message').textContent = text; }
const label = (player) => player.name + (player.id === you ? ' (toi)' : player.away ? ' (absent)' : '');
const mine = () => room?.players.find((player) => player.id === you);

function show(screen) {
  if (!$(screen).hidden) return;
  for (const id of ['home', 'lobby', 'quiz', 'done']) $(id).hidden = id !== screen;
  $('tabs').hidden = screen !== 'home';
  scrollTo(0, 0);
}

function setBar(bar, value, max, text) {
  bar.querySelector('i').style.width = `${(value / max) * 100}%`;
  bar.querySelector('span').textContent = text;
}
const setXp = (bar) => setBar(bar, me.into, me.need, `${me.into} / ${me.need} XP`);

function starRow(count) {
  const row = el('span', 'stars', ...[1, 2, 3].map((n) => icon(n <= count ? 'etoile' : 'etoile-vide')));
  row.setAttribute('role', 'img');
  row.setAttribute('aria-label', `${count} étoiles sur 3`);
  return row;
}

function action(text, className, onclick, disabled = false) {
  const button = el('button', className, text);
  button.type = 'button';
  button.disabled = disabled;
  button.onclick = onclick;
  return button;
}

function drawHud() {
  $('hud-face').replaceChildren(hero(me.character, me.hat));
  $('hud-name').textContent = me.name;
  $('hud-level').textContent = `Niveau ${me.level}`;
  setXp($('hud-bar'));
  $('hud-coins').replaceChildren(icon('piece'), String(me.coins));
}

function drawScenes(place) {
  for (const scene of all('.scene')) scene.style.backgroundImage = `url(dessins/cartes/decor-${place}.svg)`;
}

/** Rend les bâtiments d'une carte utilisables au doigt et au clavier. */
function onBuilding(map, handler) {
  const run = (event) => {
    const building = event.target.closest('.building[role]');
    if (building) handler(Number(building.dataset.i));
  };
  map.onclick = run;
  map.onkeydown = (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    run(event);
  };
}

/** Le joueur choisi d'abord, puis les héros déjà débloqués. */
const team = () => [me.character, ...me.characters.filter((c) => c.level <= me.level && c.id !== me.character).map((c) => c.id)];

// --- Village ---

function drawVillage() {
  drawWorld($('village'), me.buildings, { gold: me.gold });
  $('goal').textContent = me.goal;
  const [first, ...others] = team();
  const walkers = [first, ...others.slice(-2)];
  const key = [me.hat, ...walkers].join();
  if ($('walkers').dataset.key !== key) {
    $('walkers').dataset.key = key;
    $('walkers').replaceChildren(...walkers.map((id, i) => el('div', `walker w${i}`, hero(id, i ? null : me.hat))));
  }
}

function openSheet(building) {
  const { kind, name, level, next, price, blocked } = building;
  $('sheet-title').textContent = level ? `${name}, niveau ${level}` : name;
  $('sheet-art').replaceChildren(picture(buildingFile(kind, next ?? level).replace('dessins/', '')));
  $('sheet-now').textContent = building.effect ?? 'Pas encore construit.';
  $('sheet-next').textContent = next ? `Niveau ${next} : ${building.nextEffect}` : '';
  $('sheet-build').hidden = !next;
  $('sheet-build').disabled = Boolean(blocked);
  $('sheet-build').replaceChildren(...(blocked ? [blocked] : [`${level ? 'Améliorer' : 'Construire'} `, icon('piece'), ` ${price}`]));
  $('sheet-build').onclick = () => { $('sheet').close(); send('build', { kind }, startWork); };

  const extra = {
    mine: me.gold ? [`Ramasser ${me.gold} pièces`, () => send('collect', {}, startWork)] : null,
    biblio: ['Ouvrir mon carnet', () => openTab('book')],
    caserne: ['Voir mes héros', () => openTab('heroes')],
  }[kind];
  $('sheet-extra').hidden = !extra;
  if (extra) {
    [$('sheet-extra').textContent] = extra;
    $('sheet-extra').onclick = () => { $('sheet').close(); extra[1](); };
  }
  if (!$('sheet').open) $('sheet').showModal();
}

function startWork({ work, question }) {
  $('battle').hidden = true;
  $('work').hidden = false;
  $('work-title').textContent = work.title;
  $('work-art').replaceChildren(picture(buildingFile(work.kind, work.level).replace('dessins/', '')));
  $('combo').textContent = work.goal > 1 ? 'Chaque bonne réponse pose une pierre.' : '';
  setBar($('work-bar'), 0, work.goal, `0 sur ${work.goal}`);
  show('quiz');
  ask(question);
}

function finishWork(text) {
  goHome();
  confetti();
  play(523, 659, 784);
  $('goal').textContent = text;
}

// --- Autres onglets ---

function drawForts() {
  $('forts').replaceChildren(...me.forts.map(({ n, name, stars, open }) => el('div', `card ${open ? stars ? '' : 'active' : 'locked'}`,
    el('span', 'fort-number', String(n)), el('span', '', name), starRow(stars),
    open ? action('Attaquer', 'orange', () => send('attack', { fort: n })) : icon('cadenas'))));
}

function drawHeroes() {
  $('characters').replaceChildren(...me.characters.map((c) => {
    const locked = c.level > me.level;
    const active = c.id === me.character;
    return el('div', `card ${locked ? 'locked' : ''} ${active ? 'active' : ''}`,
      hero(c.id, active ? me.hat : null), el('span', '', c.name), el('small', '', c.kind),
      locked ? el('small', '', icon('cadenas'), ` Niveau ${c.level}`)
        : action(active ? 'Choisi' : 'Choisir', 'green', () => send('character', { id: c.id }), active));
  }));
  $('hats').replaceChildren(...me.hats.map((hat) => {
    const worn = me.hat === hat.id;
    return el('div', `card ${worn ? 'active' : ''}`, picture(`chapeaux/${hat.id}-vignette.svg`, 'hat'), el('span', '', hat.name),
      hat.owned
        ? action(worn ? 'Enlever' : 'Mettre', 'blue', () => send('hat', { id: worn ? null : hat.id }))
        : action(el('span', '', icon('piece'), ` ${hat.price}`), 'orange',
          () => send('buy_hat', { id: hat.id }, () => play(660, 880, 1100)), me.coins < hat.price));
  }));
}

function drawBook() {
  $('advice').textContent = me.practice
    ? `À travailler en ce moment : ${me.practice.name.toLowerCase()}.`
    : 'Gagne des étoiles en répondant juste. Choisis ce que tu veux travailler.';
  // L'entraînement est une attaque du dernier fort pris, sur une seule compétence.
  const fort = Math.max(1, ...me.forts.filter((f) => f.stars).map((f) => f.n));
  $('skills').replaceChildren(...me.skills.map(({ id, name, stars }) => el('div', 'skill',
    el('span', '', name), starRow(stars),
    action("S'entraîner", me.practice?.id === id ? 'orange' : 'blue', () => send('attack', { fort, focus: id })))));
}

function drawBadges() {
  $('badges').replaceChildren(...me.badges.map((badge) => el('div', `card ${badge.won ? 'active' : 'locked'}`,
    picture(`medailles/${badge.id}.svg`, 'medal'), el('span', '', badge.name), el('small', '', badge.goal))));
}

function drawHome() {
  drawVillage();
  drawForts();
  drawHeroes();
  drawBook();
  drawBadges();
}

function openTab(name) {
  if (!me && name !== 'village') return askName(() => openTab(name));
  say();
  for (const button of all('#tabs button')) {
    const active = button.dataset.tab === name;
    button.toggleAttribute('aria-current', active);
    $(`tab-${button.dataset.tab}`).hidden = !active;
  }
  scrollTo(0, 0);
}

function askName(then = null) {
  afterName = then;
  $('name').value = me?.name ?? memory.player;
  if (me) document.querySelector(`[name=level][value=${me.difficulty}]`).checked = true;
  if (!$('player').open) $('player').showModal();
}

// --- Salon et bataille ---

function drawLobby() {
  $('room-code').textContent = room.code;
  document.querySelector('#lobby .hero').replaceChildren(hero(me.character, me.hat));
  $('racers').replaceChildren(...room.players.map((player) => el('li', '',
    hero(player.character, player.hat), el('span', '', `${label(player)}, ${player.difficulty}`))));
  const host = room.hostId === you;
  $('start').hidden = !host;
  $('start').disabled = room.players.length < 2;
  $('waiting').textContent = room.players.length < 2
    ? 'On attend un autre joueur.'
    : host ? '' : 'La bataille va bientôt commencer.';
}

/** Place les troupes devant la cible. */
function moveArmy() {
  const player = mine();
  const size = room.solo ? player.troops : 3;
  const heroes = team();
  const army = $('army');
  const key = [me.hat, ...heroes].join();
  if (army.dataset.key !== key) {
    army.dataset.key = key;
    army.replaceChildren();
  }
  while (army.children.length < size) {
    const i = army.children.length;
    army.append(el('div', 'troop', hero(heroes[i % heroes.length], i ? null : me.hat)));
  }
  while (army.children.length > size) army.lastChild.remove();
  const building = player.field[target];
  const { x, y } = spot(building.col, building.row);
  [...army.children].forEach((troop, i) => {
    // Quatre places autour du bâtiment, sans sortir de la carte.
    const [dx, dy] = [[-62, -36], [18, -36], [-80, -12], [36, -12]][i];
    troop.style.left = `${((Math.min(346, Math.max(2, x + dx)) - BATTLE_VIEW.x) / BATTLE_VIEW.w) * 100}%`;
    troop.style.top = `${((Math.min(398, y + dy) - BATTLE_VIEW.y) / BATTLE_VIEW.h) * 100}%`;
  });
}

const NAMES = { hutte: 'Hutte' };
const nameOf = (kind) => NAMES[kind] ?? me.buildings.find((b) => b.kind === kind).name;

function drawBattle() {
  const player = mine();
  if (!(player.field[target]?.hp > 0)) target = Math.max(0, player.field.findIndex((b) => b.hp > 0));
  $('work').hidden = true;
  $('battle').hidden = false;
  $('against').textContent = room.solo ? player.against : `Village de ${player.against}`;
  $('troops').hidden = !room.solo;
  $('troops').replaceChildren(
    icon('troupe'), ` ${player.troops}`, ...(player.shields ? [' ', icon('bouclier'), ` ${player.shields}`] : []),
  );
  setBar($('damage'), player.percent, 100, `${player.percent} % détruit`);
  $('battle-stars').replaceChildren(starRow(player.stars));
  drawWorld($('map'), player.field.map((b) => ({ ...b, name: nameOf(b.kind) })), {
    place: room.place, battle: true, enemy: room.solo, selected: target,
  });
  $('rivals').hidden = room.solo;
  $('rivals').replaceChildren(...room.players.filter((p) => p !== player)
    .map((p) => el('li', '', hero(p.character, p.hat), `${label(p)} : ${p.percent} %`)));
  moveArmy();
}

/** Relance une animation CSS, même si elle vient de jouer. */
function animate(node, className) {
  node?.classList.remove(className);
  node?.getBoundingClientRect();
  node?.classList.add(className);
}

function strike({ hit, damage }) {
  const { col, row } = mine().field[hit];
  const { x, y } = spot(col, row);
  const boom = el('span', `boom ${damage > 1 ? 'super' : ''}`, `−${damage}`);
  boom.style.left = `${((x - BATTLE_VIEW.x) / BATTLE_VIEW.w) * 100}%`;
  boom.style.top = `${((y - 60 - BATTLE_VIEW.y) / BATTLE_VIEW.h) * 100}%`;
  setTimeout(() => boom.remove(), 900);
  $('field').append(boom);
  animate($('map').querySelector(`[data-i="${hit}"] .art`), 'hit');
  for (const troop of $('army').children) animate(troop, 'jump');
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

function drawPrize(won) {
  $('gains').replaceChildren(
    el('span', '', icon('piece'), ` +${prize.coins}`), el('span', 'xp', `+${prize.xp} XP`),
  );
  setXp($('done-bar'));
  const card = (image, text) => el('div', 'unlock', image, el('span', '', text));
  const cards = [
    ...(prize.levelUp ? [card(icon('etoile'), `Niveau ${prize.level} atteint !`)] : []),
    ...prize.characters.map((c) => card(hero(c.id), `${c.name} ${c.kind} rejoint ton armée !`)),
    ...prize.badges.map((b) => card(picture(`medailles/${b.id}.svg`), `Trophée gagné : ${b.name}`)),
  ];
  $('unlocks').replaceChildren(...cards);
  if (won || cards.length) confetti();
  if (won) play(523, 659, 784, 1047);
  else play(523, 659);
  prize = null;
}

function drawDone() {
  const player = mine();
  const winner = room.players.find((p) => p.id === room.winnerId);
  $('winner').textContent = room.solo
    ? (winner ? 'Fort détruit !' : player.stars ? 'Fort conquis !' : 'Presque ! Réessaie')
    : !winner ? 'Bataille terminée !' : winner === player ? 'Victoire !' : `${winner.name} a gagné !`;
  const star = winner ?? player;
  document.querySelector('#done .hero').replaceChildren(hero(star.character, star.hat));
  $('done-stars').replaceChildren(starRow(player.stars));
  if (prize) drawPrize(winner === player);

  const line = (left, right, className = '') => el('div', '', el('span', '', left), el('span', className, right));
  const rows = [];
  if (!room.solo) {
    rows.push(...[...room.players].sort((a, b) => b.percent - a.percent).map((p) => line(label(p), `${p.percent} %`)));
  }
  if (player.missed.length) {
    rows.push(el('h2', '', 'Tes calculs à retenir'));
    rows.push(...player.missed.map((m) => line(`${m.text} = ${m.answer}`, m.fixed ? 'Corrigé !' : 'À revoir', m.fixed ? 'fixed' : '')));
  } else {
    rows.push(el('h2', '', 'Aucune erreur, bravo !'));
  }
  $('results').replaceChildren(...rows);

  const host = room.hostId === you;
  const alone = !room.solo && room.players.length < 2;
  const further = room.solo && player.stars > 0 && room.fort < me.forts.length;
  $('again').hidden = !host || alone;
  $('again').textContent = !room.solo ? 'Nouvelle bataille' : further ? 'Attaquer le fort suivant' : 'Réessayer';
  $('again').onclick = further
    ? () => { const fort = room.fort + 1; send('leave', {}, () => send('attack', { fort })); }
    : () => send('start');
  $('again-wait').textContent = alone ? 'Les autres joueurs sont partis.'
    : host ? '' : 'Le créateur de la partie peut lancer une nouvelle bataille.';
}

// --- Questions, communes aux attaques et aux chantiers ---

function ask(question) {
  if (!question) return;
  $('tip').hidden = true;
  $('question').textContent = question.text;
  if (question.review) $('combo').textContent = 'Il revient ! Tu peux le corriger.';
  $('choices').replaceChildren(...question.choices.map((choice, i) => action(String(choice), COLORS[i], () => answer(choice))));
}

function answer(choice) {
  const buttons = [...$('choices').children];
  for (const button of buttons) button.disabled = true;
  const asked = $('question').textContent;
  send('answer', { choice, target }, (result) => {
    if (result.ignored) {
      for (const button of buttons) button.disabled = false;
      return;
    }
    if (result.work) setBar($('work-bar'), result.work.done, result.work.goal, `${result.work.done} sur ${result.work.goal}`);
    if (result.correct) {
      play(660, 880);
      const streak = mine()?.streak ?? 0;
      $('combo').replaceChildren(...(result.damage > 1 ? [icon('etoile'), ` Super coup ! −${result.damage}`]
        : [streak > 1 ? `Série de ${streak}` : 'Bien joué !']));
      if (result.hit != null && room?.state === 'battle') strike(result);
      if (result.finished) return finishWork(result.finished);
      return ask(result.next);
    }
    play(300, 240);
    $('combo').textContent = {
      troupe: 'La tour ennemie a touché une troupe.', bouclier: 'Ton bouclier a bloqué la tour !',
    }[result.lost] ?? '';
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
  prize = null;
  show('home');
  openTab('village');
  if (me) drawHome();
}

// --- Boutons ---

onBuilding($('village'), (i) => openSheet(me.buildings[i]));
onBuilding($('map'), (i) => { target = i; drawBattle(); });
$('sheet-close').onclick = () => $('sheet').close();
$('hud-player').onclick = () => { if (!$('home').hidden) askName(); };
$('player-form').onsubmit = (event) => {
  event.preventDefault();
  hello($('name').value, document.querySelector('[name=level]:checked').value, () => {
    $('player').close();
    const then = afterName;
    afterName = null;
    then?.();
  });
};
$('go-attack').onclick = () => openTab('attack');
$('create').onclick = () => send('create');
$('join-form').onsubmit = (event) => {
  event.preventDefault();
  send('join', { code: $('code').value });
};
$('start').onclick = () => send('start');
for (const button of all('.quit')) button.onclick = () => send('leave', {}, goHome);
for (const button of all('#tabs button')) {
  button.prepend(icon(button.dataset.icon));
  button.onclick = () => openTab(button.dataset.tab);
}
$('go-attack').prepend(icon('attaque'), ' ');
$('sound').onclick = () => {
  remember({ muted: !memory.muted });
  drawSound();
  play(660);
};
// La mine travaille pendant qu'on regarde le village.
setInterval(() => { if (me && !$('home').hidden) send('refresh'); }, 60000);

drawSound();
drawScenes(0);
drawWorld($('village'), []);
openTab('village');
connect();
