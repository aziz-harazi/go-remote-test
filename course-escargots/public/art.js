// Dessins originaux en SVG. Les chaînes ci-dessous sont fixes : aucun texte de joueur n'y entre.

const INK = '#2b2140';
const ears = (fill, inner) => `
  <path d="M66 36L64 8l20 13zM106 36l2-28-20 13z" fill="${fill}" stroke="${fill}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M69 28l-1-13 10 7zM103 28l1-13-10 7z" fill="${inner}"/>`;

const LOOKS = {
  escargot: {
    skin: '#ffd9a0', shell: '#ef4e35', dark: '#b52f1b',
    back: '<path d="M76 30l-6-19M97 30l6-19" stroke="#ffd9a0" stroke-width="6" stroke-linecap="round"/><circle cx="70" cy="10" r="6" fill="#ffb562"/><circle cx="103" cy="10" r="6" fill="#ffb562"/>',
  },
  grenouille: {
    skin: '#7ed957', shell: '#2f7de1', dark: '#1c55a3',
    back: '<circle cx="73" cy="25" r="11" fill="#7ed957"/><circle cx="99" cy="25" r="11" fill="#7ed957"/>',
  },
  chat: {
    skin: '#ffb44d', shell: '#8d4fd1', dark: '#61309a', back: ears('#ffb44d', '#ff8fa3'),
    front: '<path d="M62 50l-10-3M62 55l-10 2M110 50l10-3M110 55l10 2" stroke="#2b2140" stroke-width="2" stroke-linecap="round"/><path d="M86 23v8M79 24l2 7M93 24l-2 7" stroke="#d9822b" stroke-width="3" stroke-linecap="round"/>',
  },
  renard: {
    skin: '#f47b2a', shell: '#1fa38a', dark: '#127562', back: ears('#f47b2a', '#5a2d18'),
    front: '<path d="M64 50q10-2 22 8 12-10 22-8-4 18-22 18T64 50z" fill="#fff"/>',
  },
  lapin: {
    skin: '#fff', shell: '#ff7fae', dark: '#cf4a7e',
    back: '<g stroke="#e4d9ef" stroke-width="2"><ellipse cx="76" cy="12" rx="8" ry="21" transform="rotate(-10 76 12)" fill="#fff"/><ellipse cx="97" cy="12" rx="8" ry="21" transform="rotate(12 97 12)" fill="#fff"/></g><ellipse cx="76" cy="12" rx="4" ry="15" transform="rotate(-10 76 12)" fill="#ffb3cb"/><ellipse cx="97" cy="12" rx="4" ry="15" transform="rotate(12 97 12)" fill="#ffb3cb"/>',
  },
  dragon: {
    skin: '#e84a5f', shell: '#ffb400', dark: '#c27b00',
    back: '<path d="M70 30q-12-8-8-24 6 12 18 14zM102 30q12-8 8-24-6 12-18 14z" fill="#fff0c9"/><path d="M80 24l6-12 6 12z" fill="#ffb400"/>',
    front: '<path d="M80 63l3 6 3-6zM89 63l3 6 3-6z" fill="#fff"/>',
  },
  licorne: {
    skin: '#f7efff', shell: '#46c5e8', dark: '#1f8fb0',
    back: '<path d="M68 32q-14 4-14 22 0 12 8 18 6-20 12-34z" fill="#ff8ad0"/><path d="M70 27L66 11l14 9zM102 27l4-16-14 9z" fill="#f7efff"/><path d="M80 24l7-28 6 28z" fill="#ffd23f"/><path d="M83 14l8-3M82 20l10-4" stroke="#e09a00" stroke-width="2"/>',
    front: '<path d="M70 30q14-12 30-2-14 0-20 10-6-2-10-8z" fill="#b78bff"/>',
  },
};

const HAT_ART = {
  fleur: '<g transform="translate(100 26)"><g fill="#ff6fa5"><circle cy="-8" r="6"/><circle cx="8" cy="-2" r="6"/><circle cx="5" cy="7" r="6"/><circle cx="-5" cy="7" r="6"/><circle cx="-8" cy="-2" r="6"/></g><circle r="5" fill="#ffd23f"/></g>',
  fete: '<path d="M70 27L86-6l16 33q-16 6-32 0z" fill="#2f7de1"/><path d="M80 7l14 8M75 17l22 11" stroke="#ffd23f" stroke-width="4"/><circle cx="86" cy="-6" r="6" fill="#ff6fa5"/>',
  sorcier: '<path d="M70 24L92-14l10 38z" fill="#5b3fb5"/><ellipse cx="86" cy="25" rx="29" ry="6" fill="#452c93"/><path d="M87 4l2 5 5 0-4 3 2 5-5-3-4 3 1-5-4-3 5 0z" fill="#ffd23f"/>',
  pirate: '<path d="M56 27Q64 2 86 1t30 26q-30-10-60 0z" fill="#2b2140"/><circle cx="86" cy="12" r="6" fill="#fff"/><path d="M83 19h6" stroke="#fff" stroke-width="3"/><circle cx="84" cy="12" r="1.5" fill="#2b2140"/><circle cx="88.500" cy="12" r="1.500" fill="#2b2140"/>',
  couronne: '<path d="M66 27L63 3l12 10L86-3l11 16L109 3l-3 24z" fill="#ffd23f" stroke="#e09a00" stroke-width="2" stroke-linejoin="round"/><circle cx="86" cy="18" r="4" fill="#ef4e35"/><circle cx="74" cy="19" r="3" fill="#2f7de1"/><circle cx="98" cy="19" r="3" fill="#2f7de1"/>',
};

const face = `
  <ellipse cx="77" cy="45" rx="6.500" ry="8" fill="#fff"/><ellipse cx="96" cy="45" rx="6.500" ry="8" fill="#fff"/>
  <circle cx="78.500" cy="46" r="4.500" fill="${INK}"/><circle cx="97.500" cy="46" r="4.500" fill="${INK}"/>
  <circle cx="80" cy="44" r="1.600" fill="#fff"/><circle cx="99" cy="44" r="1.600" fill="#fff"/>
  <circle cx="69" cy="55" r="4" fill="#ff6f7d" opacity=".45"/><circle cx="104" cy="55" r="4" fill="#ff6f7d" opacity=".45"/>
  <path d="M81 56q6 7 12 0" stroke="${INK}" stroke-width="2.500" fill="none" stroke-linecap="round"/>`;

function svg(viewBox, content, className = '') {
  const node = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  node.setAttribute('viewBox', viewBox);
  node.setAttribute('class', className);
  node.setAttribute('aria-hidden', 'true');
  node.innerHTML = content;
  return node;
}

export function drawCharacter(id, hat, className = '') {
  const look = LOOKS[id] ?? LOOKS.escargot;
  return svg('0 -18 124 128', `
    <path d="M4 106c0-9 12-12 26-12h38c6 0 8-14 9-24h20c4 20-4 36-22 36z" fill="${look.skin}"/>
    <path d="M4 106c10-5 60-3 72-6 10-3 17-12 20-22 3 17-6 28-21 28z" fill="${INK}" opacity=".12"/>
    <circle cx="40" cy="68" r="32" fill="${look.shell}"/>
    <path d="M12 84a32 32 0 0 0 60-14 40 40 0 0 1-60 14z" fill="${look.dark}" opacity=".55"/>
    <path d="M40 68c0-6 9-6 9 1 0 11-19 11-19-2 0-18 30-18 30 3" stroke="#fff" stroke-opacity=".85" stroke-width="5" fill="none" stroke-linecap="round"/>
    <ellipse cx="27" cy="48" rx="7" ry="4" transform="rotate(-35 27 48)" fill="#fff" opacity=".6"/>
    ${look.back ?? ''}<circle cx="86" cy="47" r="25" fill="${look.skin}"/>${look.front ?? ''}${face}
    ${HAT_ART[hat] ?? ''}`, className);
}

export const drawHat = (id) => svg('50 -20 72 56', HAT_ART[id] ?? '');

const SCENES = [
  `<path fill="#8fdcf5" d="M0 0h400v240H0z"/><circle cx="318" cy="52" r="26" fill="#ffd84a"/>
   <path d="M70 62q8-20 26-10 16-10 24 10zM205 40q8-16 22-8 14-8 20 8z" fill="#fff"/>
   <path d="M0 150q90-60 200-20t200-20v130H0z" fill="#a5e07c"/><path d="M0 178q100-26 200-6t200-6v74H0z" fill="#69bd4b"/>
   <g fill="#f58a2c"><path d="M70 172h28l-14 44zM296 176h28l-14 44z"/></g>
   <path d="M84 172v-30M84 172l-12-24M84 172l12-24M310 176v-30M310 176l-12-24M310 176l12-24" stroke="#2f8f3a" stroke-width="7" stroke-linecap="round"/>
   <path d="M126 190v-66M272 186v-66" stroke="#2f8f3a" stroke-width="6"/><g fill="#e4472f"><circle cx="115" cy="150" r="14"/><circle cx="138" cy="134" r="13"/><circle cx="262" cy="134" r="13"/><circle cx="284" cy="150" r="13"/></g>`,
  `<path fill="#f9d29a" d="M0 0h400v240H0z"/><path d="M60 0h30v240H60zM170 0h22v240h-22zM300 0h32v240h-32z" fill="#d98f57"/>
   <g fill="#c25a2e"><circle cx="40" cy="6" r="50"/><circle cx="120" cy="-8" r="50"/><circle cx="200" cy="4" r="46"/><circle cx="285" cy="-6" r="50"/><circle cx="365" cy="8" r="50"/></g>
   <path d="M0 176q100-26 200-6t200-6v76H0z" fill="#8a5230"/>
   <path d="M78 140h28l5 60H73zM292 134h30l5 66h-40z" fill="#fff0d6"/><path d="M44 146q6-54 48-54t48 54q-48 14-96 0z" fill="#e03c3c"/><path d="M256 140q8-56 51-56t51 56q-51 14-102 0z" fill="#8a3fc0"/>
   <g fill="#fff"><circle cx="74" cy="126" r="8"/><circle cx="104" cy="114" r="7"/><circle cx="116" cy="134" r="5"/><circle cx="286" cy="118" r="8"/><circle cx="318" cy="106" r="7"/><circle cx="332" cy="130" r="6"/></g>`,
  `<path fill="#2b2b6b" d="M0 0h400v240H0z"/><circle cx="304" cy="54" r="30" fill="#fff3c4"/><circle cx="317" cy="46" r="26" fill="#2b2b6b"/>
   <g fill="#fff"><circle cx="70" cy="30" r="3"/><circle cx="130" cy="62" r="2"/><circle cx="190" cy="24" r="3"/><circle cx="240" cy="70" r="2"/><circle cx="350" cy="110" r="2"/></g>
   <path d="M0 150q100-60 210-16t190-24v130H0z" fill="#3d4a94"/><path d="M0 180q100-26 200-6t200-6v72H0z" fill="#1f5a5c"/>
   <path d="M76 206q0-50 16-74M98 206q4-34-10-56M306 206q0-50 16-74M290 206q0-34-14-50" stroke="#36a184" stroke-width="7" fill="none" stroke-linecap="round"/>
   <g fill="#ffe37a"><g opacity=".3"><circle cx="118" cy="110" r="17"/><circle cx="270" cy="122" r="18"/><circle cx="60" cy="86" r="15"/><circle cx="336" cy="156" r="16"/></g><circle cx="118" cy="110" r="6"/><circle cx="270" cy="122" r="6"/><circle cx="60" cy="86" r="5"/><circle cx="336" cy="156" r="6"/></g>`,
];

export function drawScene(place) {
  const node = svg('0 0 400 240', SCENES[place]);
  node.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  return node;
}

const FINISHES = [
  '<path d="M24 46C6 46 0 34 4 24c-2-9 6-15 12-13 4-8 14-7 17 0 8-1 13 6 11 14 4 12-3 21-20 21z" fill="#2f9e3f"/><path d="M24 44c-10-2-13-12-10-19 2-6 8-8 11-6 8 0 11 7 9 13-1 7-4 11-10 12z" fill="#8edb5b"/>',
  '<path d="M18 24h12l3 20c-5 3-13 3-18 0z" fill="#fff0d6"/><path d="M2 27C4 9 14 3 24 3s20 6 22 24c-12 5-32 5-44 0z" fill="#e03c3c"/><circle cx="16" cy="16" r="4" fill="#fff"/><circle cx="31" cy="12" r="3.500" fill="#fff"/><circle cx="36" cy="22" r="3" fill="#fff"/>',
  '<circle cx="24" cy="27" r="20" fill="#ffe37a" opacity=".35"/><path d="M16 11q8-14 16 0" stroke="#fff" stroke-width="3" fill="none"/><rect x="11" y="10" width="26" height="6" rx="3" fill="#e0912f"/><rect x="13" y="16" width="22" height="24" rx="5" fill="#ffe37a"/><rect x="11" y="40" width="26" height="6" rx="3" fill="#e0912f"/>',
];
export const drawFinish = (place) => svg('0 0 48 48', FINISHES[place], 'finish');

const ICONS = {
  coin: '<circle cx="12" cy="13" r="10" fill="#d98a00"/><circle cx="12" cy="11" r="10" fill="#ffc928"/><path d="M12 5l1.900 3.900 4.300.6-3.100 3 .7 4.200-3.800-2-3.800 2 .7-4.200-3.100-3 4.300-.6z" fill="#fff3b8"/>',
  star: '<path d="M12 2l3 6.300 6.900 1-5 4.800 1.200 6.900L12 17.700 5.900 21l1.200-6.900-5-4.800 6.900-1z" fill="currentColor"/>',
  lock: '<rect x="4" y="10" width="16" height="12" rx="3" fill="currentColor"/><path d="M8 11V7a4 4 0 0 1 8 0v4" stroke="currentColor" stroke-width="3" fill="none"/>',
  cup: '<path d="M6 3h12v7a6 6 0 0 1-12 0zM10 15h4v4h3v3H7v-3h3z" fill="currentColor"/><path d="M6 5H2q0 6 5 6M18 5h4q0 6-5 6" stroke="currentColor" stroke-width="2" fill="none"/>',
  play: '<path d="M6 3.500v17a1 1 0 0 0 1.500.9l14-8.500a1 1 0 0 0 0-1.800l-14-8.500A1 1 0 0 0 6 3.500z" fill="currentColor"/>',
  hero: '<circle cx="12" cy="8" r="5.500" fill="currentColor"/><path d="M2 22q1-8 10-8t10 8z" fill="currentColor"/>',
  book: '<path d="M2 4q6-2 9 1v16q-3-3-9-1zM22 4q-6-2-9 1v16q3-3 9-1z" fill="currentColor"/>',
  sound: '<path d="M3 9h4l6-5v16l-6-5H3z" fill="currentColor"/><path d="M16 8q3 4 0 8M19 5q5 7 0 14" stroke="currentColor" stroke-width="2.200" fill="none" stroke-linecap="round"/>',
  mute: '<path d="M3 9h4l6-5v16l-6-5H3z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
};
export const icon = (name, className = 'icon') => svg('0 0 24 24', ICONS[name], className);
