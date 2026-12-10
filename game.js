/* Wichtel-Abenteuer – a small jump & run for little adventurers.
 * Plain Three.js (r149, classic script) so it runs by just opening index.html.
 */
(function () {
'use strict';

// =====================================================================
// Texts (German by default, English if the browser is not German)
// =====================================================================
// German is the default; English can be chosen on the title screen (remembered).
const TEXTS = {
  de: {
    title: 'Wichtel-Abenteuer', play: 'Los!',
    levels: ['Der Flur', 'Das Wohnzimmer', 'Die Küche', 'Das Kinderzimmer', 'Das Weihnachtszimmer',
      'Das Badezimmer', 'Das Arbeitszimmer', 'Der Dachboden', 'Das Spielzimmer', 'Die Weihnachtsnacht',
      'Der Keller', 'Die Abstellkammer', 'Das Treppenhaus', 'Die Garage', 'Der Thronsaal',
      'Der Garten', 'Der Wäscheleinen-Hof', 'Der Rodelhügel', 'Der Tannenwald', 'Die große Abfahrt'],
    hide: 'Schnell! Ducken!', jump: 'Hüpf!', psst: 'Psst…', caught: 'Huch?! Ein Wichtel!',
    fell: 'Plumps!', hmm: 'Hmm…?', super: ['Super!', 'Toll!', 'Klasse!', 'Spitze!', 'Juhu!'],
    final: 'Frohe Weihnachten!', merry: 'Frohe Weihnachten!', brake: 'Bremsen! Ducken!', faster: 'Schneller!', duckNow: 'Ducken!', superName: 'SUPER-WICHTEL!', king: 'WICHTEL-KÖNIG!', sledName: 'SCHLITTENKÖNIG!',
    crown: 'Krone!', up: 'Nach oben!', still: 'Stillhalten!', newSkill: 'Neue Fähigkeit', skillSwing: 'Schwingen!', skillBall: 'Kronenball!',
    swing: 'Schwing!', climb: 'Klettern!', down: 'Runter! Ducken!', go: 'Weiter', rotate: 'Bitte dreh das Gerät', pause: 'Pause',
    keys: '← → laufen · Leertaste hüpfen · ↓ verstecken · C Kugel', again: 'Nochmal!', who: 'Wer ist da?',
  },
  en: {
    title: 'Gnome Adventure', play: 'Go!',
    levels: ['The Hallway', 'The Living Room', 'The Kitchen', 'The Kids Room', 'The Christmas Room',
      'The Bathroom', 'The Study', 'The Attic', 'The Playroom', 'Christmas Night',
      'The Cellar', 'The Storeroom', 'The Staircase', 'The Garage', 'The Throne Room',
      'The Garden', 'The Washing-Line Yard', 'The Sledding Hill', 'The Pine Forest', 'The Big Ride'],
    hide: 'Quick! Duck!', jump: 'Jump!', psst: 'Shhh…', caught: 'Huh?! A gnome!',
    fell: 'Oops!', hmm: 'Hmm…?', super: ['Super!', 'Great!', 'Awesome!', 'Wow!', 'Yay!'],
    final: 'Merry Christmas!', merry: 'Merry Christmas!', brake: 'Brake! Duck!', faster: 'Faster!', duckNow: 'Duck!', superName: 'SUPER GNOME!', king: 'GNOME KING!', sledName: 'SLED KING!',
    crown: 'Crown!', up: 'Go up!', still: 'Hold still!', newSkill: 'New skill', skillSwing: 'Swinging!', skillBall: 'Crown ball!',
    swing: 'Swing!', climb: 'Climb!', down: 'Down! Duck!', go: 'Go on', rotate: 'Please turn your device', pause: 'Pause',
    keys: '← → walk · Space jump · ↓ hide · C ball', again: 'Again!', who: 'Who is there?',
  },
};
let T = TEXTS.de;

// =====================================================================
// Save game
// =====================================================================
const SAVE_KEY = 'wichtel-save-v1';
let save = { unlocked: 1, best: [], gems: [], music: true, lang: 'de', super: false, king: false, sled: false };
try {
  const s = JSON.parse(localStorage.getItem(SAVE_KEY));
  if (s && Array.isArray(s.best)) save = Object.assign(save, s);
} catch (e) { /* ignore */ }
if (!TEXTS[save.lang]) save.lang = 'de';
while (save.best.length < 20) save.best.push(0);
while (save.gems.length < 20) save.gems.push(false);
if (save.king && save.unlocked < 11) save.unlocked = 11;   // world 3 opens for kings from older versions
if (save.sled && save.unlocked < 16) save.unlocked = 16;   // world 4 opens for the Schlittenkönig
T = TEXTS[save.lang];
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }

// =====================================================================
// Audio – everything is synthesized, no files needed
// =====================================================================
let actx = null, master, sfxGain, musicGain, noiseBuf;
function initAudio() {
  if (actx) { if (actx.state === 'suspended') actx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  actx = new AC();
  master = actx.createGain(); master.gain.value = 0.9; master.connect(actx.destination);
  sfxGain = actx.createGain(); sfxGain.gain.value = 1; sfxGain.connect(master);
  musicGain = actx.createGain(); musicGain.gain.value = 0; musicGain.connect(master);
  noiseBuf = actx.createBuffer(1, actx.sampleRate * 0.6, actx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  setInterval(musicTick, 90);
}
function tone(freq, dur, o = {}) {
  if (!actx) return;
  const t = actx.currentTime + (o.delay || 0);
  const osc = actx.createOscillator(), g = actx.createGain();
  osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t + dur);
  const vol = o.vol == null ? 0.2 : o.vol;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + (o.attack || 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(o.dest || sfxGain);
  osc.start(t); osc.stop(t + dur + 0.05);
}
function noise(dur, o = {}) {
  if (!actx) return;
  const t = actx.currentTime + (o.delay || 0);
  const src = actx.createBufferSource(); src.buffer = noiseBuf;
  const f = actx.createBiquadFilter(); f.type = o.type || 'lowpass'; f.frequency.value = o.freq || 800; f.Q.value = o.q || 1;
  const g = actx.createGain();
  g.gain.setValueAtTime(o.vol || 0.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(o.dest || sfxGain);
  src.start(t); src.stop(t + dur + 0.05);
}
// Phone vibration (Android browsers; iPhones don't allow websites to vibrate)
function buzz(pattern) {
  try { if (navigator.vibrate && (navigator.maxTouchPoints > 0 || 'ontouchstart' in window)) navigator.vibrate(pattern); } catch (e) { /* ignore */ }
}
const SFX = {
  jump() { tone(330, 0.2, { type: 'square', vol: 0.06, slide: 760 }); tone(660, 0.12, { type: 'sine', vol: 0.08, slide: 1100 }); },
  land() { noise(0.07, { vol: 0.12, freq: 400 }); },
  bear(n) {
    const f = 880 * Math.pow(2, ((n || 0) % 5) / 12);
    tone(f, 0.1, { type: 'triangle', vol: 0.18 }); tone(f * 1.5, 0.18, { type: 'triangle', vol: 0.16, delay: 0.06 });
  },
  gem() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.4, { type: 'triangle', vol: 0.16, delay: i * 0.08 })); },
  step(v) { tone(75, 0.22, { vol: v, slide: 40 }); noise(0.12, { vol: v * 0.6, freq: 220 }); buzz(Math.round(25 + v * 110)); },   // stomp: the phone shakes too
  click() { noise(0.05, { vol: 0.5, freq: 2500, type: 'highpass' }); tone(2200, 0.03, { type: 'square', vol: 0.06 }); },
  caught() { buzz([120, 60, 220]); tone(700, 0.25, { type: 'sawtooth', vol: 0.1, slide: 350 }); tone(520, 0.45, { type: 'sawtooth', vol: 0.1, slide: 180, delay: 0.25 }); },
  fall() { tone(900, 1.0, { type: 'sine', vol: 0.2, slide: 110 }); },
  hide() { noise(0.22, { vol: 0.12, freq: 1400, type: 'bandpass', q: 2 }); },
  tap() { tone(660, 0.07, { type: 'triangle', vol: 0.15 }); },
  grab() { tone(520, 0.08, { type: 'triangle', vol: 0.16 }); tone(780, 0.12, { type: 'triangle', vol: 0.13, delay: 0.05 }); },
  whoosh(v) { noise(0.3, { vol: 0.05 + v * 0.12, freq: 500 + v * 900, type: 'bandpass', q: 1.2 }); },
  boom() {
    noise(0.9, { vol: 0.45, freq: 400 });
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 1.6, { type: 'triangle', vol: 0.11, delay: i * 0.04 }));
    tone(131, 1.8, { type: 'square', vol: 0.05 });
  },
  heart() { tone(55, 0.15, { vol: 0.35, slide: 40 }); tone(55, 0.15, { vol: 0.25, slide: 40, delay: 0.18 }); },
  dig() { noise(0.09, { vol: 0.2, freq: 260 + Math.random() * 200 }); tone(90 + Math.random() * 40, 0.06, { type: 'square', vol: 0.03 }); },
  morph(on) { tone(on ? 400 : 900, 0.25, { type: 'triangle', vol: 0.14, slide: on ? 1200 : 300 }); tone(on ? 1600 : 600, 0.2, { vol: 0.07, delay: 0.08 }); },
  nope() { tone(180, 0.18, { type: 'square', vol: 0.06, slide: 120 }); },
  power(d) { const o = d || 0; tone(140, 3.4, { type: 'sawtooth', vol: 0.04, slide: 1300, attack: 0.6, delay: o }); tone(280, 3.4, { type: 'sine', vol: 0.09, slide: 2100, attack: 0.6, delay: o }); },
  crash() { noise(0.35, { vol: 0.4, freq: 500 }); tone(300, 0.4, { type: 'triangle', vol: 0.12, slide: 90 }); },
  splash() { noise(0.7, { vol: 0.3, freq: 1200, type: 'bandpass', q: 0.7 }); tone(500, 0.5, { vol: 0.1, slide: 120 }); },
  engine(v) { tone(55 + v * 30, 0.16, { type: 'sawtooth', vol: 0.03 + v * 0.06, slide: 50 + v * 25 }); noise(0.14, { vol: 0.04 + v * 0.1, freq: 300 }); },
  win() { [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i === 5 ? 0.8 : 0.22, { type: 'square', vol: 0.06, delay: i * 0.14 })); },
};

// Gentle original music-box loop
const MEL = [0, 4, 7, 12, 11, 7, 4, 7, 9, 5, 9, 12, 11, 7, 2, null,
             0, 4, 7, 12, 14, 12, 11, 9, 7, 5, 4, 2, 0, null, 7, null];
const BASS = [0, 0, 5, 7, 0, 5, 7, 0];
let musicStep = 0, nextNoteT = 0, musicWanted = 0;
// "Jingle Bells" (James Lord Pierpont, 1857 – public domain) for the Christmas finale: [note, eighths]
const CAROL = [[4, 2], [4, 2], [4, 4], [4, 2], [4, 2], [4, 4], [4, 2], [7, 2], [0, 3], [2, 1], [4, 8],
  [5, 2], [5, 2], [5, 3], [5, 1], [5, 2], [4, 2], [4, 2], [4, 1], [4, 1], [4, 2], [2, 2], [2, 2], [4, 2], [2, 4], [7, 4],
  [4, 2], [4, 2], [4, 4], [4, 2], [4, 2], [4, 4], [4, 2], [7, 2], [0, 3], [2, 1], [4, 8],
  [5, 2], [5, 2], [5, 3], [5, 1], [5, 2], [4, 2], [4, 2], [4, 1], [4, 1], [7, 2], [7, 2], [5, 2], [2, 2], [0, 8]];
const CAROL_BASS = [0, 0, 0, 0, 5, 0, 2, -5, 0, 0, 0, 0, 5, 0, -5, 0], CE = 0.15;
let musicMode = 'box', carolIdx = 0, carolPos = 0;
function startCarol() { musicMode = 'carol'; carolIdx = 0; carolPos = 0; if (actx) nextNoteT = actx.currentTime + 0.15; }
function stopCarol() { musicMode = 'box'; }
function carolNote() {
  const [n, d] = CAROL[carolIdx], dl = nextNoteT - actx.currentTime, f = 523.25 * Math.pow(2, n / 12);
  tone(f, 0.15 * d + 0.25, { type: 'triangle', vol: 0.13, delay: dl, dest: musicGain });
  tone(f * 2, 0.22, { type: 'sine', vol: 0.035, delay: dl, dest: musicGain });
  for (let e = 0; e < d; e++) {
    const pos = carolPos + e, t0 = dl + e * CE;
    if (pos % 8 === 0) { const b = CAROL_BASS[(pos / 8) % 16]; tone(130.8 * Math.pow(2, b / 12), 1.0, { type: 'triangle', vol: 0.1, delay: t0, dest: musicGain }); }
    if (pos % 4 === 2) { const b = CAROL_BASS[Math.floor(pos / 8) % 16]; [4, 7].forEach(iv => tone(261.6 * Math.pow(2, (b + iv) / 12), 0.25, { type: 'sine', vol: 0.03, delay: t0, dest: musicGain })); }
    noise(pos % 2 ? 0.06 : 0.12, { vol: pos % 2 ? 0.025 : 0.06, freq: 6500, type: 'highpass', delay: t0, dest: musicGain });   // sleigh bells
  }
  carolPos += d; nextNoteT += d * CE;
  carolIdx = (carolIdx + 1) % CAROL.length;
  if (carolIdx === 0) { carolPos = 0; nextNoteT += 8 * CE; }
}
function musicTick() {
  if (!actx) return;
  musicGain.gain.setTargetAtTime(save.music ? musicWanted : 0, actx.currentTime, 0.25);
  if (nextNoteT < actx.currentTime - 0.3) nextNoteT = actx.currentTime + 0.05;
  while (nextNoteT < actx.currentTime + 0.3) {
    if (musicMode === 'carol') { carolNote(); continue; }
    const n = MEL[musicStep % MEL.length];
    if (n != null) {
      const f = 523.25 * Math.pow(2, n / 12);
      tone(f, 0.6, { type: 'sine', vol: 0.11, delay: nextNoteT - actx.currentTime, dest: musicGain });
      tone(f * 2, 0.25, { type: 'sine', vol: 0.025, delay: nextNoteT - actx.currentTime, dest: musicGain });
    }
    if (musicStep % 4 === 0) {
      const b = BASS[(musicStep / 4) % BASS.length];
      tone(130.8 * Math.pow(2, b / 12), 0.9, { type: 'triangle', vol: 0.09, delay: nextNoteT - actx.currentTime, dest: musicGain });
    }
    nextNoteT += 0.26; musicStep++;
  }
}

// =====================================================================
// Renderer, scene, camera, lights
// =====================================================================
const canvas = document.getElementById('c');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  document.getElementById('nogl').style.display = 'flex';
  return;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

const scene = new THREE.Scene();
const DARK_BG = new THREE.Color(0x0b1030), LIGHT_BG = new THREE.Color(0xf4e4c4);
scene.background = DARK_BG.clone();
scene.fog = new THREE.Fog(scene.background.clone(), 16, 48);

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);   // far plane grows outdoors (world 4)
const TANH = Math.tan(THREE.MathUtils.degToRad(19));
let camDist = 9.5;

const amb = new THREE.AmbientLight(0x5060b0, 0.55);
const hemi = new THREE.HemisphereLight(0x8a9cff, 0x2a1c12, 0.35);
const moon = new THREE.DirectionalLight(0x9db4ff, 0.55); moon.position.set(-6, 10, 7);
const sun = new THREE.DirectionalLight(0xfff0d6, 0); sun.position.set(4, 14, 9);
const lantern = new THREE.PointLight(0xffb85c, 1.8, 7.5, 2);
const gemLight = new THREE.PointLight(0x66ddff, 2.0, 7, 2);
const accent1 = new THREE.PointLight(0xffd27a, 0, 12, 2);   // door glow
const accent2 = new THREE.PointLight(0xff7a40, 0, 14, 2);   // tree / fireplace glow
scene.add(amb, hemi, moon, sun, lantern, gemLight, accent1, accent2);
const AMB_DARK = new THREE.Color(0x5060b0), AMB_LIGHT = new THREE.Color(0xfff2dd);

// =====================================================================
// Helpers
// =====================================================================
let seed = 1;
function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
function pick(a) { return a[Math.floor(rnd() * a.length)]; }
const lerp = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;
function damp(a, b, k, dt) { return lerp(a, b, 1 - Math.exp(-k * dt)); }
function sstep(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

const matCache = new Map();
function M(color, opts) {
  const key = color + JSON.stringify(opts || {});
  if (!opts || !opts.unique) {
    const m = matCache.get(key);
    if (m) return m;
  }
  const m = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.85, metalness: 0 }, opts || {}));
  delete m.unique;
  if (!opts || !opts.unique) matCache.set(key, m);
  return m;
}
function add(parent, geo, mat, x, y, z) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x || 0, y || 0, z || 0);
  parent.add(m);
  return m;
}
function box(parent, w, h, d, x, y, z, mat) { return add(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z); }
function cyl(parent, rt, rb, h, x, y, z, mat, seg) { return add(parent, new THREE.CylinderGeometry(rt, rb, h, seg || 16), mat, x, y, z); }
const UNIT_SPHERE = new THREE.SphereGeometry(1, 18, 14);
function ball(parent, sx, sy, sz, x, y, z, mat) {
  const m = add(parent, UNIT_SPHERE, mat, x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
}

// ---------- canvas textures ----------
const texCache = new Map();
function canvasTex(key, w, h, draw) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const old = seed; seed = 12345;
  draw(g, w, h);
  seed = old;
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  texCache.set(key, t);
  return t;
}
function shade(hex, f) {
  const c = new THREE.Color(hex);
  c.r = clamp(c.r * f, 0, 1); c.g = clamp(c.g * f, 0, 1); c.b = clamp(c.b * f, 0, 1);
  return '#' + c.getHexString();
}
const TEX = {
  planks(col) {
    return canvasTex('planks' + col, 512, 512, (g, w, h) => {
      const rows = 4, rh = h / rows;
      for (let r = 0; r < rows; r++) {
        let x = -rnd() * 300;
        while (x < w) {
          const len = 220 + rnd() * 200;
          g.fillStyle = shade(col, 0.85 + rnd() * 0.3);
          g.fillRect(x, r * rh, len, rh);
          g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2;
          for (let k = 0; k < 6; k++) {
            const yy = r * rh + 8 + rnd() * (rh - 16);
            g.beginPath(); g.moveTo(x, yy);
            g.bezierCurveTo(x + len * 0.3, yy + rnd() * 10 - 5, x + len * 0.6, yy + rnd() * 10 - 5, x + len, yy);
            g.stroke();
          }
          g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x, r * rh, 3, rh);
          x += len;
        }
        g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, r * rh, w, 3);
      }
    });
  },
  tiles(a, b) {
    return canvasTex('tiles' + a + b, 256, 256, (g, w) => {
      const s = w / 2;
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s);
      }
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 4;
      g.strokeRect(0, 0, s, s); g.strokeRect(s, 0, s, s); g.strokeRect(0, s, s, s); g.strokeRect(s, s, s, s);
    });
  },
  carpet(col) {
    return canvasTex('carpet' + col, 256, 256, (g, w, h) => {
      g.fillStyle = col; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 5000; i++) {
        g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.09)';
        g.fillRect(rnd() * w, rnd() * h, 2, 2);
      }
      g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 10;
      g.strokeRect(20, 20, w - 40, h - 40);
    });
  },
  wall(kind, a, b) {
    return canvasTex('wall' + kind + a + b, 256, 256, (g, w, h) => {
      g.fillStyle = a; g.fillRect(0, 0, w, h);
      g.fillStyle = b; g.strokeStyle = b;
      if (kind === 'stripes') { for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 26, h); }
      else if (kind === 'dots') {
        for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) {
          g.beginPath(); g.arc(x + ((y / 64) % 2) * 32 + 16, y + 16, 9, 0, 7); g.fill();
        }
      } else if (kind === 'tiles') {
        g.lineWidth = 4;
        for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) g.strokeRect(x + 2, y + 2, 60, 60);
      } else if (kind === 'wood') {
        for (let x = 0; x < w; x += 32) {
          g.fillStyle = shade(a, 0.8 + rnd() * 0.35); g.fillRect(x, 0, 32, h);
          g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x, 0, 3, h);
          if (rnd() < 0.4) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x + 16, rnd() * h, 4, 7, 0, 0, 7); g.fill(); }
        }
      } else if (kind === 'bricks') {
        g.lineWidth = 4;
        for (let y = 0; y < h; y += 32) for (let x = -((y / 32) % 2) * 32; x < w; x += 64) {
          g.fillStyle = shade(a, 0.85 + rnd() * 0.3); g.fillRect(x + 2, y + 2, 60, 28);
        }
      } else if (kind === 'stars') {
        for (let i = 0; i < 10; i++) star(g, rnd() * w, rnd() * h, 10 + rnd() * 8);
      } else if (kind === 'xmas') {
        for (let y = 0; y < h; y += 128) for (let x = 0; x < w; x += 128) {
          const ox = x + ((y / 128) % 2) * 64 + 32, oy = y + 40;
          g.beginPath(); g.moveTo(ox, oy - 26); g.lineTo(ox + 22, oy + 22); g.lineTo(ox - 22, oy + 22); g.fill();
          g.fillRect(ox - 4, oy + 22, 8, 10);
        }
      }
    });
  },
  letter(ch, col) {
    return canvasTex('letter' + ch + col, 128, 128, (g, w, h) => {
      g.fillStyle = col; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#fff'; g.font = 'bold 84px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(ch, w / 2, h / 2 + 4);
    });
  },
  ballStripes() {
    return canvasTex('ball', 256, 128, (g, w, h) => {
      const cols = ['#ff4d4d', '#ffd23f', '#3fa7ff', '#ffffff', '#5ad36a', '#ffd23f'];
      for (let i = 0; i < 6; i++) { g.fillStyle = cols[i]; g.fillRect(i * w / 6, 0, w / 6 + 1, h); }
    });
  },
  pajama() {
    return canvasTex('pajama', 128, 128, (g, w, h) => {
      g.fillStyle = '#3d6fb6'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#9cc3ff';
      for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 12);
      g.fillStyle = '#ffe08a';
      for (let i = 0; i < 5; i++) star(g, rnd() * w, rnd() * h, 6);
    });
  },
  blanket() {
    return canvasTex('blanket', 256, 256, (g, w, h) => {
      g.fillStyle = '#2b4c8c'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffe28a';
      for (let i = 0; i < 14; i++) star(g, rnd() * w, rnd() * h, 8 + rnd() * 8);
      g.beginPath(); g.arc(180, 70, 30, 0, 7); g.fill();
      g.fillStyle = '#2b4c8c'; g.beginPath(); g.arc(195, 60, 28, 0, 7); g.fill();
    });
  },
  needles() {
    return canvasTex('needles', 128, 64, (g, w, h) => {
      g.fillStyle = '#1f6b3a'; g.fillRect(0, 0, w, h);
      g.lineWidth = 2;
      for (let i = 0; i < 300; i++) {
        g.strokeStyle = rnd() < 0.5 ? 'rgba(130,210,130,0.5)' : 'rgba(8,45,22,0.6)';
        const x = rnd() * w, y = rnd() * h;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + rnd() * 6, y + (rnd() - 0.5) * 7); g.stroke();
      }
    });
  },
  candy() {
    return canvasTex('candy', 32, 64, (g, w, h) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#e63946';
      for (let y = -32; y < h + 32; y += 16) {
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 16); g.lineTo(w, y + 24); g.lineTo(0, y + 8); g.fill();
      }
    });
  },
  spark() {
    return canvasTex('spark', 64, 64, (g, w, h) => {
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.8)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,0.9)';
      g.fillRect(30, 2, 4, 60); g.fillRect(2, 30, 60, 4);
    });
  },
  glow() {
    return canvasTex('glow', 64, 64, (g, w, h) => {
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
  },
  // one diggable block (tinted per instance): bricks, or plain (cardboard / cushion)
  cell(kind) {
    return canvasTex('cell' + kind, 64, 64, (g, w, h) => {
      g.fillStyle = '#ececec'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.1)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
      g.fillStyle = 'rgba(70,60,60,0.55)';
      if (kind === 'brick') {
        g.fillRect(0, 0, w, 4); g.fillRect(0, 30, w, 4);
        g.fillRect(0, 0, 4, 32); g.fillRect(30, 32, 4, 32);
      } else {
        g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h);
        g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(6, 6, w - 12, 6);
      }
    });
  },
  rays() {
    return canvasTex('rays', 512, 512, (g, w, h) => {
      g.translate(w / 2, h / 2); g.fillStyle = '#fff';
      for (let i = 0; i < 14; i++) {
        g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, w, i * 2 * Math.PI / 14, (i + 0.5) * 2 * Math.PI / 14); g.closePath(); g.fill();
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'destination-in';
      const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      gr.addColorStop(0, 'rgba(0,0,0,0.9)'); gr.addColorStop(0.35, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
  },
  fade() {
    return canvasTex('fade', 16, 128, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
  },
};
function star(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath(); g.fill();
}
// world-space UVs so textures continue seamlessly over separate boxes
function worldUV(geo, ox, oy, oz, s) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + ox, y = p.getY(i) + oy, z = p.getZ(i) + oz;
    if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, x / s, -z / s);
    else if (Math.abs(n.getZ(i)) > 0.5) uv.setXY(i, x / s, y / s);
    else uv.setXY(i, z / s, y / s);
  }
  uv.needsUpdate = true;
}

// =====================================================================
// The Wichtel
// =====================================================================
function buildWichtel() {
  const root = new THREE.Group();
  const turn = new THREE.Group(); root.add(turn);
  const body = new THREE.Group(); turn.add(body);
  const skin = M(0xf5c9a8), tunic = M(0x2f8a55), red = M(0xd8232a, { roughness: 0.7 }),
    white = M(0xffffff, { roughness: 1 }), bootM = M(0x6b4226), pants = M(0x3c3f6b),
    dark = M(0x15101a, { roughness: 0.25 });

  const legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(0.1 * s, 0.22, 0); body.add(leg);
    cyl(leg, 0.065, 0.065, 0.2, 0, -0.07, 0, pants, 10);
    ball(leg, 0.1, 0.075, 0.15, 0, -0.16, 0.04, bootM);
    legs.push(leg);
  }
  cyl(body, 0.2, 0.31, 0.44, 0, 0.4, 0, tunic, 20);
  cyl(body, 0.265, 0.275, 0.06, 0, 0.33, 0, M(0x3a2414), 20);
  box(body, 0.1, 0.08, 0.03, 0, 0.33, 0.275, M(0xffd166, { metalness: 0.6, roughness: 0.3 }));
  // arms (+ hidden super biceps)
  const arms = [], biceps = [];
  const muscle = M(0x3dba6e, { roughness: 0.45 });
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(0.22 * s, 0.56, 0); body.add(arm);
    const a = cyl(arm, 0.05, 0.065, 0.24, 0.04 * s, -0.11, 0, tunic, 10); a.rotation.z = 0.35 * s;
    ball(arm, 0.07, 0.07, 0.07, 0.09 * s, -0.24, 0, red);
    const bi = new THREE.Group(); bi.position.set(0.045 * s, -0.09, 0.01); arm.add(bi);
    ball(bi, 0.13, 0.11, 0.115, 0.015 * s, 0, 0.01, muscle);
    ball(bi, 0.035, 0.028, 0.02, 0.035 * s, 0.035, 0.11, M(0xffffff, { roughness: 0.2 }));
    bi.scale.setScalar(0.001);
    biceps.push(bi);
    arms.push(arm);
  }
  // lantern in right hand
  const lant = new THREE.Group(); lant.position.set(0.1, -0.34, 0.02); arms[1].add(lant);
  box(lant, 0.1, 0.02, 0.1, 0, 0.07, 0, M(0x333333));
  box(lant, 0.1, 0.02, 0.1, 0, -0.07, 0, M(0x333333));
  const flameMat = new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffb030, emissiveIntensity: 1.5 });
  ball(lant, 0.045, 0.06, 0.045, 0, 0, 0, flameMat);
  cyl(lant, 0.004, 0.004, 0.08, 0, 0.11, 0, M(0x333333), 4);

  // head
  const head = new THREE.Group(); head.position.set(0, 0.76, 0); body.add(head);
  ball(head, 0.22, 0.21, 0.21, 0, 0, 0, skin);
  const beard = ball(head, 0.24, 0.24, 0.17, 0, -0.13, 0.08, white);
  ball(head, 0.12, 0.08, 0.06, 0, -0.03, 0.2, white);           // moustache
  ball(head, 0.075, 0.075, 0.06, -0.1, -0.02, 0.21, white);
  ball(head, 0.075, 0.075, 0.06, 0.1, -0.02, 0.21, white);
  const nose = ball(head, 0.105, 0.095, 0.1, 0, 0.02, 0.24, M(0xf28b82, { roughness: 0.45 }));
  ball(head, 0.035, 0.03, 0.03, 0.035, 0.06, 0.32, M(0xffffff, { roughness: 0.2 }));  // nose shine
  ball(head, 0.05, 0.035, 0.02, -0.14, 0.02, 0.17, M(0xff9aa2));  // cheeks
  ball(head, 0.05, 0.035, 0.02, 0.14, 0.02, 0.17, M(0xff9aa2));
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(0.075 * s, 0.085, 0.18); head.add(e);
    ball(e, 0.036, 0.042, 0.02, 0, 0, 0, dark);
    ball(e, 0.012, 0.012, 0.01, 0.012, 0.014, 0.018, M(0xffffff, { roughness: 0.1 }));
    eyes.push(e);
  }
  // hat (3 bendy segments + pompom)
  const brim = add(head, new THREE.TorusGeometry(0.2, 0.055, 10, 24), white, 0, 0.11, 0);
  brim.rotation.x = Math.PI / 2;
  const hat1 = new THREE.Group(); hat1.position.set(0, 0.12, 0); head.add(hat1);
  cyl(hat1, 0.13, 0.215, 0.32, 0, 0.16, 0, red, 18);
  const hat2 = new THREE.Group(); hat2.position.set(0, 0.31, 0); hat1.add(hat2);
  cyl(hat2, 0.065, 0.13, 0.3, 0, 0.15, 0, red, 16);
  const hat3 = new THREE.Group(); hat3.position.set(0, 0.29, 0); hat2.add(hat3);
  cyl(hat3, 0.01, 0.065, 0.26, 0, 0.13, 0, red, 12);
  ball(hat3, 0.075, 0.075, 0.075, 0, 0.27, 0, white);

  // super cape, chest emblem and (later) a crown
  const cape = new THREE.Group(); cape.position.set(0, 0.62, -0.24); body.add(cape);
  add(cape, new THREE.PlaneGeometry(0.52, 0.6), new THREE.MeshStandardMaterial({ color: 0xd8232a, side: THREE.DoubleSide, roughness: 0.7 }), 0, -0.3, 0);
  cape.scale.setScalar(0.001);
  const emblem = add(body, new THREE.OctahedronGeometry(0.075, 0), M(0xffd166, { metalness: 0.6, roughness: 0.25 }), 0, 0.47, 0.245);
  emblem.scale.setScalar(0.001);
  const crown = new THREE.Group(); crown.position.set(0, 0.2, 0); head.add(crown);
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 0.7, roughness: 0.25, side: THREE.DoubleSide });
  add(crown, new THREE.CylinderGeometry(0.245, 0.245, 0.1, 22, 1, true), gold, 0, 0, 0);
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2;
    add(crown, new THREE.ConeGeometry(0.05, 0.14, 6), gold, Math.cos(a) * 0.245, 0.11, Math.sin(a) * 0.245);
  }
  ball(crown, 0.04, 0.04, 0.03, 0, 0.0, 0.25, M(0xe63946, { roughness: 0.2 }));
  crown.visible = false;

  // the sledge of the Schlittenkönig (stands on it)
  const sled = new THREE.Group(); root.add(sled);
  const runner = M(0xd62839, { roughness: 0.35, metalness: 0.3 }), wood = M(0xb9814a, { roughness: 0.8 });
  for (const z of [-0.26, 0.26]) {
    box(sled, 1.25, 0.05, 0.05, -0.05, 0.025, z, runner);
    const curl = add(sled, new THREE.TorusGeometry(0.14, 0.026, 6, 14, Math.PI * 1.25), runner, 0.58, 0.165, z);
    curl.rotation.z = -Math.PI / 2;
    for (const x of [-0.5, 0, 0.42]) box(sled, 0.045, 0.14, 0.045, x, 0.1, z, runner);
  }
  for (const z of [-0.22, 0, 0.22]) box(sled, 1.2, 0.045, 0.17, -0.05, 0.19, z, wood);
  box(sled, 0.06, 0.06, 0.66, -0.62, 0.24, 0, wood);
  sled.scale.setScalar(0.001); sled.visible = false;

  // blob shadow
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;

  return { root, turn, body, legs, arms, head, eyes, hat: [hat1, hat2, hat3], flameMat, shadow, beard, nose,
    biceps, cape, emblem, crown, sled, superT: 0, crownT: 0, sledT: 0 };
}
const W = buildWichtel();
scene.add(W.root, W.shadow);

// The Wichtel-König can roll up into a spiky golden ball – like a Christmas ornament
const BALL = new THREE.Group(); BALL.visible = false; scene.add(BALL);
const ballSpin = new THREE.Group(); BALL.add(ballSpin);
const ballSpikes = new THREE.Group(); ballSpin.add(ballSpikes);
(function buildBall() {
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 0.55, roughness: 0.22, emissive: 0x7a4a00, emissiveIntensity: 0.55 });
  ball(ballSpin, 0.36, 0.36, 0.36, 0, 0, 0, gold);
  const band = add(ballSpin, new THREE.TorusGeometry(0.365, 0.05, 8, 30), M(0xd62839, { roughness: 0.3, emissive: 0x500000 }), 0, 0, 0);
  band.rotation.x = Math.PI / 2;
  const band2 = add(ballSpin, new THREE.TorusGeometry(0.365, 0.03, 8, 30), M(0xffffff, { roughness: 0.3, emissive: 0x333333 }), 0, 0, 0);
  band2.rotation.y = Math.PI / 2;
  const spikeGeo = new THREE.ConeGeometry(0.07, 0.2, 6), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 16; i++) {
    const yy = 1 - (i + 0.5) / 16 * 2, r = Math.sqrt(1 - yy * yy), a = i * 2.39996;
    const dir = new THREE.Vector3(Math.cos(a) * r, yy, Math.sin(a) * r);
    const sp = add(ballSpikes, spikeGeo, gold, dir.x * 0.4, dir.y * 0.4, dir.z * 0.4);
    sp.quaternion.setFromUnitVectors(up, dir);
  }
  cyl(ballSpin, 0.09, 0.09, 0.1, 0, 0.4, 0, M(0xd9d9d9, { metalness: 0.8, roughness: 0.3 }), 12);
  const loop = add(ballSpin, new THREE.TorusGeometry(0.06, 0.018, 6, 12), M(0xd9d9d9, { metalness: 0.8, roughness: 0.3 }), 0, 0.5, 0);
  loop.rotation.y = Math.PI / 2;
})();

// =====================================================================
// Gummy bears, diamond
// =====================================================================
const BEAR_COLORS = [0xff2d55, 0xffc300, 0x3ddc63, 0xff8a00, 0xfff4e0, 0xc86bff];
const bearMats = BEAR_COLORS.map(c => new THREE.MeshStandardMaterial({
  color: c, emissive: c, emissiveIntensity: 0.45, roughness: 0.2, transparent: true, opacity: 0.88,
}));
function makeBear(ci) {
  const g = new THREE.Group();
  const m = bearMats[ci];
  ball(g, 0.15, 0.18, 0.12, 0, 0, 0, m);
  ball(g, 0.12, 0.11, 0.1, 0, 0.22, 0, m);
  ball(g, 0.045, 0.045, 0.035, -0.09, 0.31, 0, m);
  ball(g, 0.045, 0.045, 0.035, 0.09, 0.31, 0, m);
  ball(g, 0.05, 0.035, 0.03, 0, 0.19, 0.09, m);
  ball(g, 0.05, 0.07, 0.05, -0.14, 0.06, 0.02, m);
  ball(g, 0.05, 0.07, 0.05, 0.14, 0.06, 0.02, m);
  ball(g, 0.06, 0.06, 0.05, -0.08, -0.16, 0.02, m);
  ball(g, 0.06, 0.06, 0.05, 0.08, -0.16, 0.02, m);
  g.scale.setScalar(1.3);
  return g;
}

function makeGem() {
  const g = new THREE.Group();
  const geo = new THREE.OctahedronGeometry(0.5, 0);
  const mat = new THREE.MeshStandardMaterial({
    color: 0x7fe7ff, emissive: 0x1a8fd0, emissiveIntensity: 0.7, roughness: 0.08, metalness: 0.4, flatShading: true,
  });
  const gem = new THREE.Mesh(geo, mat); gem.scale.set(0.9, 1.25, 0.9); g.add(gem);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: TEX.glow(), color: 0x66ddff, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  halo.scale.set(2.6, 2.6, 1); g.add(halo);
  return { g, gem, halo };
}

// =====================================================================
// Obstacles (solid things on the floor)
// =====================================================================
const OB = {
  shoe(g, x, o, L) {
    const c = o.color || 0x2f6fd6;
    const s = new THREE.Group(); s.position.set(x, 0, 0); g.add(s);
    if (o.flip) s.rotation.y = Math.PI;
    const up = M(c), sole = M(0xf2f2f2), dark = M(0x1a1a1a);
    box(s, 2.6, 0.18, 1.0, 0, 0.09, 0, sole);
    box(s, 1.55, 0.62, 0.96, -0.47, 0.49, 0, up);
    ball(s, 0.85, 0.44, 0.48, 0.42, 0.28, 0, up);
    const op = cyl(s, 0.42, 0.42, 0.04, -0.6, 0.8, 0, dark, 20); op.scale.set(1.35, 1, 0.9);
    for (let i = 0; i < 3; i++) box(s, 0.07, 0.05, 0.7, -0.02 + i * 0.2, 0.78 - i * 0.05, 0, sole);
    box(s, 1.3, 0.12, 0.02, -0.35, 0.42, 0.485, sole);
    box(s, 1.3, 0.12, 0.02, -0.35, 0.42, -0.485, sole);
    L.solid(x, 2.5, 0.8);
  },
  slipper(g, x, o, L) {
    const c = o.color || 0xff8fb1;
    const fuzz = M(c, { roughness: 1 });
    box(g, 2.2, 0.16, 0.95, x, 0.08, 0, M(0xdddddd));
    box(g, 1.2, 0.36, 0.92, x - 0.45, 0.34, 0, fuzz);
    ball(g, 0.75, 0.4, 0.48, x + 0.35, 0.18, 0, fuzz);
    ball(g, 0.2, 0.2, 0.2, x + 0.45, 0.52, 0, M(0xffffff, { roughness: 1 }));
    L.solid(x, 2.1, 0.55);
  },
  block(g, x, o, L) {
    const s = o.s || 1.2, y0 = o.y || 0;
    const ch = o.ch || pick(['A', 'B', 'C', 'W', 'X', 'Z']);
    const col = o.color || pick(['#e63946', '#2a9df4', '#43aa8b', '#f4a261', '#9b5de5']);
    const m = new THREE.MeshStandardMaterial({ map: TEX.letter(ch, col), roughness: 0.6 });
    const b = box(g, s, s, s, x, y0 + s / 2, 0, m);
    b.rotation.y = (rnd() - 0.5) * 0.25;
    L.solid(x, s, s, y0);
  },
  books(g, x, o, L) {
    const n = o.n || 2;
    for (let i = 0; i < n; i++) {
      const w = 1.95 + rnd() * 0.25, ox = (rnd() - 0.5) * 0.12;
      box(g, w, 0.38, 1.3, x + ox, 0.19 + i * 0.38, 0, M(pick([0xa83232, 0x2f5fa8, 0x3c8c4a, 0xc58a1b, 0x6c3c9c])));
      box(g, w - 0.1, 0.28, 1.32, x + ox + 0.04, 0.19 + i * 0.38, 0, M(0xf4ecd8));
    }
    L.solid(x, 2.0, n * 0.38);
  },
  ball(g, x, o, L) {
    const m = new THREE.MeshStandardMaterial({ map: TEX.ballStripes(), roughness: 0.35 });
    const b = add(g, new THREE.SphereGeometry(0.55, 28, 20), m, x, 0.55, 0);
    b.rotation.set(0.3, 0.4, 0.5);
    L.solid(x, 1.0, 1.08);
    L.spinners.push(b);
  },
  car(g, x, o, L) {
    const c = o.color || 0xe63946;
    box(g, 1.7, 0.4, 0.85, x, 0.4, 0, M(c, { roughness: 0.4 }));
    box(g, 0.9, 0.34, 0.75, x - 0.12, 0.76, 0, M(0x9fd8ff, { roughness: 0.15 }));
    box(g, 0.95, 0.06, 0.8, x - 0.12, 0.94, 0, M(c, { roughness: 0.4 }));
    for (const dx of [-0.55, 0.55]) for (const dz of [-0.45, 0.45]) {
      const w = cyl(g, 0.21, 0.21, 0.14, x + dx, 0.21, dz, M(0x222222), 16); w.rotation.x = Math.PI / 2;
    }
    ball(g, 0.07, 0.07, 0.07, x + 0.86, 0.45, 0.25, new THREE.MeshStandardMaterial({ color: 0xffffaa, emissive: 0xffee88, emissiveIntensity: 1 }));
    ball(g, 0.07, 0.07, 0.07, x + 0.86, 0.45, -0.25, new THREE.MeshStandardMaterial({ color: 0xffffaa, emissive: 0xffee88, emissiveIntensity: 1 }));
    L.solid(x, 1.7, 0.95);
  },
  lego(g, x, o, L) {
    const c = M(o.color || pick([0xe63946, 0xffd23f, 0x2a9df4, 0x43aa8b]), { roughness: 0.35 });
    box(g, 1.6, 0.6, 0.8, x, 0.3, 0, c);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) cyl(g, 0.13, 0.13, 0.14, x - 0.6 + i * 0.4, 0.67, -0.2 + j * 0.4, c, 14);
    L.solid(x, 1.6, 0.72);
  },
  present(g, x, o, L) {
    const w = o.w || 1.4, h = o.h || 1.0;
    const c = M(o.color || pick([0xd62839, 0x2a9d8f, 0x3a6ea5, 0xe9c46a]), { roughness: 0.6 });
    const r = M(o.ribbon || 0xffd166, { roughness: 0.4, metalness: 0.3 });
    box(g, w, h, 1.1, x, h / 2, 0, c);
    box(g, 0.18, h + 0.02, 1.12, x, h / 2, 0, r);
    box(g, w + 0.02, h + 0.02, 0.18, x, h / 2, 0, r);
    const b1 = add(g, new THREE.TorusGeometry(0.18, 0.06, 8, 16), r, x - 0.16, h + 0.12, 0); b1.rotation.z = 0.5;
    const b2 = add(g, new THREE.TorusGeometry(0.18, 0.06, 8, 16), r, x + 0.16, h + 0.12, 0); b2.rotation.z = -0.5;
    L.solid(x, w, h);
  },
  mug(g, x, o, L) {
    const c = M(o.color || 0xf5f5f5, { roughness: 0.3 });
    cyl(g, 0.6, 0.55, 1.3, x, 0.65, 0, c, 28);
    cyl(g, 0.605, 0.605, 0.22, x, 0.95, 0, M(0xe63946, { roughness: 0.3 }), 28);
    cyl(g, 0.52, 0.52, 0.02, x, 1.29, 0, M(0x4a2c1a, { roughness: 0.2 }), 24);
    add(g, new THREE.TorusGeometry(0.33, 0.08, 10, 20, Math.PI * 1.2), c, x + 0.6, 0.7, 0).rotation.z = -Math.PI * 0.6;
    L.solid(x, 1.15, 1.3);
  },
};

// =====================================================================
// Background props (furniture behind the play lane – everything is huge!)
// =====================================================================
const PROPS = {
  door(g, x, L) {
    const frame = M(0xe9e2d3), wood = M(0x8a5a35);
    box(g, 0.6, 16, 0.5, x - 3.3, 8, -2.85, frame);
    box(g, 0.6, 16, 0.5, x + 3.3, 8, -2.85, frame);
    box(g, 6, 16, 0.2, x, 8.35, -2.98, wood);
    box(g, 2.2, 5.5, 0.08, x - 1.4, 4.2, -2.85, M(0x75492a));
    box(g, 2.2, 5.5, 0.08, x + 1.4, 4.2, -2.85, M(0x75492a));
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.35),
      new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.05 }));
    strip.position.set(x, 0.17, -2.86); g.add(strip);
    const spill = new THREE.Mesh(new THREE.PlaneGeometry(7, 4.5),
      new THREE.MeshBasicMaterial({ color: 0xffd27a, alphaMap: TEX.fade(), transparent: true, opacity: 0, depthWrite: false }));
    spill.rotation.x = -Math.PI / 2; spill.position.set(x, 0.02, -0.6); g.add(spill);
    L.doors.push({ x, strip, spill });
  },
  sofa(g, x, L, col) {
    const fab = M(col || 0x7b3f61), fab2 = M(shade(col || 0x7b3f61, 1.15)), leg = M(0x3a2414);
    for (const dx of [-5.6, 5.6]) for (const dz of [-1.7, -2.7]) cyl(g, 0.28, 0.2, 1.3, x + dx, 0.65, dz, leg, 10);
    box(g, 12.6, 2.2, 1.9, x, 2.4, -2.15, fab);
    for (let i = -1; i <= 1; i++) box(g, 3.9, 1.0, 1.9, x + i * 4.05, 4.0, -2.1, fab2);
    box(g, 1.3, 4.6, 2.0, x - 6.8, 3.6, -2.1, fab);
    box(g, 1.3, 4.6, 2.0, x + 6.8, 3.6, -2.1, fab);
    box(g, 12.6, 6, 0.8, x, 6.5, -2.75, fab);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(13, 2.4), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.35, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.set(x, 0.012, -2.1); g.add(sh);
    // a lost sock under the sofa
    const sock = add(g, new THREE.CapsuleGeometry(0.35, 1.6, 6, 12), M(0xe63946, { roughness: 1 }), x + 2, 0.35, -2.2);
    sock.rotation.z = Math.PI / 2;
  },
  table(g, x) {
    const wood = M(0x6b4423);
    box(g, 0.8, 12, 0.8, x - 5, 6, -1.8, wood);
    box(g, 0.8, 12, 0.8, x + 5, 6, -1.8, wood);
    box(g, 10, 0.5, 0.4, x, 6.5, -1.8, wood);
  },
  plant(g, x) {
    cyl(g, 1.4, 1.05, 2.6, x, 1.3, -2.0, M(0xc0663a), 20);
    cyl(g, 1.5, 1.5, 0.35, x, 2.6, -2.0, M(0xa85530), 20);
    const leaf = M(0x2f7d32);
    for (let i = 0; i < 7; i++) {
      const a = -1.2 + i * 0.4;
      const l = ball(g, 0.45, 2.4, 0.2, x + Math.sin(a) * 1.5, 4.5 + Math.cos(a) * 1.2, -2.0 + (i % 2) * 0.3, leaf);
      l.rotation.z = -a * 0.8;
    }
  },
  radiator(g, x) {
    const wm = M(0xf3f3f3, { roughness: 0.5 });
    for (let i = 0; i < 11; i++) box(g, 0.42, 4.4, 0.55, x - 2.75 + i * 0.55, 3.6, -2.7, wm);
    box(g, 6.2, 0.3, 0.3, x, 1.55, -2.7, wm);
    box(g, 6.2, 0.3, 0.3, x, 5.7, -2.7, wm);
    cyl(g, 0.15, 0.15, 1.4, x - 2.9, 0.7, -2.7, M(0xcccccc));
  },
  cabinets(g, x, L, w) {
    w = w || 16;
    box(g, w, 0.9, 0.3, x, 0.45, -2.2, M(0x2b2b2b));
    box(g, w, 8, 1.6, x, 4.9, -2.25, M(0xf0e6d2));
    for (let i = 0; i <= Math.floor(w / 4); i++) box(g, 0.08, 8, 0.05, x - w / 2 + i * 4, 4.9, -1.43, M(0xb8ad98));
    for (let i = 0; i < Math.floor(w / 4); i++) box(g, 1.4, 0.25, 0.2, x - w / 2 + 2 + i * 4, 7.6, -1.35, M(0x888888, { metalness: 0.6, roughness: 0.3 }));
  },
  fridge(g, x) {
    box(g, 6.5, 16, 2.0, x, 8.2, -2.0, M(0xf7f7f7, { roughness: 0.3 }));
    box(g, 6.0, 0.7, 0.1, x, 0.55, -0.98, M(0x333333));
    for (let i = 0; i < 6; i++) box(g, 5.6, 0.06, 0.05, x, 0.35 + i * 0.08, -0.92, M(0x555555));
    box(g, 0.4, 3, 0.3, x + 2.6, 8, -0.85, M(0xcccccc, { metalness: 0.6 }));
  },
  bed(g, x) {
    const wood = M(0xb07a4a);
    for (const dx of [-6.3, 6.3]) cyl(g, 0.4, 0.35, 2.6, x + dx, 1.3, -1.8, wood, 12);
    box(g, 12.4, 2.4, 1.6, x, 1.4, -2.4, M(0x0c0c12));
    box(g, 13.2, 1.0, 2.0, x, 3.0, -2.1, wood);
    const bl = new THREE.Mesh(new THREE.BoxGeometry(13.6, 5.5, 0.2), new THREE.MeshStandardMaterial({ map: TEX.blanket(), roughness: 1 }));
    bl.position.set(x, 5.7, -1.05); g.add(bl);
    box(g, 13.7, 0.3, 0.3, x, 3.05, -1.0, M(0xffe28a, { roughness: 1 }));
  },
  toybox(g, x) {
    const t = new THREE.MeshStandardMaterial({ map: TEX.wall('stars', '#e76f51', '#ffd166'), roughness: 0.8 });
    const tb = box(g, 4.2, 3, 2, x, 1.5, -2.0, t);
    tb.material.map.repeat.set(1, 1);
    box(g, 4.4, 0.35, 2.1, x, 3.2, -2.0, M(0xf4a261));
    const teddy = new THREE.Group(); teddy.position.set(x + 1, 3.4, -2.1); g.add(teddy);
    const fur = M(0xa0703c, { roughness: 1 });
    ball(teddy, 0.9, 0.75, 0.7, 0, 0.6, 0, fur);
    ball(teddy, 0.35, 0.35, 0.3, -0.6, 1.25, 0, fur);
    ball(teddy, 0.35, 0.35, 0.3, 0.6, 1.25, 0, fur);
    ball(teddy, 0.35, 0.25, 0.25, 0, 0.45, 0.6, M(0xe0c09a));
    ball(teddy, 0.09, 0.09, 0.05, -0.3, 0.85, 0.62, M(0x111111));
    ball(teddy, 0.09, 0.09, 0.05, 0.3, 0.85, 0.62, M(0x111111));
  },
  shelf(g, x) {
    const wood = M(0x9c6b3f);
    box(g, 0.35, 12, 1.8, x - 3.6, 6, -2.2, wood);
    box(g, 0.35, 12, 1.8, x + 3.6, 6, -2.2, wood);
    box(g, 7.2, 12, 0.2, x, 6, -3.0, M(0x7a5230));
    for (const y of [0.3, 3.6, 7.0]) box(g, 7.2, 0.35, 1.8, x, y, -2.2, wood);
    for (const y of [0.48, 3.78]) {
      let bx = x - 3.25;
      while (bx < x + 3.0) {
        const bw = 0.35 + rnd() * 0.35, bh = 2.0 + rnd() * 0.9;
        box(g, bw, bh, 1.3, bx + bw / 2, y + bh / 2, -2.2, M(pick([0xa83232, 0x2f5fa8, 0x3c8c4a, 0xc58a1b, 0x6c3c9c, 0xe9c46a])));
        bx += bw + 0.04;
      }
    }
  },
  tree(g, x, L) {
    cyl(g, 1.7, 2.0, 1.5, x, 0.75, -2.0, M(0xb3202a), 20).scale.z = 0.5;
    cyl(g, 0.5, 0.5, 2.5, x, 2.5, -2.0, M(0x5a3a22), 10);
    const green = M(0x1f6b3a);
    const cones = [[5.2, 5, 5.8], [4.2, 4.4, 8.9], [3.2, 4, 11.6]];
    for (const [r, h, y] of cones) {
      const c = add(g, new THREE.ConeGeometry(r, h, 11), green, x, y, -2.0);
      c.scale.z = 0.38;   // flattened so it stays behind the lane
    }
    const lightMats = [0xff4040, 0xffd040, 0x40a0ff, 0x60ff80].map(c => new THREE.MeshBasicMaterial({ color: c }));
    for (let i = 0; i < 46; i++) {
      const t = i / 46, y = 3.6 + t * 9.5;
      const rMax = y < 8 ? 5.2 * (1 - (y - 3.3) / 5) : y < 11 ? 4.2 * (1 - (y - 6.7) / 4.4) : 3.2 * (1 - (y - 9.6) / 4);
      const a = i * 2.4;
      const xx = x + Math.cos(a) * rMax * 0.9;
      add(g, new THREE.SphereGeometry(0.13, 8, 6), lightMats[i % 4], xx, y, -2.0 + 0.38 * Math.abs(Math.sin(a)) * rMax * 0.9 + 0.1);
    }
    for (let i = 0; i < 12; i++) {
      const y = 4 + rnd() * 7, rr = (y < 8 ? 5.2 * (1 - (y - 3.3) / 5) : 3.4 * (1 - (y - 7) / 6)) * 0.8;
      const xx = x + (rnd() * 2 - 1) * rr;
      add(g, new THREE.SphereGeometry(0.35, 14, 10), M(pick([0xd62839, 0xffd166, 0x5aa9ff, 0xe0e0e0]), { roughness: 0.15, metalness: 0.5 }), xx, y, -1.75);
    }
    L.treeLights = lightMats;
    L.glows.push({ x, y: 5, z: -0.8, color: 0xffb070, flicker: 0.25, base: 1.4 });
  },
  fireplace(g, x, L) {
    const stone = M(0x8d8178, { roughness: 1 });
    box(g, 9, 8, 1.2, x, 4, -2.6, stone);
    box(g, 5, 4, 0.6, x, 2, -1.95, M(0x0d0806));
    box(g, 10, 0.4, 2.2, x, 0.2, -2.0, M(0x6b625c));
    box(g, 10, 0.5, 1.8, x, 8.2, -2.2, M(0x5a3a22));
    for (const dz of [0, 1]) {
      const lg = cyl(g, 0.3, 0.3, 3, x, 0.75 + dz * 0.45, -2.0, M(0x4a2c1a), 10);
      lg.rotation.z = Math.PI / 2; lg.rotation.y = dz ? 0.3 : -0.2;
    }
    const flames = [];
    for (let i = 0; i < 4; i++) {
      const fm = new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffb030 : 0xff6020, transparent: true, opacity: 0.9 });
      const f = add(g, new THREE.ConeGeometry(0.4, 1.6, 8), fm, x - 1.1 + i * 0.75, 1.9, -1.8);
      flames.push(f);
    }
    L.flames = flames;
    L.glows.push({ x, y: 2.5, z: -0.5, color: 0xff7a30, flicker: 0.6, base: 2.0 });
  },
  bathtub(g, x) {
    const white = M(0xf8f8f8, { roughness: 0.25 });
    box(g, 12, 4.6, 2.0, x, 3.1, -2.1, white);
    box(g, 12.4, 0.45, 2.2, x, 5.5, -2.1, white);
    for (const dx of [-5.4, 5.4]) ball(g, 0.45, 0.5, 0.45, x + dx, 0.5, -1.5, M(0xffd166, { metalness: 0.6, roughness: 0.3 }));
    const yel = M(0xffd60a, { roughness: 0.4 });       // rubber duck on the rim
    ball(g, 0.8, 0.55, 0.6, x + 3, 6.25, -1.8, yel);
    ball(g, 0.45, 0.45, 0.42, x + 3.55, 7.0, -1.8, yel);
    ball(g, 0.32, 0.12, 0.22, x + 4.05, 6.95, -1.8, M(0xff8a00));
    ball(g, 0.07, 0.07, 0.07, x + 3.8, 7.15, -1.42, M(0x111111));
  },
  moon(g, x) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 5.5),
      new THREE.MeshBasicMaterial({ color: 0x9fb8ff, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.rotation.x = -Math.PI / 2; m.rotation.z = 0.5; m.position.set(x, 0.015, -0.4);
    g.add(m);
    return m;
  },
  home(g, x) {
    // the Wichtel's own little door in the baseboard
    const d = new THREE.Group(); d.position.set(x, 0, -2.66); g.add(d);
    box(d, 1.2, 1.3, 0.1, 0, 0.65, 0, M(0x7a3b1e));
    const top = add(d, new THREE.CylinderGeometry(0.6, 0.6, 0.1, 20, 1, false, 0, Math.PI), M(0x7a3b1e), 0, 1.3, 0);
    top.rotation.x = Math.PI / 2; top.rotation.y = Math.PI / 2;
    add(d, new THREE.CircleGeometry(0.2, 16), new THREE.MeshBasicMaterial({ color: 0xffd27a }), 0, 1.25, 0.06);
    ball(d, 0.07, 0.07, 0.07, 0.4, 0.6, 0.08, M(0xffd166, { metalness: 0.7, roughness: 0.3 }));
    box(d, 1.6, 0.12, 0.4, 0, 0.06, 0.15, M(0x6b8e23));
  },
};

// =====================================================================
// Levels
// =====================================================================
// bears: ['r', x, n, y] row  | ['a', x, n] arc (jump over) | ['p', x, y] single
const THEMES = {
  hall:    { wall: ['stripes', '#33466e', '#3b5180'], floor: ['planks', '#8a5a30'], base: 0xe0d8c8 },
  living:  { wall: ['dots', '#4a3b5e', '#5d4b75'], floor: ['planks', '#a0703f'], base: 0xe8e0d0, sofa: 0x7b3f61 },
  kitchen: { wall: ['tiles', '#d9e2e6', '#b9c6cc'], floor: ['tiles', '#e8e2d4', '#7d8a96'], base: 0x9aa5ad },
  kids:    { wall: ['stars', '#3a5f8a', '#ffe28a'], floor: ['carpet', '#4f9a6f'], base: 0xf1ead8 },
  xmas:    { wall: ['xmas', '#7a2230', '#8c2a3a'], floor: ['planks', '#9a6638'], base: 0xf3e9d6, sofa: 0x2d6a4f },
  bath:    { wall: ['tiles', '#bfe3ef', '#9fcfe0'], floor: ['tiles', '#f4f4f4', '#9fd3e6'], base: 0xe8f4f8 },
  study:   { wall: ['stripes', '#2f5d50', '#376b5d'], floor: ['planks', '#6e4524'], base: 0xe0d8c8 },
  attic:   { wall: ['wood', '#6a4a2e', '#4a311e'], floor: ['planks', '#5e3b1f'], base: 0x4a311e },
  play:    { wall: ['dots', '#5b3d7a', '#6d4a91'], floor: ['carpet', '#c0567a'], base: 0xf1ead8 },
  // world 3: thick walls to dig through
  cellar:  { wall: ['bricks', '#3d3f4f', '#3d3f4f'], floor: ['tiles', '#7d838c', '#5f656e'], base: 0x55585f,
             dig: ['brick', [0x9c4a3a, 0xa85a44, 0x8a4030, 0xb46a52]], back: 0x24140e },
  store:   { wall: ['wood', '#5a4630', '#43341f'], floor: ['planks', '#7a5530'], base: 0x4a3620,
             dig: ['plain', [0xc89a5e, 0xb8874c, 0xd4a86a, 0xbf9050]], back: 0x3a2814 },
  stairs:  { wall: ['stripes', '#3f4a6e', '#48557d'], floor: ['planks', '#8a5a30'], base: 0xe0d8c8,
             dig: ['brick', [0xd8cdb8, 0xc9bca2, 0xe2d8c6, 0xcfc2aa]], back: 0x3a3226 },
  garage:  { wall: ['tiles', '#5b636b', '#4b525a'], floor: ['tiles', '#8d9299', '#767b82'], base: 0x60666d,
             dig: ['brick', [0x8f9499, 0xa0a5aa, 0x7f8489, 0x979ca1]], back: 0x1f2226 },
  throne:  { wall: ['xmas', '#4a2a6e', '#5a347f'], floor: ['carpet', '#8c1c3c'], base: 0xf2c94c,
             dig: ['plain', [0xf2a7c3, 0xa7d8f2, 0xf2e1a7, 0xc7a7f2, 0xa7f2c4]], back: 0x2a1840 },
};
// bears: ['r', x, n, y] row | ['a', x, n] arc (jump over) | ['p', x, y] single
// Levels 6-10 ("super"): every hole that is 4.5 or wider gets swinging ropes automatically.
const LEVELS = [
  { theme: 'hall', len: 44, warn: 2.4,
    holes: [[22, 1.6]],
    items: [['shoe', 8, { color: 0x2f6fd6 }], ['shoe', 15, { color: 0xe63946, flip: 1 }], ['books', 29, { n: 2 }], ['slipper', 36]],
    bears: [['r', 2, 3], ['a', 8, 3], ['r', 11.4, 2], ['a', 15, 3], ['r', 18.3, 2], ['a', 22, 3], ['r', 25, 2], ['p', 28.6, 1.3], ['p', 29.4, 1.3], ['a', 36, 3], ['r', 39.2, 3]],
    props: [['door', 5], ['radiator', 17], ['moon', 12], ['shelf', 31], ['moon', 38]],
    lights: [] },
  { theme: 'living', len: 50, warn: 2.4,
    holes: [[17, 1.8], [36, 2.0]],
    items: [['ball', 7], ['books', 12, { n: 3 }], ['block', 27], ['slipper', 31], ['shoe', 44, { color: 0x3aa655 }]],
    bears: [['r', 2, 3], ['a', 7, 3], ['p', 11.6, 1.7], ['p', 12.4, 1.7], ['a', 17, 3], ['r', 20, 4], ['p', 27, 1.8], ['a', 31, 3], ['a', 36, 4], ['r', 39, 2], ['a', 44, 3], ['r', 47, 2]],
    props: [['plant', 2], ['sofa', 10], ['door', 23], ['moon', 30], ['table', 41]],
    lights: [21] },
  { theme: 'kitchen', len: 54, warn: 2.3,
    holes: [[11, 1.8], [27, 2.0], [42, 2.2]],
    items: [['mug', 6], ['books', 17, { n: 2 }], ['books', 19.1, { n: 4 }], ['lego', 33], ['mug', 37, { color: 0xffd23f }], ['block', 48]],
    bears: [['r', 2, 3], ['a', 6, 3], ['a', 11, 3], ['r', 13.8, 2], ['p', 17, 1.3], ['p', 19.1, 2.1], ['p', 19.1, 2.8], ['r', 22.5, 3], ['a', 27, 4], ['r', 30, 2], ['a', 33, 3], ['a', 37, 3], ['a', 42, 4], ['r', 45, 2], ['a', 48, 3], ['r', 51, 2]],
    props: [['cabinets', 9, 18], ['fridge', 23], ['door', 32], ['moon', 30], ['cabinets', 46, 14]],
    lights: [14.5, 35] },
  { theme: 'kids', len: 58, warn: 2.2,
    holes: [[13, 2.0], [30, 2.0], [46, 2.2]],
    items: [['block', 6, { ch: 'A' }], ['block', 20, { ch: 'B', color: '#2a9df4' }], ['block', 21.25, { ch: 'C', color: '#43aa8b' }], ['block', 21.25, { ch: 'D', y: 1.2, color: '#e63946' }],
      ['lego', 26], ['car', 36], ['ball', 40], ['lego', 52, { color: 0xffd23f }]],
    bears: [['r', 2, 3], ['a', 6, 3], ['r', 9, 2], ['a', 13, 3], ['r', 16, 2], ['p', 20, 1.8], ['p', 21.25, 3.0], ['p', 21.25, 3.6], ['a', 26, 3], ['a', 30, 4], ['r', 33, 2], ['a', 36, 3], ['a', 40, 3], ['a', 46, 4], ['r', 49, 2], ['a', 52, 3], ['r', 55, 2]],
    props: [['bed', 8], ['moon', 16], ['toybox', 24], ['shelf', 35], ['door', 44], ['moon', 52]],
    lights: [10, 24, 42.5] },
  // Christmas room: ends with climbing the big tree – the diamond is the star on top
  { theme: 'xmas', len: 76, warn: 2.0,
    holes: [[12, 2.0], [27, 2.2], [44, 2.2], [54, 1.8]],
    items: [['present', 6, { w: 1.4, h: 1.0 }], ['present', 17.5, { w: 1.6, h: 0.9, color: 0x2a9d8f }], ['present', 19.3, { w: 1.4, h: 1.7, color: 0xd62839 }],
      ['slipper', 32, { color: 0xb5651d }], ['ball', 37], ['present', 49, { w: 1.6, h: 1.2, color: 0x3a6ea5 }], ['shoe', 58.5, { color: 0x6c3c9c }]],
    bears: [['r', 2, 3], ['a', 6, 3], ['r', 9, 2], ['a', 12, 3], ['r', 14.5, 2], ['p', 17.5, 1.5], ['p', 19.3, 2.3], ['p', 19.3, 3.0], ['p', 20.8, 2.6], ['r', 23, 2], ['a', 27, 4], ['r', 29.5, 2], ['a', 32, 3], ['a', 37, 3], ['r', 40, 2], ['a', 44, 4], ['a', 49, 3], ['a', 54, 3], ['a', 58.5, 3], ['r', 62, 2]],
    props: [['moon', 6], ['plant', 16], ['door', 30], ['fireplace', 40], ['sofa', 52, null, 0x2d6a4f]],
    lights: [9, 23, 39.5, 51],
    climbTree: { x: 69, every: 6.5 }, gem: [69, 10.3] },

  // ---------- Super-Wichtel: swing on the ropes! ----------
  { theme: 'bath', len: 50, warn: 2.4, super: true,
    holes: [[12, 5], [26, 5.5], [40, 7]],
    items: [['mug', 19, { color: 0x9fd3e6 }], ['slipper', 33]],
    bears: [['r', 2, 4], ['r', 15.3, 3], ['a', 19, 3], ['r', 29.6, 2], ['a', 33, 3], ['r', 44.5, 3]],
    props: [['cabinets', 3, 10], ['radiator', 19], ['door', 31], ['bathtub', 44]],
    lights: [17.5, 31] },
  { theme: 'study', len: 58, warn: 2.3, super: true,
    holes: [[10, 5], [21.5, 6], [35, 6.5], [49, 8]],
    items: [['books', 27.5, { n: 2 }], ['lego', 41]],
    bears: [['r', 2, 4], ['r', 13.6, 3], ['a', 27.5, 3], ['r', 39.2, 2], ['a', 41, 3], ['r', 54, 3]],
    props: [['shelf', 3], ['table', 21], ['plant', 31], ['door', 41], ['shelf', 55]],
    lights: [15, 29.5, 40.5] },
  { theme: 'attic', len: 60, warn: 2.2, super: true,
    holes: [[11, 5.5], [23.5, 7], [37, 4.6], [50, 8]],
    items: [['books', 17, { n: 3 }], ['ball', 31], ['car', 42.5]],
    bears: [['r', 2, 4], ['a', 17, 3], ['r', 28, 2], ['a', 31, 3], ['a', 42.5, 3], ['r', 55, 3]],
    props: [['toybox', 3], ['moon', 16], ['shelf', 30], ['door', 42], ['moon', 57]],
    lights: [15.5, 33, 41] },
  { theme: 'play', len: 65, warn: 2.1, super: true,
    holes: [[10, 6], [23, 7.5], [35.5, 5], [48.5, 8], [59, 2]],
    items: [['block', 16, { ch: 'S', color: '#e63946' }], ['car', 30, { color: 0x2a9df4 }], ['ball', 55]],
    bears: [['r', 2, 4], ['a', 16, 3], ['a', 30, 3], ['r', 39.5, 3], ['a', 55, 3], ['a', 59, 3], ['r', 61.5, 3]],
    props: [['bed', 6], ['toybox', 21], ['shelf', 33], ['door', 46], ['moon', 62]],
    lights: [14.5, 28.5, 41, 54] },
  { theme: 'xmas', len: 70, warn: 2.0, super: true,
    holes: [[10, 6], [22.5, 7], [35.5, 5], [48, 8], [61.5, 7.5]],
    items: [['present', 15.5, { w: 1.4, h: 1.0 }], ['slipper', 29.5, { color: 0xb5651d }], ['present', 54.5, { w: 1.2, h: 0.9, color: 0x3a6ea5 }], ['shoe', 67.5, { color: 0x6c3c9c }]],
    bears: [['r', 2, 4], ['a', 15.5, 3], ['a', 29.5, 3], ['r', 39.5, 3], ['a', 54.5, 3], ['a', 67.5, 3]],
    props: [['moon', 4], ['tree', 22], ['door', 35], ['fireplace', 46], ['sofa', 64, null, 0x2d6a4f]],
    lights: [15, 28, 40.5, 53] },

  // ---------- Wichtel-König: roll up into a golden ball and dig! ----------
  // dig.rooms are air pockets in a thick wall/floor block (x0, x1, y0, y1); dig.pipes can't be dug.
  // lights can also be rooms [x0, x1, y0, y1]: the grown-up comes when you are inside.
  { theme: 'cellar', len: 44, warn: 2.4, super: true,
    dig: { top: 10, rooms: [[-4.5, 8, 0, 4.5], [11, 19, 0, 4.5], [23, 32, 3, 7.5], [23, 32, 0, 1.5], [35, 49.5, 3, 7.5]], pipes: [] },
    holes: [], items: [],
    bears: [['r', 2, 4], ['p', 9, 0.5], ['p', 10, 0.5], ['r', 12, 3], ['r', 15.5, 3], ['p', 20.5, 1.5], ['p', 20.5, 2.5], ['p', 20.5, 3.5],
      ['r', 25, 4, 3.5], ['r', 26, 3, 0.5], ['p', 33.5, 3.5], ['r', 37, 3, 3.5]],
    props: [['door', 15]], upZones: [[18.5, 23.5, 0, 3.2]],
    lights: [[11, 19, 0, 4.5], [24, 32, 3, 7.5]], gem: [43, 4] },
  { theme: 'store', len: 52, warn: 2.3, super: true,
    dig: { top: 10, rooms: [[-4.5, 7, 0, 4.5], [11, 21, 2.5, 7], [11, 21, 0, 1.5], [25, 34, 0, 4.5], [38, 48, 4, 8.5], [38, 48, 0, 1.5], [51, 57.5, 4, 8.5]],
      pipes: [[7.5, 10.5, 1, 1.5], [22.5, 23.5, 3, 10], [34.5, 37.5, 2, 2.5]] },
    holes: [], items: [['lego', 29]],
    bears: [['r', 2, 4], ['p', 8.5, 0.5], ['p', 9.5, 0.5], ['r', 13, 4, 0.5], ['r', 14, 4, 3], ['p', 22, 1], ['p', 24, 1],
      ['r', 26.5, 2], ['a', 29, 3], ['r', 31.5, 2], ['r', 40, 4, 0.5], ['r', 41, 4, 4.5], ['p', 49.5, 4.5], ['r', 52, 2, 4.5]],
    props: [['door', 30.5]], upZones: [[11, 21, 0, 2.6], [38, 48, 0, 4.1]],
    lights: [[11, 21, 2.5, 7], [25, 34, 0, 4.5], [38, 48, 4, 8.5]], gem: [55, 5] },
  { theme: 'stairs', len: 32, warn: 2.3, super: true,
    dig: { top: 20, rooms: [[-4.5, 10, 0, 4.5], [13, 24, 0, 4.5], [14, 26, 6, 10.5], [2, 12, 8, 12.5], [3, 26, 14.5, 19]], pipes: [] },
    holes: [], items: [],
    bears: [['r', 2, 5], ['p', 10.5, 0.5], ['p', 11.5, 2.5], ['p', 11.5, 3.5], ['p', 11.5, 4.5], ['r', 15, 6], ['r', 16, 5, 6.5], ['r', 4, 6, 8.5],
      ['p', 27.5, 9.5], ['p', 27.5, 11], ['p', 27.5, 12.5], ['r', 8, 8, 15]],
    props: [['door', 18]], upZones: [[9.5, 13.5, 0, 6.1], [25.5, 31, 6, 14.6]],
    lights: [[13, 24, 0, 4.5], [14, 26, 6, 10.5], [3, 26, 14.5, 19]], gem: [22, 15.5] },
  { theme: 'garage', len: 58, warn: 2.2, super: true,
    dig: { top: 10, rooms: [[-4.5, 9, 0, 4.5], [12, 24, 3, 7.5], [26, 36, 0, 4.5], [40, 50, 4, 8.5], [40, 50, 0, 1.5], [52, 63.5, 0, 6]],
      pipes: [[37.5, 38, 0, 3.5]] },
    holes: [[31, 1.6]], items: [],
    bears: [['r', 2, 5], ['p', 10, 0.5], ['p', 11, 0.5], ['r', 14, 6, 3.5], ['r', 27, 3], ['a', 31, 3], ['r', 33.5, 2],
      ['p', 37, 1.5], ['p', 37, 2.5], ['p', 38.5, 4.5], ['r', 42, 4, 4.5], ['r', 42, 4, 0.5], ['p', 51, 4.5], ['r', 53.5, 3]],
    props: [['door', 6], ['door', 55]], upZones: [[36, 40, 0, 4]],
    lights: [[12, 24, 3, 7.5], [26, 36, 0, 4.5], [40, 50, 4, 8.5], [52, 58, 0, 6]], gem: [57, 1] },
  { theme: 'throne', len: 50, warn: 2.1, super: true,
    dig: { top: 17, rooms: [[-4.5, 8, 0, 4.5], [12, 22, 2, 6.5], [12, 22, 0, 1.5], [24, 34, 5, 9.5], [26, 40, 11, 15.5], [43, 55.5, 8, 13]],
      pipes: [[9.5, 10.5, 2.5, 4.5], [36, 40, 9.5, 10]] },
    holes: [], items: [],
    bears: [['r', 2, 5], ['p', 9, 0.5], ['r', 13, 4, 0.5], ['r', 14, 5, 2.5], ['p', 23, 3], ['p', 23, 4], ['r', 25.5, 5, 5.5],
      ['p', 35, 7], ['p', 35, 8.5], ['r', 28, 8, 11.5], ['p', 41.5, 11.5], ['r', 44.5, 3, 8.5]],
    props: [['door', 4]], upZones: [[12, 22, 0, 2.1], [22, 24.5, 2, 5.1], [33.5, 36, 5, 11.1]],
    lights: [[12, 22, 2, 6.5], [24, 34, 5, 9.5], [26, 40, 11, 15.5], [43, 55, 8, 13]], gem: [50, 9.2], throne: true },
  // ---------- Schlittenkönig: down the snowy garden on the sledge! ----------
  // see "World 4" below for the track pieces and items
  { theme: 'snow', len: 136, warn: 2.4,
    track: [['f', 8], ['s', 20, 3], ['f', 10], ['s', 24, 4], ['f', 12], ['s', 22, 4], ['f', 14], ['s', 20, 3], ['f', 16]],
    items: [['ball', 14], ['fence', 25], ['ball', 42], ['flag', 50], ['stump', 58], ['fence', 78], ['flag', 88], ['ball', 95], ['fence', 112]],
    bears: [['r', 2, 3], ['a', 14, 3], ['a', 25, 3], ['r', 31, 4], ['a', 42, 3], ['a', 58, 3], ['r', 67, 4], ['a', 78, 3], ['a', 95, 3], ['r', 103, 3], ['a', 112, 3], ['r', 123, 4]],
    snowmen: [[36, -8, 0.9], [106, -10, 1.0]], lights: [] },
  { theme: 'snow', len: 164, warn: 2.4,
    track: [['f', 8], ['s', 20, 3], ['f', 12], ['s', 22, 4], ['f', 14], ['i', 16, 3], ['f', 10], ['s', 22, 4], ['f', 16], ['s', 20, 3], ['f', 14]],
    items: [['sock', 12], ['ball', 26], ['sock', 42], ['flag', 50], ['stump', 60], ['fence', 90], ['sock', 104], ['flag', 110], ['ball', 140], ['sock', 148], ['stump', 158]],
    bears: [['r', 2, 3], ['r', 11, 2], ['a', 26, 3], ['r', 41, 2], ['a', 60, 3], ['r', 70, 10], ['a', 90, 3], ['r', 103, 2], ['r', 114, 3], ['a', 140, 3], ['r', 147, 2], ['a', 158, 3]],
    snowmen: [[64, -9, 1.0]], lights: [120] },
  { theme: 'snow', len: 175, warn: 2.4,
    track: [['f', 8], ['s', 22, 4], ['f', 10], ['s', 18, 4], ['r', 2.4, 1.1], ['g', 4, 2.2], ['f', 12], ['s', 20, 4], ['f', 12], ['s', 20, 4], ['r', 2.4, 1.1], ['g', 4.5, 2.2], ['f', 14], ['s', 22, 4], ['f', 14]],
    items: [['ball', 14], ['fence', 28], ['stump', 40], ['flag', 62], ['ball', 76], ['branch', 84], ['flag', 104], ['stump', 110], ['flag', 132], ['ball', 150], ['fence', 168]],
    bears: [['r', 2, 3], ['a', 14, 3], ['a', 28, 3], ['a', 40, 3], ['a', 54.4, 4], ['r', 60, 2], ['a', 76, 3], ['r', 83, 2], ['r', 90, 3], ['a', 110, 3], ['a', 125, 4], ['r', 134, 3], ['a', 150, 3], ['r', 156, 3], ['a', 168, 3]],
    snowmen: [[20, -9, 1.0], [98, -8, 0.8]], lights: [92, 137] },
  { theme: 'snow', len: 192, warn: 2.3, forest: true, road: 152,
    track: [['f', 8], ['s', 20, 3], ['f', 10], ['s', 22, 4], ['f', 12], ['i', 14, 3], ['f', 12], ['s', 20, 4], ['f', 14], ['s', 22, 4], ['f', 16], ['s', 18, 3], ['f', 14]],
    items: [['stump', 12], ['branch', 25], ['ball', 40], ['branch', 47], ['flag', 56], ['stump', 84], ['branch', 96], ['flag', 104], ['ball', 130], ['branch', 138], ['flag', 144],
      ['stump', 168], ['branch', 176], ['ball', 186]],
    bears: [['r', 2, 3], ['a', 12, 3], ['r', 24, 2], ['a', 40, 3], ['r', 46, 2], ['r', 66, 9], ['a', 84, 3], ['r', 95, 2], ['r', 112, 3], ['a', 130, 3], ['r', 137, 2], ['r', 156, 3], ['a', 168, 3], ['r', 175, 2], ['a', 186, 3]],
    lights: [116, { x: 152, car: true }] },
  // the big ride home: the diamond lies under the Christmas tree in front of the house
  { theme: 'snow', len: 300, warn: 2.2, finale: true,
    track: [['f', 8], ['s', 22, 4], ['f', 10], ['s', 20, 4], ['f', 12], ['i', 16, 3], ['f', 10], ['s', 18, 4], ['r', 2.4, 1.1], ['g', 4, 2.2], ['f', 14], ['s', 22, 4], ['f', 12], ['s', 20, 4],
      ['f', 16], ['s', 22, 4], ['f', 12], ['s', 20, 3], ['f', 16], ['s', 18, 3], ['f', 22]],
    items: [['ball', 12], ['sock', 24], ['fence', 38], ['branch', 46], ['flag', 58], ['stump', 96], ['flag', 118], ['sock', 124], ['ball', 136], ['fence', 144], ['flag', 160],
      ['branch', 170], ['stump', 178], ['flag', 188], ['ball', 192], ['sock', 204], ['fence', 212], ['flag', 236], ['stump', 244], ['branch', 256], ['ball', 262], ['fence', 276]],
    bears: [['r', 2, 3], ['a', 12, 3], ['r', 23, 2], ['a', 38, 3], ['r', 45, 2], ['r', 66, 10], ['a', 96, 3], ['a', 112.4, 4], ['r', 123, 2], ['a', 136, 3], ['a', 144, 3], ['r', 156, 3],
      ['r', 169, 2], ['a', 178, 3], ['a', 192, 3], ['r', 203, 2], ['a', 212, 3], ['r', 228, 3], ['a', 244, 3], ['r', 255, 2], ['a', 262, 3], ['a', 276, 3], ['r', 288, 6]],
    snowmen: [[30, -9, 1.0], [140, -10, 1.1], [250, -8, 0.9]], lights: [83, 153, 224] },
];
const SWING_Y = 7.0, SWING_R = 4.2;

let L = null;              // current level runtime data
const levelGroup = new THREE.Group(); scene.add(levelGroup);
let levelIdx = 0;

function disposeGroup(g) {
  g.traverse(o => { if (o.geometry && o.geometry !== UNIT_SPHERE) o.geometry.dispose(); });
  while (g.children.length) g.remove(g.children[0]);
}

// The big Christmas tree you have to climb (branches are platforms you can jump up through)
function buildClimbTree(g, x, L) {
  const needles = new THREE.MeshStandardMaterial({ map: TEX.needles(), roughness: 0.9 });
  const dark = M(0x1d5c33);
  const stand = cyl(g, 1.3, 1.6, 1.2, x, 0.6, -1.6, M(0xb3202a), 20); stand.scale.z = 0.55;
  cyl(g, 0.45, 0.55, 11, x, 5.5, -1.6, M(0x5a3a22), 10);
  const lightMats = [0xff4040, 0xffd040, 0x40a0ff, 0x60ff80].map(c => new THREE.MeshBasicMaterial({ color: c }));
  const offs = [0, 0.7, -0.6, 0.5, -0.4, 0];
  for (let k = 0; k < 6; k++) {
    const y = 1.7 + 1.5 * k, w = 7.6 - 1.1 * k, cx = x + offs[k];
    const cone = add(g, new THREE.ConeGeometry(w / 2 + 0.9, 2.8, 12), dark, x, y + 0.25, -1.9);
    cone.scale.z = 0.35;
    box(g, w, 0.32, 1.1, cx, y - 0.16, 0, needles);
    for (const s of [-1, 1]) {
      const tip = add(g, new THREE.ConeGeometry(0.3, 0.8, 8), needles, cx + s * (w / 2 + 0.3), y - 0.2, 0);
      tip.rotation.z = -s * Math.PI / 2 * 0.8;
    }
    const n = Math.max(3, Math.floor(w * 1.4));
    for (let j = 0; j < n; j++) add(g, new THREE.SphereGeometry(0.09, 8, 6), lightMats[(j + k) % 4], cx - w / 2 + 0.3 + j * (w - 0.6) / (n - 1), y - 0.3, 0.58);
    if (k < 5) ball(g, 0.22, 0.22, 0.22, cx + (k % 2 ? -1 : 1) * w * 0.28, y - 0.62, 0.3, M(pick([0xd62839, 0xffd166, 0x5aa9ff, 0xe0e0e0]), { roughness: 0.15, metalness: 0.5 }));
    L.platforms.push({ x0: cx - w / 2, x1: cx + w / 2, y });
    if (k < 5) L.treeSpots.push([cx + (k % 2 ? 0.9 : -0.9) * Math.min(1, w / 4), y + 0.55]);
  }
  const top = add(g, new THREE.ConeGeometry(1.0, 1.6, 10), dark, x, 10.0, -1.9); top.scale.z = 0.4;
  L.treeLights = lightMats;
  L.glows.push({ x, y: 4, z: 1.5, color: 0xffb070, flicker: 0.25, base: 1.2 });
}

// a candy-striped rope with a golden ring – only Super-Wichtel is strong enough to hang on it
function addSwing(g, ax, ay, r, L) {
  const pivot = new THREE.Group(); pivot.position.set(ax, ay, 0); g.add(pivot);
  const tex = TEX.candy().clone(); tex.needsUpdate = true; tex.repeat.set(1, r * 2);
  cyl(pivot, 0.045, 0.045, r, 0, -r / 2, 0, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), 8);
  const gold = M(0xffd166, { metalness: 0.6, roughness: 0.3, emissive: 0x553300 });
  add(pivot, new THREE.TorusGeometry(0.2, 0.05, 10, 24), gold, 0, -r - 0.17, 0);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow(), color: 0xffd27a, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.position.set(0, -r - 0.17, 0); glow.scale.set(1.1, 1.1, 1); pivot.add(glow);
  ball(g, 0.12, 0.12, 0.12, ax, ay, 0, gold);
  cyl(g, 0.02, 0.02, 18 - ay, ax, ay + (18 - ay) / 2, 0, M(0xdddddd), 6);
  const sw = { ax, ay, r, th: 0, w: 0.25 * (rnd() - 0.5), pivot };
  L.swings.push(sw);
  return sw;
}

// ---------- world 3: a thick block of wall you can dig through (grid of 0.5 cells) ----------
const CS = 0.5, DIRT = 1, PIPE = 2, TUNNEL = 3, DZ0 = -2.9, DZ1 = 0.7;
function buildDig(g, lv, th) {
  const d = lv.dig, gx0 = -4.5, nx = Math.round((lv.len + 5.5 - gx0) / CS), ny = Math.round(d.top / CS);
  const c = new Uint8Array(nx * ny).fill(DIRT);
  const inR = (r, x, y) => x > r[0] && x < r[1] && y > r[2] && y < r[3];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = gx0 + (i + 0.5) * CS, y = (j + 0.5) * CS;
    if (d.rooms.some(r => inR(r, x, y))) c[j * nx + i] = 0;
    else if (d.pipes.some(r => inR(r, x, y))) c[j * nx + i] = PIPE;
  }
  let nd = 0, np = 0;
  for (const v of c) { if (v === DIRT) nd++; else if (v === PIPE) np++; }
  const kind = th.dig[0], pal = th.dig[1].map(h => new THREE.Color(h));
  const dirt = new THREE.InstancedMesh(new THREE.BoxGeometry(CS, CS, DZ1 - DZ0),
    new THREE.MeshStandardMaterial({ map: TEX.cell(kind), roughness: 0.9 }), Math.max(1, nd));
  const back = new THREE.InstancedMesh(new THREE.PlaneGeometry(CS, CS), new THREE.MeshStandardMaterial({ color: th.back, roughness: 1 }), Math.max(1, nd));
  const pipes = new THREE.InstancedMesh(new THREE.BoxGeometry(CS, CS, DZ1 - DZ0 + 0.1),
    new THREE.MeshStandardMaterial({ color: 0x9aa4ad, metalness: 0.75, roughness: 0.3 }), Math.max(1, np));
  dirt.frustumCulled = back.frustumCulled = pipes.frustumCulled = false;
  const idx = new Int32Array(nx * ny).fill(-1), m4 = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0), col = new THREE.Color();
  let a = 0, b = 0;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const v = c[j * nx + i], x = gx0 + (i + 0.5) * CS, y = (j + 0.5) * CS;
    if (v === DIRT) {
      m4.makeTranslation(x, y, (DZ0 + DZ1) / 2); dirt.setMatrixAt(a, m4);
      col.copy(pal[(i * 7 + j * 3 + Math.floor(rnd() * 2)) % pal.length]).multiplyScalar(0.85 + rnd() * 0.25);
      dirt.setColorAt(a, col);
      back.setMatrixAt(a, zero);
      idx[j * nx + i] = a++;
    } else if (v === PIPE) {
      m4.makeTranslation(x, y, (DZ0 + DZ1) / 2); pipes.setMatrixAt(b++, m4);
    }
  }
  if (!nd) dirt.setMatrixAt(0, zero), back.setMatrixAt(0, zero);
  if (!np) pipes.setMatrixAt(0, zero);
  g.add(dirt, back, pipes);
  return { x0: gx0, nx, ny, c, idx, dirt, back, m4, pal, kindBrick: kind === 'brick', sndT: 0 };
}
function gridCell(x, y) {
  const G = L.grid; if (!G) return 0;
  const i = Math.floor((x - G.x0) / CS), j = Math.floor(y / CS);
  if (i < 0 || i >= G.nx || j < 0 || j >= G.ny) return 0;
  return G.c[j * G.nx + i];
}
// calls fn(i, j, value) for every non-empty cell overlapping the box (stops when fn returns false)
function forCells(x0, x1, y0, y1, fn) {
  const G = L.grid; if (!G) return;
  const e = 0.01;
  const i0 = Math.max(0, Math.floor((x0 + e - G.x0) / CS)), i1 = Math.min(G.nx - 1, Math.floor((x1 - e - G.x0) / CS));
  const j0 = Math.max(0, Math.floor((y0 + e) / CS)), j1 = Math.min(G.ny - 1, Math.floor((y1 - e) / CS));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const v = G.c[j * G.nx + i];
    if (v && fn(i, j, v) === false) return;
  }
}
function digCell(i, j) {
  const G = L.grid, k = j * G.nx + i;
  if (G.c[k] !== DIRT) return;
  G.c[k] = TUNNEL;
  const n = G.idx[k], x = G.x0 + (i + 0.5) * CS, y = (j + 0.5) * CS;
  if (n >= 0) {
    G.dirt.setMatrixAt(n, G.m4.makeScale(0, 0, 0)); G.dirt.instanceMatrix.needsUpdate = true;
    G.back.setMatrixAt(n, G.m4.makeTranslation(x, y, -0.74)); G.back.instanceMatrix.needsUpdate = true;
  }
  const colr = G.pal[(i + j) % G.pal.length].getHex();
  burst(x, y, 0.8, [colr, 0xffffff], 2, 2.2, { life: 0.45, size: 0.28, g: 6 });
  if (G.sndT <= 0) { SFX.dig(); G.sndT = 0.11; }
}

// golden throne behind the last diamond
function buildThrone(g, x, y) {
  const gold = M(0xffc83d, { metalness: 0.6, roughness: 0.3 }), red = M(0xb3123a, { roughness: 0.8 });
  box(g, 3.2, 1.4, 1.6, x, y + 0.7, -2.0, gold);
  box(g, 2.8, 0.4, 1.5, x, y + 1.55, -1.95, red);
  box(g, 3.2, 4.2, 0.4, x, y + 2.8, -2.75, gold);
  box(g, 2.6, 3.4, 0.1, x, y + 2.95, -2.53, red);
  for (const s of [-1, 1]) {
    box(g, 0.4, 1.2, 1.6, x + s * 1.6, y + 1.9, -2.0, gold);
    ball(g, 0.3, 0.3, 0.3, x + s * 1.6, y + 5.0, -2.75, gold);
  }
  ball(g, 0.45, 0.45, 0.3, x, y + 5.2, -2.75, gold);
  ball(g, 0.18, 0.18, 0.12, x, y + 5.2, -2.42, M(0xe63946, { roughness: 0.2 }));
  L.glows.push({ x, y: y + 3, z: 1.5, color: 0xffd27a, flicker: 0.15, base: 1.4 });
}

function buildLevel(i) {
  disposeGroup(levelGroup);
  seed = 1000 + i * 77;
  const lv = LEVELS[i], th = THEMES[lv.theme];
  L = {
    idx: i, lv, len: lv.len, solids: [], platforms: [], swings: [], gaps: [], bears: [], doors: [], glows: [], spinners: [],
    moons: [], treeLights: null, flames: null, lightsDone: lv.lights.map(() => false), treeSpots: [], treeT: null,
    bearCount: 0, bearTotal: 0, gem: null,
    gemPos: lv.gem ? { x: lv.gem[0], y: lv.gem[1] } : { x: lv.len, y: 1.0 },
    solid(x, w, h, y0) { y0 = y0 || 0; this.solids.push({ x0: x - w / 2, x1: x + w / 2, y0, y1: y0 + h }); },
  };
  const g = levelGroup;
  sky.visible = snowfall.visible = !!lv.track;
  car.visible = false;
  camera.far = lv.track ? 700 : 200; camera.updateProjectionMatrix();
  if (lv.track) {   // world 4: outdoors on the sledge
    scene.fog.near = 35; scene.fog.far = 230;
    buildSledLevel(g, lv);
    L.bearTotal = L.bears.length;
    L.gem = makeGem(); L.gem.g.position.set(L.gemPos.x, L.gemPos.y, 0); g.add(L.gem.g);
    gemLight.position.set(L.gemPos.x, L.gemPos.y + 0.6, 1.2);
    accent1.intensity = 0; accent2.intensity = 0;
    return;
  }
  const x0 = -10, x1 = lv.len + 14, width = x1 - x0;

  // ---- floor (with holes in the front part; the strip by the wall stays) ----
  let floorMat;
  const f = th.floor;
  if (f[0] === 'planks') floorMat = new THREE.MeshStandardMaterial({ map: TEX.planks(f[1]), roughness: 0.7 });
  else if (f[0] === 'tiles') floorMat = new THREE.MeshStandardMaterial({ map: TEX.tiles(f[1], f[2]), roughness: 0.4 });
  else floorMat = new THREE.MeshStandardMaterial({ map: TEX.carpet(f[1]), roughness: 1 });
  const sideMat = M(0x2a1a10);
  const holes = lv.holes.slice().sort((a, b) => a[0] - b[0]);
  let start = x0;
  const segs = [];
  for (const [c, w] of holes) { segs.push([start, c - w / 2]); L.gaps.push([c - w / 2, c + w / 2]); start = c + w / 2; }
  segs.push([start, x1]);
  L.segs = segs;
  const FZ0 = -3.3, ZC = -1.1, FZ1 = 5.5, FT = 2.2, uvs = f[0] === 'planks' ? 4 : 2;
  const slab = (a, b, z0, z1) => {
    const geo = new THREE.BoxGeometry(b - a, FT, z1 - z0);
    worldUV(geo, (a + b) / 2, -FT / 2, (z0 + z1) / 2, uvs);
    const m = new THREE.Mesh(geo, [sideMat, sideMat, floorMat, sideMat, sideMat, sideMat]);
    m.position.set((a + b) / 2, -FT / 2, (z0 + z1) / 2);
    g.add(m);
  };
  for (const [a, b] of segs) slab(a, b, ZC, FZ1);
  slab(x0, x1, FZ0, ZC);
  const voidMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
  box(g, width, 0.2, FZ1 - FZ0 + 2, (x0 + x1) / 2, -FT - 0.1, (FZ0 + FZ1) / 2, voidMat);
  for (const [a, b] of L.gaps) {
    const hm = new THREE.Mesh(new THREE.PlaneGeometry(b - a, FZ1 - ZC), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.9 }));
    hm.rotation.x = -Math.PI / 2; hm.position.set((a + b) / 2, -0.9, (ZC + FZ1) / 2); g.add(hm);
  }

  // ---- wall + baseboard + side walls ----
  const wt = TEX.wall(th.wall[0], th.wall[1], th.wall[2]);
  const wallTex = wt.clone(); wallTex.needsUpdate = true;
  const WH = Math.max(18, lv.dig ? lv.dig.top + 8 : 0);
  wallTex.repeat.set(width / 4, WH / 4);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(width, WH), new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95 }));
  wall.position.set((x0 + x1) / 2, WH / 2, -3.05); g.add(wall);
  box(g, width, 0.9, 0.25, (x0 + x1) / 2, 0.45, -2.95, M(th.base, { roughness: 0.6 }));
  const sideWallMat = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.95, color: 0xb0b0b0 });
  box(g, 1.2, WH, FZ1 - FZ0, -4.6, WH / 2, (FZ0 + FZ1) / 2, sideWallMat);
  box(g, 1.2, WH, FZ1 - FZ0, lv.len + 5.6, WH / 2, (FZ0 + FZ1) / 2, sideWallMat);
  L.minX = -3.7; L.maxX = lv.len + 4.7;

  // ---- props ----
  PROPS.home(g, -1.6);
  for (const p of lv.props) {
    const r = PROPS[p[0]](g, p[1], L, p[2] || p[3]);
    if (p[0] === 'moon') L.moons.push(r);
  }

  // ---- obstacles, tree, swings ----
  for (const [type, x, o] of lv.items) OB[type](g, x, o || {}, L);
  if (lv.climbTree) buildClimbTree(g, lv.climbTree.x, L);
  L.grid = lv.dig ? buildDig(g, lv, th) : null;
  if (lv.super) {
    for (const [a, b] of L.gaps) {
      const w = b - a;
      if (w < 4.5) continue;
      addSwing(g, a + Math.min(2.1, w * 0.4), SWING_Y, SWING_R, L);
      if (w > 6.6) addSwing(g, b - 2.2, SWING_Y, SWING_R, L);
    }
  }

  // ---- gummy bears ----
  let ci = 0;
  const addBear = (x, y) => {
    const c = ci++ % BEAR_COLORS.length, b = makeBear(c);
    b.position.set(x, y, L.grid && gridCell(x, y) ? 0.75 : 0); g.add(b);   // bears in a wall: visible "fossils"
    L.bears.push({ m: b, x, y, got: false, ph: rnd() * 6, color: BEAR_COLORS[c] });
  };
  for (const b of lv.bears) {
    if (b[0] === 'r') { const n = b[2], y = b[3] || 0.5; for (let k = 0; k < n; k++) addBear(b[1] + k * 0.9, y); }
    else if (b[0] === 'p') addBear(b[1], b[2]);
    else if (b[0] === 'a') {
      const n = b[2], span = n >= 4 ? 2.6 : 2.0;
      const top = (L.solids.find(s => b[1] >= s.x0 && b[1] <= s.x1) || { y1: 0 }).y1;
      for (let k = 0; k < n; k++) {
        const t = n === 1 ? 0.5 : k / (n - 1);
        addBear(b[1] - span / 2 + t * span, 0.7 + Math.max(top + 0.6, 1.2) * Math.sin(Math.PI * (0.15 + t * 0.7)) + top * 0.4);
      }
    }
  }
  // bears along the swing arc: the bigger you swing, the more you get
  for (const sw of L.swings) for (const a of [0.3, 0.65, 0.95]) addBear(sw.ax + (sw.r + 0.45) * Math.sin(a), sw.ay - (sw.r + 0.45) * Math.cos(a));
  for (const [x, y] of L.treeSpots) addBear(x, y);
  L.bearTotal = L.bears.length;

  // ---- diamond (on a cushion at the end, or as the star on top of the tree) ----
  const gem = makeGem();
  gem.g.position.set(L.gemPos.x, L.gemPos.y, 0); g.add(gem.g);
  if (!lv.gem || L.grid) {
    const cx = L.gemPos.x, cy = L.grid ? supportY(cx, L.gemPos.y) : 0;
    box(g, 1.1, 0.3, 1.1, cx, cy + 0.15, 0, M(0xc1121f, { roughness: 0.9 }));
    for (const s of [-1, 1]) for (const t of [-1, 1]) ball(g, 0.08, 0.08, 0.08, cx + s * 0.5, cy + 0.32, t * 0.5, M(0xffd166, { metalness: 0.6, roughness: 0.3 }));
    if (lv.throne) buildThrone(g, cx, cy);
  }
  L.gem = gem;
  gemLight.position.set(L.gemPos.x, L.gemPos.y + 0.6, 1.2);
  accent1.intensity = 0; accent2.intensity = 0;
}

// =====================================================================
// World 4: Schlittenkönig – sledging down the snowy garden at night
// =====================================================================
// track pieces: ['f', len] flat | ['s', len, drop] slope | ['i', len, drop] icy slope (no braking)
//               ['r', len, rise] ramp | ['g', len, drop] frozen stream (gap), far side lower by drop
// items: jump over: 'ball' (snowballs), 'fence', 'stump' | duck under: 'sock' (frozen laundry), 'branch'
//        'flag' = checkpoint
// bears: ['r', x, n] row on the snow | ['a', x, n] arc (jump) | ['h', x, n] high row (jump)
const SLED_GRAV = 18, SLED_JUMP = 8;
const SLED_DARK = new THREE.Color(0x111c44), SLED_LIGHT = new THREE.Color(0x8fa6d8);
const SLED_W = 0.42, SLED_H = 1.25, SLED_H_DUCK = 0.72;   // forgiving hit box
function sledTrack(pieces) {
  let drop = 0;
  for (const p of pieces) { if (p[0] === 's' || p[0] === 'i' || p[0] === 'g') drop += p[2]; if (p[0] === 'r') drop -= p[2]; }
  let x = -8, y = drop;
  const segs = [[[x, y]]], gaps = [], ice = [];
  for (const p of pieces) {
    const seg = segs[segs.length - 1];
    if (p[0] === 'f') { x += p[1]; seg.push([x, y]); }
    else if (p[0] === 's' || p[0] === 'i') { if (p[0] === 'i') ice.push([x, x + p[1]]); x += p[1]; y -= p[2]; seg.push([x, y]); }
    else if (p[0] === 'r') { x += p[1]; y += p[2]; seg.push([x, y]); }
    else if (p[0] === 'g') { gaps.push({ x0: x, x1: x + p[1], top: y, bottom: y - p[2] - 2.6 }); x += p[1]; y -= p[2]; segs.push([[x, y]]); }
  }
  return { segs, gaps, ice, end: x };
}
function groundY(x) {
  const S = L.sled;
  for (const seg of S.segs) {
    if (x < seg[0][0] - 1e-6 || x > seg[seg.length - 1][0] + 1e-6) continue;
    for (let k = 1; k < seg.length; k++) {
      const a = seg[k - 1], b = seg[k];
      if (x <= b[0] + 1e-6) return a[1] + (b[1] - a[1]) * clamp((x - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1);
    }
    return seg[seg.length - 1][1];
  }
  if (x < S.segs[0][0][0]) return S.segs[0][0][1];
  const ls = S.segs[S.segs.length - 1];
  if (x > ls[ls.length - 1][0]) return ls[ls.length - 1][1];
  return -50;   // over a frozen stream
}
function slopeAt(x) {
  const a = groundY(x - 0.05), b = groundY(x + 0.05), c = groundY(x);
  if (c < -40) return 0;
  if (b < -40) return (c - a) / 0.05;      // right at the edge of a stream: keep the ramp's slope
  if (a < -40) return (b - c) / 0.05;
  return (b - a) / 0.1;
}
function onIce(x) { return L.sled.ice.some(([a, b]) => x > a && x < b); }
function sledGap(x) { return L.sled.gaps.find(g => x > g.x0 && x < g.x1); }
function lightX(l) { return typeof l === 'number' ? l : Array.isArray(l) ? l[0] : l.x; }

// ---------- scenery ----------
const firGeo = { trunk: new THREE.CylinderGeometry(0.35, 0.5, 4, 8), cone: new THREE.ConeGeometry(1, 1, 9) };
function fir(g, x, y, z, s) {
  const t = new THREE.Group(); t.position.set(x, y, z); t.scale.setScalar(s); g.add(t);
  add(t, firGeo.trunk, M(0x4a2e1a), 0, 2, 0);
  const green = M(0x1b5a36, { roughness: 0.9 }), snow = M(0xeef4ff, { roughness: 0.7 });
  [[3.6, 4.2, 4.5], [2.9, 3.8, 7.2], [2.1, 3.4, 9.7], [1.3, 2.8, 12]].forEach(([r, h, yy]) => {
    const c = add(t, firGeo.cone, green, 0, yy, 0); c.scale.set(r, h, r);
    const sc = add(t, firGeo.cone, snow, 0, yy + h * 0.28, 0); sc.scale.set(r * 0.72, h * 0.45, r * 0.72);
  });
  return t;
}
function snowman(g, x, y, z, s) {
  const m = new THREE.Group(); m.position.set(x, y, z); m.scale.setScalar(s); g.add(m);
  const snow = M(0xf4f8ff, { roughness: 0.8 }), coal = M(0x111111);
  ball(m, 3, 2.7, 3, 0, 2.6, 0, snow); ball(m, 2.2, 2, 2.2, 0, 6.6, 0, snow); ball(m, 1.5, 1.45, 1.5, 0, 9.6, 0, snow);
  const nose = add(m, new THREE.ConeGeometry(0.28, 1.6, 10), M(0xff7f2a), 0, 9.6, 1.9); nose.rotation.x = Math.PI / 2;
  ball(m, 0.18, 0.18, 0.12, -0.5, 10.1, 1.35, coal); ball(m, 0.18, 0.18, 0.12, 0.5, 10.1, 1.35, coal);
  for (let i = 0; i < 3; i++) ball(m, 0.2, 0.2, 0.15, 0, 7.4 - i * 0.7, 2.1, coal);
  cyl(m, 1.1, 1.1, 1.6, 0, 11.6, 0, M(0x222233), 16); cyl(m, 1.6, 1.6, 0.15, 0, 10.85, 0, M(0x222233), 16);
  cyl(m, 1.75, 1.85, 0.6, 0, 8.2, 0, M(0xd62839), 16);
}
function house(g, x, y, z, w, h, allLit) {
  const hg = new THREE.Group(); hg.position.set(x, y, z); g.add(hg);
  box(hg, w, h, 20, 0, h / 2, -10, M(0xd9c7a8, { roughness: 0.95 }));
  const roof = new THREE.Shape(); roof.moveTo(-w / 2 - 4, 0); roof.lineTo(0, h * 0.55); roof.lineTo(w / 2 + 4, 0); roof.lineTo(-w / 2 - 4, 0);
  const r = new THREE.Mesh(new THREE.ExtrudeGeometry(roof, { depth: 24, bevelEnabled: false }), M(0x8a3324)); r.position.set(0, h, -22); hg.add(r);
  const cap = new THREE.Mesh(new THREE.ExtrudeGeometry(roof, { depth: 24.6, bevelEnabled: false }), M(0xf4f8ff, { roughness: 0.8 }));
  cap.scale.set(0.52, 0.5, 1); cap.position.set(0, h + h * 0.55 * 0.5 + 0.5, -22.3); hg.add(cap);
  box(hg, 5, 14, 5, w * 0.25, h + h * 0.3, -12, M(0x7a3b2a));
  const cols = Math.max(2, Math.round(w / 22)), rows = Math.max(1, Math.round(h / 26));
  for (let rr = 0; rr < rows; rr++) for (let c = 0; c < cols; c++) {
    const wx = -w / 2 + (c + 0.5) * w / cols, wy = h * (rr + 0.55) / rows;
    const on = allLit || rnd() < 0.55;
    add(hg, new THREE.PlaneGeometry(10, 12), new THREE.MeshBasicMaterial({ color: on ? 0xffc870 : 0x2a3050, fog: !on }), wx, wy, 0.06);
    box(hg, 11, 0.8, 0.8, wx, wy - 6.2, 0.4, M(0xf4f8ff));
    box(hg, 0.6, 12, 0.3, wx, wy, 0.15, M(0xf2efe6)); box(hg, 10, 0.6, 0.3, wx, wy, 0.15, M(0xf2efe6));
  }
  return hg;
}
function lampPost(g, x, y) {
  const lp = new THREE.Group(); lp.position.set(x, y, -4); g.add(lp);
  cyl(lp, 0.35, 0.45, 18, 0, 9, 0, M(0x2b2b33, { metalness: 0.5, roughness: 0.4 }), 10);
  const head = new THREE.MeshStandardMaterial({ color: 0x555566, emissive: 0xffd27a, emissiveIntensity: 0 });
  cyl(lp, 1.2, 1.6, 1.8, 0, 18.6, 0, head, 12);
  cyl(lp, 0.2, 1.6, 0.6, 0, 19.8, 0, M(0x2b2b33), 12);
  box(lp, 2.2, 0.4, 2.2, 0, 20.2, 0, M(0xf4f8ff));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow(), color: 0xffd27a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.position.set(0, 18.2, 0.8); glow.scale.set(14, 14, 1); lp.add(glow);
  return { x, head, glow };
}
function present(g, x, y, z, w, h, col) {
  box(g, w, h, w, x, y + h / 2, z, M(col, { roughness: 0.6 }));
  box(g, w + 0.04, h + 0.02, w * 0.18, x, y + h / 2, z, M(0xffd166));
  box(g, w * 0.18, h + 0.02, w + 0.04, x, y + h / 2, z, M(0xffd166));
  ball(g, w * 0.22, w * 0.15, w * 0.22, x, y + h + 0.05, z, M(0xffd166));
}
// the obstacles (all small – he is tiny!)
const SOB = {
  ball(g, x, y) {
    const snow = M(0xf4f8ff, { roughness: 0.8 });
    ball(g, 0.42, 0.36, 0.5, x - 0.18, y + 0.3, 0, snow); ball(g, 0.36, 0.3, 0.45, x + 0.3, y + 0.25, 0.15, snow); ball(g, 0.3, 0.28, 0.35, x + 0.05, y + 0.55, -0.1, snow);
    return { x0: x - 0.5, x1: x + 0.5, y0: y, y1: y + 0.7 };
  },
  fence(g, x, y) {
    const wood = M(0x8a5a35), snow = M(0xf4f8ff);
    for (const z of [-1.6, -0.55, 0.55, 1.6]) { box(g, 0.16, 0.85, 0.16, x, y + 0.42, z, wood); box(g, 0.24, 0.1, 0.24, x, y + 0.88, z, snow); }
    box(g, 0.1, 0.12, 3.6, x, y + 0.62, 0, wood); box(g, 0.1, 0.12, 3.6, x, y + 0.3, 0, wood); box(g, 0.16, 0.06, 3.6, x, y + 0.7, 0, snow);
    return { x0: x - 0.15, x1: x + 0.15, y0: y, y1: y + 0.9 };
  },
  stump(g, x, y) {
    cyl(g, 0.42, 0.5, 0.62, x, y + 0.31, 0, M(0x6b4226), 14);
    cyl(g, 0.44, 0.44, 0.1, x, y + 0.66, 0, M(0xf4f8ff), 14);
    return { x0: x - 0.45, x1: x + 0.45, y0: y, y1: y + 0.7 };
  },
  sock(g, x, y) {
    // a washing line high above with frozen laundry – one long stripy sock hangs down to him
    const pole = M(0xb0b6c0, { metalness: 0.5 });
    cyl(g, 0.15, 0.15, 19, x, y + 9.5, -6, pole, 8); cyl(g, 0.15, 0.15, 19, x, y + 9.5, 5, pole, 8);
    cyl(g, 0.03, 0.03, 11, x, y + 18.5, -0.5, M(0xdddddd), 6).rotation.x = Math.PI / 2;
    box(g, 2.4, 3, 0.1, x, y + 17, -3.5, M(0x5aa9ff)); box(g, 2, 2.5, 0.1, x, y + 17.2, 2.6, M(0xffd166));
    const tex = TEX.candy().clone(); tex.needsUpdate = true; tex.repeat.set(1, 8);
    const sockM = new THREE.MeshStandardMaterial({ map: tex, color: 0xffd0d0 });
    const top = 18.5, bot = 1.15;
    cyl(g, 0.22, 0.22, top - bot, x, y + bot + (top - bot) / 2, 0, sockM, 10);
    ball(g, 0.44, 0.26, 0.3, x + 0.22, y + 1.12, 0, sockM);
    ball(g, 0.12, 0.2, 0.25, x, y + top, 0, M(0x8a5a35));   // clothes peg
    for (const dy of [3, 8, 13]) ball(g, 0.26, 0.06, 0.26, x, y + dy, 0, M(0xe6f6ff));   // frost rings
    return { x0: x - 0.3, x1: x + 0.55, y0: y + 0.92, y1: y + 30 };
  },
  branch(g, x, y) {
    fir(g, x + 0.4, y - 0.2, -6.5, 1.2);
    const br = add(g, new THREE.CylinderGeometry(0.08, 0.22, 7, 6), M(0x4a2e1a), x, y + 1.3, -2.8);
    br.rotation.x = Math.PI / 2 - 0.06;
    for (let k = 0; k < 7; k++) {
      const c = add(g, firGeo.cone, M(0x1b5a36), x + (k % 2 ? 0.22 : -0.22), y + 1.5, 0.4 - k * 0.6);
      c.scale.set(0.5, 0.85, 0.5); c.rotation.x = Math.PI;
    }
    box(g, 0.8, 0.14, 4.6, x, y + 1.62, -1.6, M(0xf4f8ff));
    return { x0: x - 0.45, x1: x + 0.45, y0: y + 0.95, y1: y + 2.2 };
  },
};
function buildSledLevel(g, lv) {
  const tr = sledTrack(lv.track);
  L.sled = { segs: tr.segs, gaps: tr.gaps, ice: tr.ice, end: tr.end, obs: [], flags: [], lamps: [], checkpoint: 0, sprayT: 0, swishT: 0 };
  L.segs = [[-1e9, 1e9]]; L.minX = -6; L.maxX = lv.len + 6;
  const snowTex = canvasTex('snow', 256, 256, (c, w, h) => {
    c.fillStyle = '#eef3ff'; c.fillRect(0, 0, w, h);
    for (let k = 0; k < 900; k++) { c.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.9)' : 'rgba(140,160,210,0.25)'; c.fillRect(rnd() * w, rnd() * h, 2, 2); }
  });
  const top = new THREE.MeshStandardMaterial({ map: snowTex, color: 0xd4dcef, roughness: 0.9 });
  const front = new THREE.MeshStandardMaterial({ color: 0xaabbdd, roughness: 0.9 });
  const uv = (v, a, s, i, j) => new THREE.Vector2(v[a * 3 + i] / s, v[a * 3 + j] / s);
  const UVG = {
    generateTopUV: (gg, v, a, b, c) => [uv(v, a, 8, 0, 1), uv(v, b, 8, 0, 1), uv(v, c, 8, 0, 1)],
    generateSideWallUV: (gg, v, a, b, c, d) => [uv(v, a, 6, 0, 2), uv(v, b, 6, 0, 2), uv(v, c, 6, 0, 2), uv(v, d, 6, 0, 2)],
  };
  // the hill: one snow block between frozen streams
  for (const seg of tr.segs) {
    const bottom = -6, sh = new THREE.Shape();
    sh.moveTo(seg[0][0], bottom);
    for (const [x, y] of seg) sh.lineTo(x, y);
    sh.lineTo(seg[seg.length - 1][0], bottom); sh.lineTo(seg[0][0], bottom);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 60, bevelEnabled: false, UVGenerator: UVG }), [front, top]);
    m.position.z = -54; g.add(m);
  }
  const s0 = tr.segs[0][0];
  box(g, 80, 0.4, 60, s0[0] - 40, s0[1] - 0.2, -24, top);              // flat snow before the start
  box(g, lv.len + 700, 0.4, 420, lv.len / 2 + 100, -0.2, -204, top);   // the valley (the end of the ride is down here)
  box(g, 120, 0.4, 60, tr.end + 60, -0.2, -24, top);
  for (const gp of tr.gaps) {
    const ice = M(0x7fb8e6, { roughness: 0.1, metalness: 0.2, emissive: 0x0a2a4a });
    box(g, gp.x1 - gp.x0 + 0.4, 0.3, 60, (gp.x0 + gp.x1) / 2, gp.bottom + 1.2, -24, ice);
    for (let k = 0; k < 5; k++) ball(g, 0.25, 0.2, 0.25, gp.x0 + 0.5 + rnd() * (gp.x1 - gp.x0 - 1), gp.bottom + 1.4, -1 - rnd() * 3, M(0xdaf0ff));
  }
  for (const [a, b] of tr.ice) {
    const ya = groundY(a + 0.01), yb = groundY(b - 0.01);
    const p = box(g, Math.hypot(b - a, yb - ya), 0.06, 5, (a + b) / 2, (ya + yb) / 2 + 0.03, 0,
      new THREE.MeshStandardMaterial({ color: 0xbfe6ff, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.8 }));
    p.rotation.z = Math.atan2(yb - ya, b - a);
  }
  // trees, snowmen, houses in the valley
  const forest = !!lv.forest;
  for (let x = -16; x < lv.len + 40; x += 3 + rnd() * (forest ? 3 : 7)) {
    if (lv.finale && x > lv.len - 26) break;   // keep the view free for the house and the big tree
    const z = -7 - rnd() * (forest ? 14 : 24);
    fir(g, x, groundY(clamp(x, -7.9, tr.end)) - 0.3, z, 0.7 + rnd() * (forest ? 1.7 : 1.1));
  }
  if (forest) for (let x = -10; x < lv.len + 30; x += 7 + rnd() * 7) if (!lv.road || Math.abs(x - lv.road) > 45) fir(g, x, groundY(clamp(x, -7.9, tr.end)) - 0.3, -32 - rnd() * 14, 2.4);
  for (const [x, z, s] of lv.snowmen || []) snowman(g, x, groundY(x) - 0.3, z, s);
  if (!lv.finale) {
    house(g, lv.len * 0.25, 0, -110, 80, 48);
    house(g, lv.len * 0.75, 0, -135, 70, 44);
    house(g, lv.len + 50, 0, -105, 90, 52);
  }
  // obstacles and checkpoint flags
  for (const it of lv.items) {
    const [type, x] = it, y = groundY(x);
    if (type === 'flag') {
      const f = new THREE.Group(); f.position.set(x, y, -1.5); g.add(f);
      cyl(f, 0.05, 0.05, 2.6, 0, 1.3, 0, M(0xdddddd), 6);
      const cloth = add(f, new THREE.PlaneGeometry(0.9, 0.55), new THREE.MeshStandardMaterial({ color: 0xe63946, side: THREE.DoubleSide }), 0.47, 2.3, 0);
      L.sled.flags.push({ x, cloth, got: false });
    } else { const b = SOB[type](g, x, y); b.type = type; b.x = x; L.sled.obs.push(b); }
  }
  // a garden lamp where the grown-up comes out – and a road for the car
  for (const l of lv.lights) if (typeof l === 'number') L.sled.lamps.push(lampPost(g, l + 5, groundY(l + 5)));
  if (lv.road) {
    box(g, 500, 0.1, 16, lv.road, 0.02, -70, M(0x2e3138, { roughness: 0.9 }));
    for (let k = -20; k <= 20; k++) box(g, 6, 0.04, 0.6, lv.road + k * 12, 0.1, -70, M(0xf2e9c8));
    for (const s of [-1, 1]) box(g, 500, 1.2, 1.2, lv.road, 0.6, -70 + s * 9, M(0xf4f8ff));
  }
  // bears
  let ci = 0;
  const addBear = (x, y) => {
    const c = ci++ % BEAR_COLORS.length, b = makeBear(c);
    b.position.set(x, y, 0); g.add(b);
    L.bears.push({ m: b, x, y, got: false, ph: rnd() * 6, color: BEAR_COLORS[c] });
  };
  const gyOr = x => { const y = groundY(x); return y > -40 ? y : null; };
  for (const b of lv.bears) {
    const n = b[2];
    if (b[0] === 'r' || b[0] === 'h') for (let k = 0; k < n; k++) { const x = b[1] + k * 1.2; addBear(x, (gyOr(x) || 0) + (b[0] === 'h' ? 1.7 : 0.45)); }
    else if (b[0] === 'a') {
      const span = n >= 4 ? 3.6 : 2.6, xa = b[1] - span / 2, xb = b[1] + span / 2;
      let ya = gyOr(xa), yb = gyOr(xb);
      const gp = sledGap(b[1]);
      if (gp) { ya = gp.top; yb = gp.top; }
      for (let k = 0; k < n; k++) {
        const t = n === 1 ? 0.5 : k / (n - 1);
        addBear(xa + t * span, lerp(ya, yb, t) + 0.7 + 1.0 * Math.sin(Math.PI * (0.15 + t * 0.7)));
      }
    }
  }
  // the end: an igloo – or, in the last room, the house with the big Christmas tree
  const ex = lv.len, ey = groundY(ex);
  L.gemPos = { x: ex, y: ey + 1.0 };
  if (lv.finale) buildFinaleSet(g, ex, ey);
  else {
    const ig = new THREE.Group(); ig.position.set(ex + 3.4, ey, -1.6); g.add(ig);
    const iceM = M(0xe6f2ff, { roughness: 0.5 });
    add(ig, new THREE.SphereGeometry(2.4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), iceM, 0, 0, 0);
    const tun = add(ig, new THREE.CylinderGeometry(1.0, 1.0, 1.8, 16, 1, false, 0, Math.PI), iceM, -2.3, 0, 0);
    tun.rotation.z = Math.PI / 2;
    const door = add(ig, new THREE.CircleGeometry(0.8, 16, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x1a2440 }), -3.21, 0.02, 0);
    door.rotation.y = -Math.PI / 2;
    for (let k = 0; k < 3; k++) for (let j = 0; j < 8; j++) {
      const a = j / 8 * Math.PI * 2 + k * 0.4, e = 0.35 + k * 0.4;
      box(ig, 0.05, 0.05, 0.9, Math.cos(a) * Math.cos(e) * 2.41, Math.sin(e) * 2.41, Math.sin(a) * Math.cos(e) * 2.41, M(0xc8dcf2)).rotation.y = -a;
    }
    L.glows.push({ x: ex + 1, y: ey + 1, z: 0.8, color: 0x66ddff, flicker: 0.1, base: 1.0 });
  }
}
function buildFinaleSet(g, ex, ey) {
  // the family house – huge, he is tiny – with lit windows and the front door
  house(g, ex + 16, ey, -32, 120, 64, true);
  const door = new THREE.Group(); door.position.set(ex + 16, ey, -31.7); g.add(door);
  box(door, 14, 25, 0.6, 0, 12.5, 0, M(0x8c1c2c));
  ball(door, 0.7, 0.7, 0.5, 4.6, 12, 0.5, M(0xffd166, { metalness: 0.7, roughness: 0.3 }));
  add(door, new THREE.TorusGeometry(2.6, 0.8, 10, 24), M(0x1b5a36), 0, 18, 0.8);
  ball(door, 0.6, 0.6, 0.4, 0, 15.6, 1.3, M(0xd62839));
  box(door, 20, 1.4, 7, 0, 0.7, 3.5, M(0xc9c0b0));
  // the big Christmas tree in the garden, lit up – the diamond lies under it
  fir(g, ex + 3, ey - 0.3, -9, 3.1);
  const lightMats = [0xff4040, 0xffd040, 0x40a0ff, 0x60ff80].map(c => new THREE.MeshBasicMaterial({ color: c, fog: false }));
  const bulb = new THREE.SphereGeometry(0.5, 8, 6);
  for (let k = 0; k < 150; k++) {
    const u = k / 150, yy = 8 + u * 31, r = 11.2 * (1 - (yy - 7) / 34) + 0.9, a = k * 2.4;
    add(g, bulb, lightMats[k % 4], ex + 3 + Math.cos(a) * r, ey + yy, -9 + Math.sin(a) * r);
  }
  L.treeLights = lightMats;
  const star = add(g, new THREE.OctahedronGeometry(2.4, 0), new THREE.MeshBasicMaterial({ color: 0xffe066, fog: false }), ex + 3, ey + 41.5, -9);
  const sg = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow(), color: 0xffd27a, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  sg.position.copy(star.position); sg.scale.set(18, 18, 1); g.add(sg);
  L.spinners.push(star);
  present(g, ex - 2.2, ey, -1.2, 1.1, 0.8, 0xd62839); present(g, ex + 2.0, ey, -1.6, 1.4, 1.0, 0x2a9d8f); present(g, ex + 0.3, ey, -3.0, 0.9, 1.2, 0x3a6ea5);
  L.glows.push({ x: ex, y: ey + 7, z: -2, color: 0xffb070, flicker: 0.25, base: 2.0 });
  for (let k = 0; k < 6; k++) house(g, ex - 150 + k * 60, 0, -170 - (k % 2) * 30, 60 + (k % 3) * 10, 36 + (k % 2) * 10);
}

// stars, moon and falling snow (outdoors only)
const sky = new THREE.Group(); sky.visible = false; scene.add(sky);
(function buildSky() {
  const n = 600, pos = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) {
    const a = Math.random() * Math.PI, e = 0.05 + Math.random() * 1.2, r = 300;
    pos[k * 3] = Math.cos(a) * Math.cos(e) * r; pos[k * 3 + 1] = Math.sin(e) * r - 30; pos[k * 3 + 2] = -Math.sin(a) * Math.cos(e) * r;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  sky.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false })));
  add(sky, new THREE.CircleGeometry(12, 32), new THREE.MeshBasicMaterial({ color: 0xfff6d8, fog: false }), -60, 110, -280);
  const mg = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow(), color: 0xbfd4ff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  mg.position.set(-60, 110, -281); mg.scale.set(90, 90, 1); sky.add(mg);
})();
const SNOW_N = 600;
const snowfall = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: TEX.glow(), color: 0xffffff, size: 0.25, transparent: true, opacity: 0.9, depthWrite: false, fog: false }));
snowfall.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SNOW_N * 3), 3));
snowfall.visible = false; snowfall.frustumCulled = false; scene.add(snowfall);
(function () { const p = snowfall.geometry.attributes.position.array; for (let k = 0; k < SNOW_N; k++) { p[k * 3] = (Math.random() - 0.5) * 50; p[k * 3 + 1] = Math.random() * 34 - 14; p[k * 3 + 2] = -Math.random() * 30 + 6; } })();
function updateSky(dt) {
  if (!sky.visible) return;
  sky.position.copy(camera.position);
  snowfall.position.set(camera.position.x, camera.position.y - 2, 0);
  snowfall.scale.setScalar(Math.max(1, camera.position.z / 12));   // when the camera flies away: a bigger snow cloud
  const p = snowfall.geometry.attributes.position.array;
  for (let k = 0; k < SNOW_N; k++) {
    p[k * 3 + 1] -= dt * (1.2 + (k % 5) * 0.25);
    p[k * 3] += Math.sin(clock * 0.8 + k) * dt * 0.3 - dt * 0.3;
    if (p[k * 3 + 1] < -14) p[k * 3 + 1] += 34;
    if (p[k * 3] < -25) p[k * 3] += 50;
  }
  snowfall.geometry.attributes.position.needsUpdate = true;
}

// the car on the road down in the valley: its headlights light everything up
const car = new THREE.Group(); car.visible = false; scene.add(car);
(function buildCar() {
  const body = M(0x2a6fd6, { roughness: 0.35, metalness: 0.4 }), dark = M(0x111111), glass = M(0x9fc4e8, { roughness: 0.1, metalness: 0.5 });
  box(car, 44, 9, 17, 0, 7.5, 0, body);
  box(car, 24, 7, 15.5, 2, 15, 0, glass);
  box(car, 25, 1.2, 16.5, 2, 18.8, 0, body);
  for (const x of [-13, 14]) for (const z of [-7.6, 7.6]) { const w = cyl(car, 4, 4, 3, x, 4, z, dark, 18); w.rotation.x = Math.PI / 2; }
  const lamp = new THREE.MeshBasicMaterial({ color: 0xffffee, fog: false });
  for (const z of [-5.5, 5.5]) {
    add(car, new THREE.BoxGeometry(0.4, 2, 3.5), lamp, -22.1, 8, z);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow(), color: 0xffffdd, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false }));   // shines through the trees
    gl.position.set(-24, 8, z); gl.scale.set(30, 30, 1); car.add(gl);
  }
  const beam = new THREE.Mesh(new THREE.ConeGeometry(14, 60, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffcc, transparent: true, opacity: 0.1, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  beam.rotation.z = -Math.PI / 2; beam.position.set(-52, 8, 0); car.add(beam);
})();
function updateCar(dt) {
  if (!ev || !ev.car || !car.visible) return;
  // it comes from far away while you hear it, passes behind you while the light is on, and drives off
  const t = ev.phase === 'warn' ? ev.t - L.lv.warn : ev.phase === 'on' ? ev.t : 3.8 + ev.t;
  const x = ev.ax + 85 - 45 * t;
  car.position.set(x, 0, -70);
  if (ev.phase !== 'off') { ev.engT = (ev.engT || 0) - dt; if (ev.engT <= 0) { ev.engT = 0.12; SFX.engine(1 - Math.min(1, Math.abs(x - ev.ax) / 90)); } }
  if (ev.caught) setBubble(ui.bubbleH, T.caught, 'alarm');
  if (ui.bubbleH.classList.contains('show')) placeAt(ui.bubbleH, P.x + 1.2, P.y + 3.6, 0);
}

// ---------- sledge physics ----------
function sledCrash(why) {
  if (state !== 'play') return;
  state = 'crash'; stateT = 0; P.crash = why; P.crashSpin = 0; P.respawning = false;
  if (why === 'splash') { SFX.splash(); P.vy = -1.5; }
  else { SFX.crash(); P.vy = 6; P.vx *= 0.3; }
  buzz([80, 40, 140]);
  burst(P.x, P.y + 0.5, 0.4, [0xffffff, 0xdde8ff], 22, 4, { life: 0.7, size: 0.4, g: 8 });
  setBubble(ui.bubbleW, T.fell, 'big');
  P.grounded = false; P.duck = false;
}
function updateCrash(dt) {
  P.vy -= SLED_GRAV * dt; P.y += P.vy * dt; P.x += P.vx * dt;
  P.crashSpin += dt * (P.crash === 'splash' ? 2 : 9);
  const gy = groundY(P.x);
  if (P.crash !== 'splash' && gy > -40 && P.y < gy) { P.y = gy; P.vy = Math.abs(P.vy) * 0.3; P.vx *= 0.5; }
  if (P.crash === 'splash') P.vy = Math.max(P.vy, -2);
  if (stateT > 1.4 && !P.respawning) { P.respawning = true; sledRespawn(); }
}
function sledRespawn() {
  fadeTo(() => {
    const x = L.sled.checkpoint;
    Object.assign(P, { x, y: groundY(x), vx: 0, vy: 0, grounded: true, wasGround: true, duck: false, hidden: false, crashSpin: 0, crash: null, jumpBuf: 0, squash: 0 });
    ev = null; lightTarget = 0; human.visible = false; car.visible = false;
    L.lv.lights.forEach((l, k) => { if (lightX(l) > x) L.lightsDone[k] = false; });
    setBubble(ui.bubbleW, null); setBubble(ui.bubbleH, null); ui.vignette.style.opacity = 0; ui.excl.style.display = 'none';
    W.root.rotation.z = 0;
    state = 'play'; stateT = 0; clearInput();
    camX = cameraTargetX(); camYoff = P.y;
    showBanner(T.again, 1.0);
  });
}
function updateSled(dt) {
  if (jumpEdge) { P.jumpBuf = 0.16; jumpEdge = false; }
  P.jumpBuf -= dt;
  const S = L.sled, ice = onIce(P.x);
  const sl = P.grounded ? slopeAt(P.x) : 0;
  P.face = 1;
  P.duck = keys.duck;
  if (P.duck && !P.wasDuck) SFX.hide();
  P.wasDuck = P.duck;
  // speed: slides by itself (faster downhill); ▶ faster; ◀ brakes (not on ice); lying flat in the snow stops him
  let target = 4.6 + Math.max(0, -sl) * 6, rate = 2.2;
  if (keys.right) { target += 2.8; rate = 3; }
  if (ice) target += 1.4;
  if (!ice && (keys.left || (P.duck && P.vx < 1.2))) { target = 0; rate = keys.left ? 8 : 6; }
  if (P.grounded) P.vx = damp(P.vx, target, rate, dt);
  if (P.vx < 0.15 && target === 0) P.vx = 0;
  // jump
  P.coyote = P.grounded ? 0.12 : P.coyote - dt;
  if (P.jumpBuf > 0 && P.coyote > 0) {
    P.vy = Math.max(P.vy, 0) + SLED_JUMP; P.grounded = false; P.coyote = 0; P.jumpBuf = 0; P.squash = -0.25;
    SFX.jump(); burst(P.x - 0.4, P.y + 0.1, 0.3, 0xffffff, 6, 1.5, { life: 0.35, size: 0.25 });
  }
  const ox = P.x;
  P.x = Math.min(P.x + P.vx * dt, L.maxX - 1);
  const gy = groundY(P.x);
  if (P.grounded) {
    const fy = P.y + P.vy * dt - 0.5 * SLED_GRAV * dt * dt;
    if (gy > -40 && fy <= gy + 0.06) { P.y = gy; P.vy = P.vx * slopeAt(P.x); }
    else { P.y = fy; P.vy -= SLED_GRAV * dt; P.grounded = false; }
  } else {
    P.vy = Math.max(P.vy - SLED_GRAV * dt, -20); P.y += P.vy * dt;
    if (gy > -40 && P.y <= gy) {
      if (gy - P.y > 0.5 && sledGap(ox)) { P.y = gy - 0.5; sledCrash('wall'); return; }   // bumped into the far bank of the stream
      P.y = gy; P.grounded = true; P.vy = P.vx * slopeAt(P.x); P.squash = 0.25;
      SFX.land(); buzz(25);
      burst(P.x, P.y + 0.05, 0.3, 0xffffff, 8, 1.8, { life: 0.4, size: 0.3 });
    }
  }
  const gap = sledGap(P.x);
  if (gap && P.y < gap.bottom + 1.3) { sledCrash('splash'); return; }
  // obstacles
  const h = P.duck ? SLED_H_DUCK : SLED_H;
  for (const o of S.obs) {
    if (P.x + SLED_W > o.x0 && P.x - SLED_W < o.x1 && P.y + h > o.y0 + 0.05 && P.y < o.y1 - 0.12) { sledCrash('hit'); return; }
  }
  // checkpoints
  for (const f of S.flags) if (!f.got && P.x > f.x) {
    f.got = true; S.checkpoint = f.x; f.cloth.material.color.set(0x3ddc63);
    SFX.tap(); burst(f.x, P.y + 2.2, -1.5, [0x3ddc63, 0xffffff], 10, 2, { life: 0.5, size: 0.3 });
  }
  // snow spray and the swish of the runners
  if (P.grounded && P.vx > 1) {
    S.sprayT -= dt;
    if (S.sprayT <= 0) { S.sprayT = 0.06; burst(P.x - 0.6, P.y + 0.08, 0.2 + Math.random() * 0.3, 0xffffff, 1, 0.8 + P.vx * 0.15, { life: 0.35, size: 0.22, up: 1 }); }
    S.swishT -= dt;
    if (S.swishT <= 0) { S.swishT = 0.3; noise(0.32, { vol: 0.012 + P.vx * 0.004, freq: 3000, type: 'highpass' }); }
  }
  P.onPlat = false;
  P.hidden = P.duck && P.grounded && P.vx < 0.4;      // stopped and lying flat in the snow
  afterMove(h);
}

// ---------- the finale: zoom out over the garden, the house and the Christmas tree ----------
let finale = null;
function startFinale() {
  state = 'finale'; stateT = 0;
  finale = { t: 0, cx: camera.position.x, cy: camera.position.y, cz: camera.position.z, lx: camX, ly: camYoff + 1.45, said: false };
  startCarol();
  setBubble(ui.bubbleW, null); ui.hud.classList.remove('on');
}
function updateFinale(dt) {
  const f = finale; f.t += dt;
  const k = sstep(0.8, 9.5, f.t);
  const ex = L.lv.len, ey = groundY(ex);
  camera.position.set(lerp(f.cx, ex + 6, k), lerp(f.cy, ey + 30, k), lerp(f.cz, 118, k));
  camera.lookAt(lerp(f.lx, ex + 8, k), lerp(f.ly, ey + 24, k), lerp(0, -14, k));
  if (f.t > 2.5 && !f.said) { f.said = true; showBanner(T.merry, 6); }
  if (Math.random() < 0.25) burst(ex + 3 + (Math.random() - 0.5) * 10, ey + 41.5 + (Math.random() - 0.5) * 3, -8, [0xffe066, 0xffffff], 1, 1.2, { life: 0.9, size: 0.8 });
  if (f.t > 10.5 && state === 'finale') { state = 'done'; showFinal(); }
}

// =====================================================================
// Human legs (the parent in pajamas!)
// =====================================================================
const human = new THREE.Group(); human.visible = false; scene.add(human);
const humanLegs = [];
(function buildHuman() {
  const pj = new THREE.MeshStandardMaterial({ map: TEX.pajama(), roughness: 0.9 });
  pj.map = pj.map.clone(); pj.map.needsUpdate = true; pj.map.repeat.set(2, 6);
  const skinM = M(0xf2c4a0), slip = M(0x8e5a9e, { roughness: 1 }), slipW = M(0xffffff, { roughness: 1 });
  for (const s of [0, 1]) {
    const leg = new THREE.Group(); leg.position.z = s ? -1.4 : -2.3; human.add(leg);
    cyl(leg, 0.95, 0.85, 16, 0.3, 9.6, 0, pj, 20);
    cyl(leg, 0.62, 0.6, 1.0, 0.25, 1.3, 0, skinM, 16);
    const sl = ball(leg, 1.7, 0.55, 0.8, -0.5, 0.5, 0, slip);
    ball(leg, 0.5, 0.35, 0.65, -1.6, 0.75, 0, slipW);
    humanLegs.push({ g: leg, sl });
  }
})();

// =====================================================================
// Particles
// =====================================================================
const parts = [];
for (let i = 0; i < 90; i++) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.spark(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.visible = false; scene.add(s);
  parts.push({ s, life: 0, max: 1, vx: 0, vy: 0, vz: 0, g: 0, size: 0.3 });
}
let partIdx = 0;
function burst(x, y, z, color, n, speed, opt) {
  opt = opt || {};
  for (let i = 0; i < n; i++) {
    const p = parts[partIdx++ % parts.length];
    const a = Math.random() * Math.PI * 2, b = (Math.random() - 0.5) * Math.PI;
    const v = speed * (0.5 + Math.random() * 0.6);
    p.vx = Math.cos(a) * Math.cos(b) * v; p.vy = Math.sin(b) * v + (opt.up || 0); p.vz = Math.sin(a) * Math.cos(b) * v * 0.5;
    p.s.position.set(x, y, z); p.life = p.max = (opt.life || 0.6) * (0.7 + Math.random() * 0.6);
    p.g = opt.g || 0; p.size = opt.size || 0.35;
    p.s.material.color.set(Array.isArray(color) ? color[i % color.length] : color);
    p.s.visible = true;
  }
}
function updateParts(dt) {
  for (const p of parts) {
    if (!p.s.visible) continue;
    p.life -= dt;
    if (p.life <= 0) { p.s.visible = false; continue; }
    p.vy -= p.g * dt;
    p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt;
    const k = p.life / p.max;
    p.s.material.opacity = k;
    const sz = p.size * (0.4 + k);
    p.s.scale.set(sz, sz, 1);
  }
}
// confetti for celebrations
const confetti = [];
for (let i = 0; i < 70; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.26), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
  m.visible = false; scene.add(m);
  confetti.push({ m, vx: 0, vy: 0, life: 0, rs: 0 });
}
function throwConfetti(x, y) {
  const cols = [0xff4d6d, 0xffd166, 0x06d6a0, 0x4cc9f0, 0xc77dff, 0xffffff];
  confetti.forEach((c, i) => {
    c.m.position.set(x + (Math.random() - 0.5) * 2, y, (Math.random() - 0.5) * 2);
    c.vx = (Math.random() - 0.5) * 6; c.vy = 6 + Math.random() * 6; c.life = 2.5 + Math.random();
    c.rs = (Math.random() - 0.5) * 12; c.m.material.color.set(cols[i % cols.length]); c.m.visible = true;
  });
}
function updateConfetti(dt) {
  for (const c of confetti) {
    if (!c.m.visible) continue;
    c.life -= dt; if (c.life <= 0) { c.m.visible = false; continue; }
    c.vy -= 9 * dt; c.vy = Math.max(c.vy, -2.2); c.vx *= 0.98;
    c.m.position.x += c.vx * dt; c.m.position.y += c.vy * dt;
    c.m.rotation.x += c.rs * dt; c.m.rotation.y += c.rs * 0.7 * dt;
  }
}

// =====================================================================
// Input (keyboard + multi-touch buttons with finger sliding)
// =====================================================================
const blankKeys = () => ({ left: false, right: false, jump: false, duck: false, up: false, down: false, ball: false });
const keys = blankKeys(), touchState = blankKeys(), kbState = blankKeys();
let jumpEdge = false, ballEdge = false;
const KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', ArrowDown: 'duck', KeyS: 'duck',
  KeyC: 'ball', KeyE: 'ball', ShiftLeft: 'ball', ShiftRight: 'ball' };
window.addEventListener('keydown', e => {
  const k = KEYMAP[e.code];
  if (k) {
    if (k === 'jump' && !kbState.jump) jumpEdge = true;
    if (k === 'ball' && !kbState.ball) ballEdge = true;
    kbState[k] = true; e.preventDefault();
  }
  if ((e.code === 'Escape' || e.code === 'KeyP') && (state === 'play')) pauseGame();
  else if ((e.code === 'Escape' || e.code === 'KeyP') && state === 'pause') resumeGame();
  if ((e.code === 'Enter' || e.code === 'Space') && state === 'title') startGame(defaultLevel());
  if (e.code === 'Enter' && state === 'done') nextLevel();
});
window.addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) kbState[k] = false; });

const ctlEls = Array.from(document.querySelectorAll('.ctl'));
const pointers = new Map();
function refreshTouch() {
  const next = blankKeys();
  for (const p of pointers.values()) {
    for (const el of ctlEls) {
      const r = el.getBoundingClientRect(), pad = 14;
      if (!r.width) continue;   // hidden button
      if (p.x >= r.left - pad && p.x <= r.right + pad && p.y >= r.top - pad && p.y <= r.bottom + pad) next[el.dataset.k] = true;
    }
  }
  if (next.jump && !touchState.jump) jumpEdge = true;
  if (next.ball && !touchState.ball) ballEdge = true;
  for (const k in next) touchState[k] = next[k];
  for (const el of ctlEls) el.classList.toggle('down', next[el.dataset.k]);
}
document.getElementById('controls').addEventListener('pointerdown', e => {
  if (!e.target.closest('.ctl')) return;
  e.preventDefault();
  initAudio();
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  refreshTouch();
});
window.addEventListener('pointermove', e => {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); refreshTouch();
});
const endPtr = e => { if (pointers.delete(e.pointerId)) refreshTouch(); };
window.addEventListener('pointerup', endPtr);
window.addEventListener('pointercancel', endPtr);
document.addEventListener('contextmenu', e => e.preventDefault());
function readInput() {
  for (const k in keys) keys[k] = kbState[k] || touchState[k];
}
function clearInput() {
  pointers.clear(); for (const k in touchState) touchState[k] = false;
  for (const k in kbState) kbState[k] = false;
  ctlEls.forEach(el => el.classList.remove('down'));
  jumpEdge = false; ballEdge = false;
}

// =====================================================================
// UI
// =====================================================================
const $ = id => document.getElementById(id);
const ui = {
  hud: $('hud'), controls: $('controls'), bearCount: $('bearCount'), bearTotal: $('bearTotal'), bearPill: $('bearPill'),
  gemPill: $('gemPill'), banner: $('banner'), excl: $('excl'), bubbleW: $('bubbleW'), bubbleH: $('bubbleH'),
  vignette: $('vignette'), fade: $('fade'),
  sTitle: $('sTitle'), sDone: $('sDone'), sPause: $('sPause'), sFinal: $('sFinal'),
  cDuck: $('cDuck'), cJump: $('cJump'), cRight: $('cRight'), sCine: $('sCine'), flash: $('flash'),
  cBall: $('cBall'), cUp: $('cUp'), cDown: $('cDown'), cLeft: $('cLeft'),
};
const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
function applyTexts() {
  T = TEXTS[save.lang];
  document.documentElement.lang = save.lang;
  $('tTitle').textContent = T.title; $('tPlay').textContent = T.play; $('tRotate').textContent = T.rotate;
  $('pauseTitle').textContent = T.pause; $('finalTitle').textContent = T.final;
  $('tKeys').textContent = isTouch ? '' : T.keys;
  $('btnLang').textContent = save.lang === 'de' ? 'EN' : 'DE';
  $('tGo').textContent = T.go;
  document.title = T.title;
}
$('btnLang').addEventListener('click', () => {
  initAudio(); SFX.tap();
  save.lang = save.lang === 'de' ? 'en' : 'de'; persist();
  applyTexts(); renderTitle();
});
applyTexts();

function gemSVG(cls) { return `<svg class="${cls || ''}"><use href="#i-gem"/></svg>`; }
function renderGemPill() {
  const base = Math.floor(levelIdx / 5) * 5;
  ui.gemPill.innerHTML = [0, 1, 2, 3, 4].map(k => gemSVG(save.gems[base + k] ? 'got' : (base + k === levelIdx ? 'cur' : ''))).join('');
}
function renderTitle() {
  const rows = $('lvlRow'); rows.innerHTML = '';
  let row = null;
  LEVELS.forEach((_, i) => {
    if (i % 5 === 0) {
      row = document.createElement('div'); row.className = 'row strip'; rows.appendChild(row);
      const lab = document.createElement('div'); lab.className = 'stripLab'; lab.textContent = ['🎅', '💪', '👑', '🛷'][i / 5]; row.appendChild(lab);
    }
    const b = document.createElement('button');
    const locked = i >= save.unlocked;
    b.className = 'lvl' + (locked ? ' locked' : '') + (save.gems[i] ? ' done' : '');
    b.innerHTML = locked ? `<svg><use href="#i-lock"/></svg><span class="num">${i + 1}</span>`
      : `${save.gems[i] ? gemSVG() : `<span class="num" style="font-size:28px">${i + 1}</span>`}<span class="bb"><svg><use href="#i-bear"/></svg>${save.best[i] || 0}</span>`;
    b.setAttribute('aria-label', T.levels[i]);
    if (!locked) b.addEventListener('click', () => { initAudio(); SFX.tap(); startGame(i); });
    row.appendChild(b);
  });
}
function setBubble(el, text, cls) {
  if (!text) { el.classList.remove('show'); el.dataset.t = ''; return; }
  if (el.dataset.t !== text) { el.textContent = text; el.dataset.t = text; el.className = 'bubble ' + (cls || ''); void el.offsetWidth; el.classList.add('show'); }
}
const tmpV = new THREE.Vector3();
function placeAt(el, x, y, z) {
  tmpV.set(x, y, z).project(camera);
  el.style.left = ((tmpV.x * 0.5 + 0.5) * window.innerWidth) + 'px';
  el.style.top = ((-tmpV.y * 0.5 + 0.5) * window.innerHeight) + 'px';
}
let bannerTimer = 0;
function showBanner(text, dur, small) {
  ui.banner.textContent = '';
  if (small) { const s = document.createElement('small'); s.textContent = small; ui.banner.appendChild(s); }
  ui.banner.appendChild(document.createTextNode(text));
  ui.banner.classList.add('show'); bannerTimer = dur || 2.2;
}
function showScreen(name) {
  for (const s of [ui.sTitle, ui.sDone, ui.sPause, ui.sFinal, ui.sCine]) s.classList.remove('on');
  if (name) ui[name].classList.add('on');
}
function fadeTo(cb) {
  ui.fade.classList.add('on');
  setTimeout(() => { cb(); setTimeout(() => ui.fade.classList.remove('on'), 60); }, 380);
}
function goFullscreen() {
  const d = document.documentElement;
  try {
    if (!document.fullscreenElement && d.requestFullscreen && isTouch) {
      d.requestFullscreen({ navigationUI: 'hide' }).then(() => {
        if (window.screen.orientation && window.screen.orientation.lock) window.screen.orientation.lock('landscape').catch(() => {});
      }).catch(() => {});
    }
  } catch (e) { /* ignore */ }
}

$('btnPlay').addEventListener('click', () => { initAudio(); SFX.tap(); startGame(defaultLevel()); });
$('btnPause').addEventListener('click', () => { SFX.tap(); pauseGame(); });
$('btnResume').addEventListener('click', () => { SFX.tap(); resumeGame(); });
$('btnRestart').addEventListener('click', () => { SFX.tap(); showScreen(null); restartLevel(); });
$('btnHome').addEventListener('click', () => { SFX.tap(); goHome(); });
$('btnHome2').addEventListener('click', () => { SFX.tap(); goHome(); });
$('btnHome3').addEventListener('click', () => { SFX.tap(); goHome(); });
$('btnRetry').addEventListener('click', () => { SFX.tap(); showScreen(null); restartLevel(); });
$('btnNext').addEventListener('click', () => { SFX.tap(); nextLevel(); });
$('btnCine').addEventListener('click', () => { SFX.tap(); finishTransform(); });
const btnMusic = $('btnMusic');
function renderMusicBtn() { btnMusic.classList.toggle('off', !save.music); }
btnMusic.addEventListener('click', () => { initAudio(); save.music = !save.music; persist(); renderMusicBtn(); });
renderMusicBtn();
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pauseGame(); });

// =====================================================================
// Game state
// =====================================================================
let state = 'title';     // title | play | pause | caught | fell | gem | transform | done
let stateT = 0;
const P = { x: 0, y: 0, vx: 0, vy: 0, face: 1, grounded: true, duck: false, duckT: 0, coyote: 0, jumpBuf: 0,
  runPh: 0, squash: 0, blink: 2, wasGround: true, hidden: false, onPlat: false, hang: null, launched: false,
  grabCD: 0, lastSwing: null, ball: false, ballK: 0, ballSpd: 0, inWall: false, roll: 0, caughtY: 0 };
const PW = 0.56, PH = 1.05, PH_DUCK = 0.55, HANG = 0.92;
const GRAV = 32, JUMP_V = 11.3, SPEED = 5.3, PUMP = 1.7, MAX_SWING = 1.15;
let ev = null;              // current light event
let lightLvl = 0, lightTarget = 0;
let shake = 0;
let camX = 0, camYoff = 0;
let clock = 0;
let gemAnim = null;
let cine = null;            // transformation cut-scene

function isSuper() { return levelIdx >= 5; }
function isKing() { return levelIdx >= 10 && levelIdx < 15; }   // the crown ball is for digging (world 3)
function defaultLevel() {
  for (let i = 0; i < LEVELS.length; i++) if (!save.gems[i] && i < save.unlocked) return i;
  return 0;
}
function resetPlayer() {
  Object.assign(P, { x: 0, y: 0, vx: 0, vy: 0, face: 1, grounded: true, duck: false, duckT: 0, coyote: 0, jumpBuf: 0, squash: 0,
    hidden: false, onPlat: false, hang: null, launched: false, grabCD: 0, lastSwing: null, restarting: false,
    ball: false, ballK: 0, ballSpd: 0, inWall: false });
  ui.controls.classList.remove('ball');
  ev = null; lightLvl = 0; lightTarget = 0; human.visible = false; gemAnim = null;
  setBubble(ui.bubbleW, null); setBubble(ui.bubbleH, null);
  ui.excl.style.display = 'none'; ui.vignette.style.opacity = 0;
  W.root.rotation.z = 0;
  finale = null; car.visible = false; P.crash = null; P.respawning = false;
  if (L && L.sled) P.y = groundY(0);
}
function loadLevel(i) {
  levelIdx = i;
  endCine();
  buildLevel(i);
  ui.controls.classList.toggle('king', isKing());
  resetPlayer();
  camX = cameraTargetX(); camYoff = L.sled ? P.y : 0;
  ui.bearCount.textContent = '0'; ui.bearTotal.textContent = L.bearTotal;
  renderGemPill();
}
function startGame(i) {
  goFullscreen();
  fadeTo(() => {
    showScreen(null);
    loadLevel(i);
    state = 'play'; stateT = 0;
    ui.hud.classList.add('on');
    ui.controls.classList.toggle('on', isTouch);
    clearInput();
    showBanner(`${i + 1}. ${T.levels[i]}`);
  });
}
function restartLevel() {
  fadeTo(() => {
    loadLevel(levelIdx);
    state = 'play'; stateT = 0;
    clearInput();
    ui.controls.classList.toggle('on', isTouch);
    showBanner(T.again, 1.2);
  });
}
function nextLevel() {
  if (levelIdx + 1 < LEVELS.length) startGame(levelIdx + 1);
  else goHome();
}
function goHome() {
  fadeTo(() => {
    stopCarol();
    state = 'title'; cine = null;
    ui.hud.classList.remove('on'); ui.controls.classList.remove('on');
    loadLevel(defaultLevel());
    renderTitle(); showScreen('sTitle');
  });
}
function pauseGame() {
  if (state !== 'play') return;
  state = 'pause'; showScreen('sPause'); clearInput();
}
function resumeGame() {
  if (state !== 'pause') return;
  showScreen(null); state = 'play'; clearInput();
}

// =====================================================================
// Physics & gameplay
// =====================================================================
function onFloorAt(x) {
  for (const [a, b] of L.segs) if (x >= a - 0.05 && x <= b + 0.05) return true;
  return false;
}
function overlaps(x, y, h, s) {
  return x + PW / 2 > s.x0 + 0.001 && x - PW / 2 < s.x1 - 0.001 && y + h > s.y0 + 0.001 && y < s.y1 - 0.001;
}
// height of whatever is below (floor, obstacle or tree branch)
function supportY(x, y) {
  if (L.sled) { const g = groundY(x); return g > -40 ? g : -50; }
  let gy = onFloorAt(x) ? 0 : -50;
  for (const s of L.solids) if (x > s.x0 && x < s.x1 && s.y1 <= y + 0.01) gy = Math.max(gy, s.y1);
  for (const p of L.platforms) if (x > p.x0 && x < p.x1 && p.y <= y + 0.01) gy = Math.max(gy, p.y);
  const G = L.grid;
  if (G) {
    const i = Math.floor((x - G.x0) / CS);
    if (i >= 0 && i < G.nx) {
      for (let j = Math.min(G.ny - 1, Math.floor((y + 0.01) / CS) - 1); j >= 0; j--) {
        const v = G.c[j * G.nx + i];
        if (v && (v !== TUNNEL || P.ball)) { gy = Math.max(gy, (j + 1) * CS); break; }
      }
    }
  }
  return gy;
}

function updatePlayer(dt) {
  readInput();
  if (L.sled) { ballEdge = false; updateSled(dt); return; }
  if (ballEdge) { ballEdge = false; if (isKing() && !P.hang) toggleBall(); }
  if (P.ball) { updateBall(dt); return; }
  if (jumpEdge) { P.jumpBuf = 0.16; jumpEdge = false; }
  P.jumpBuf -= dt;
  P.grabCD -= dt;
  if (P.hang) { updateHang(dt); afterMove(PH); return; }

  // on a tree branch "duck" means: let go and drop down
  if (keys.duck && P.grounded && P.onPlat) { P.grounded = false; P.onPlat = false; P.vy = -2; SFX.hide(); }
  const wantDuck = keys.duck && P.grounded;
  if (wantDuck && !P.duck) SFX.hide();
  P.duck = wantDuck;

  let dir = 0;
  if (!P.duck) { if (keys.left) dir -= 1; if (keys.right) dir += 1; }
  if (dir) P.face = dir;
  const target = dir * SPEED;
  if (P.launched && !P.grounded) {
    // flying off a swing: keep the momentum, steering only brakes a little
    if (dir && Math.sign(dir) !== Math.sign(P.vx)) P.vx = damp(P.vx, target, 5, dt);
    else if (dir && Math.abs(P.vx) < SPEED) P.vx = damp(P.vx, target, 6, dt);
  } else {
    P.vx = damp(P.vx, target, P.grounded ? 18 : 9, dt);
  }
  if (Math.abs(P.vx) < 0.02) P.vx = 0;

  // jump
  P.coyote = P.grounded ? 0.12 : P.coyote - dt;
  if (P.jumpBuf > 0 && P.coyote > 0 && !P.duck) {
    P.vy = JUMP_V; P.grounded = false; P.coyote = 0; P.jumpBuf = 0; P.squash = -0.25;
    SFX.jump();
    burst(P.x, P.y + 0.1, 0.2, 0xffffff, 5, 1.5, { life: 0.35, size: 0.25 });
  }
  P.vy -= GRAV * dt;
  if (P.vy < -18) P.vy = -18;

  const h = P.duck ? PH_DUCK : PH;
  // horizontal
  P.x += P.vx * dt;
  for (const s of L.solids) {
    if (overlaps(P.x, P.y, h, s)) {
      if (P.vx > 0) P.x = s.x0 - PW / 2 - 0.002; else if (P.vx < 0) P.x = s.x1 + PW / 2 + 0.002;
      P.vx = 0;
    }
  }
  if (L.grid && P.vx) {
    let lim = null;
    forCells(P.x - PW / 2, P.x + PW / 2, P.y, P.y + h, (i, j, v) => {
      if (v === TUNNEL) return;      // dug tunnels are empty space for the Wichtel
      const cx0 = L.grid.x0 + i * CS;
      lim = P.vx > 0 ? Math.min(lim == null ? 1e9 : lim, cx0) : Math.max(lim == null ? -1e9 : lim, cx0 + CS);
    });
    if (lim != null) { P.x = P.vx > 0 ? lim - PW / 2 - 0.002 : lim + PW / 2 + 0.002; P.vx = 0; }
  }
  P.x = clamp(P.x, L.minX + PW / 2, L.maxX - PW / 2);
  if (P.y < -0.05) {   // inside a hole, the hole walls hold you
    for (const [a, b] of L.gaps) {
      if (P.x > a - 0.3 && P.x < b + 0.3) { P.x = clamp(P.x, a + PW / 2 - 0.05, b - PW / 2 + 0.05); break; }
    }
  }
  // vertical
  const prevY = P.y;
  P.y += P.vy * dt;
  let ground = false, plat = false;
  for (const s of L.solids) {
    if (overlaps(P.x, P.y, h, s)) {
      if (P.vy <= 0 && prevY >= s.y1 - 0.05) { P.y = s.y1; P.vy = 0; ground = true; }
      else if (P.vy > 0) { P.y = s.y0 - h - 0.001; P.vy = 0; }
    }
  }
  if (L.grid) {
    let top = null, bot = null;
    // look a hair below the feet so standing exactly on a floor counts as standing (no flicker)
    forCells(P.x - PW / 2, P.x + PW / 2, P.y - (P.vy <= 0 ? 0.015 : 0), P.y + h, (i, j, v) => {
      if (v === TUNNEL) return;      // he falls into holes the ball has dug
      const y0 = j * CS, y1 = y0 + CS;
      if (P.vy <= 0 && prevY >= y1 - 0.05) top = Math.max(top == null ? -1e9 : top, y1);
      else if (P.vy > 0) bot = Math.min(bot == null ? 1e9 : bot, y0);
    });
    if (top != null) { P.y = top; P.vy = 0; ground = true; }
    else if (bot != null) { P.y = bot - h - 0.001; P.vy = 0; }
  }
  if (!ground && P.vy <= 0 && !keys.duck) {
    for (const pl of L.platforms) {
      if (P.x > pl.x0 && P.x < pl.x1 && prevY >= pl.y - 0.02 && P.y < pl.y) { P.y = pl.y; P.vy = 0; ground = true; plat = true; break; }
    }
  }
  if (!ground && P.vy <= 0 && prevY >= -0.001 && P.y < 0 && onFloorAt(P.x)) { P.y = 0; P.vy = 0; ground = true; }
  if (ground && !P.wasGround) {
    P.squash = 0.22; SFX.land(); P.launched = false;
    burst(P.x, P.y + 0.05, 0.2, 0xcfd8ff, 4, 1.2, { life: 0.3, size: 0.22 });
  }
  P.grounded = ground; P.wasGround = ground; P.onPlat = plat;
  P.hidden = P.duck && P.grounded && !P.onPlat;

  if (!P.grounded && L.swings.length && isSuper()) tryGrab();
  afterMove(h);
}

// ---------- the golden ball (world 3) ----------
const BS = 0.96, ROLL_SPEED = 4.6, TUN_SPEED = 3.9, DIG_SPEED = 2.7;
function setBallUI() { ui.controls.classList.toggle('ball', P.ball); }
function toggleBall() {
  if (!P.ball) {
    P.ball = true; P.duck = false; P.vx *= 0.5; P.inWall = false;
  } else {
    // only when there is room to stand up (not inside a wall)
    let blocked = false;
    forCells(P.x - PW / 2, P.x + PW / 2, P.y, P.y + PH, (i, j, v) => { if (v !== TUNNEL) { blocked = true; return false; } });
    for (const s of L.solids) if (overlaps(P.x, P.y, PH, s)) blocked = true;
    if (blocked) { SFX.nope(); burst(P.x, P.y + 0.5, 0.5, 0xffffff, 3, 1, { life: 0.3, size: 0.2 }); return; }
    P.ball = false; P.vy = Math.max(P.vy, 0); P.grounded = false; P.wasGround = true;
  }
  SFX.morph(P.ball);
  burst(P.x, P.y + 0.5, 0.4, [0xffd166, 0xffffff, 0xff4d6d], 14, 3, { life: 0.5, size: 0.3 });
  setBallUI();
}
function ballInWall() {
  let r = false;
  forCells(P.x - BS / 2, P.x + BS / 2, P.y, P.y + BS, (i, j, v) => { if (v === DIRT || v === TUNNEL) { r = true; return false; } });
  return r;
}
function ballProbe(x, y) {
  const x0 = x - BS / 2, x1 = x + BS / 2, y1 = y + BS, r = { block: false, dirt: false, tun: false };
  if (x0 < L.minX - 0.3 || x1 > L.maxX + 0.3) r.block = true;
  if (y < -0.001 && onFloorAt(x)) r.block = true;          // the house floor (holes let you through)
  forCells(x0, x1, y, y1, (i, j, v) => { if (v === PIPE) { r.block = true; return false; } if (v === DIRT) r.dirt = true; else r.tun = true; });
  for (const s of L.solids) if (x1 > s.x0 + 0.001 && x0 < s.x1 - 0.001 && y1 > s.y0 + 0.001 && y < s.y1 - 0.001) r.block = true;
  return r;
}
// move along one axis in small steps, digging through dirt (falling never digs). Returns true when blocked.
function ballAxis(axis, dist, fall) {
  const n = Math.max(1, Math.ceil(Math.abs(dist) / 0.04)), st = dist / n;
  for (let k = 0; k < n; k++) {
    const nx = axis === 'x' ? P.x + st : P.x, ny = axis === 'y' ? P.y + st : P.y;
    const r = ballProbe(nx, ny);
    if (r.block || (fall && (r.dirt || r.tun))) return true;
    if (r.dirt) forCells(nx - BS / 2, nx + BS / 2, ny, ny + BS, (i, j, v) => { if (v === DIRT) digCell(i, j); });
    P.x = nx; P.y = ny;
  }
  return false;
}
function ballSnap(axis, dt) {   // keep tunnels neat: line up with the 0.5 grid
  const v = axis === 'x' ? P.x : P.y;
  // sideways: line up deeper into the wall (the way he is facing), up/down: nearest row
  const t = axis === 'x' ? (P.face > 0 ? Math.ceil(v * 2 - 0.15) : Math.floor(v * 2 + 0.15)) / 2 : Math.round(v * 2) / 2;
  if (Math.abs(t - v) > 0.002) ballAxis(axis, clamp(t - v, -TUN_SPEED * dt, TUN_SPEED * dt));
}
function updateBall(dt) {
  jumpEdge = false; P.jumpBuf = 0;
  if (L.grid) L.grid.sndT -= dt;
  const dx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  const dy = ((keys.up || keys.jump) ? 1 : 0) - ((keys.down || keys.duck) ? 1 : 0);
  const ox = P.x, oy = P.y, wasIn = P.inWall;
  if (dx) P.face = dx;
  P.inWall = ballInWall();
  if (P.inWall) {
    // inside a wall: no gravity, dig in all four directions
    P.vx = 0; P.vy = 0; P.launched = false; P.grounded = true;
    if (dy) {
      ballSnap('x', dt);
      const spd = ballProbe(P.x, P.y + dy * 0.06).dirt ? DIG_SPEED : TUN_SPEED;
      ballAxis('y', dy * spd * dt);
    } else if (dx) {
      ballSnap('y', dt);
      const spd = ballProbe(P.x + dx * 0.06, P.y).dirt ? DIG_SPEED : TUN_SPEED;
      ballAxis('x', dx * spd * dt);
    }
    P.inWall = ballInWall();
    if (wasIn && !P.inWall && P.y > oy + 0.001) { P.vy = 3.5; P.grounded = false; }   // pop out of the floor
  } else {
    // in a room: roll and fall
    const below = ballProbe(P.x, P.y - 0.06);
    if (dy < 0 && P.grounded && (below.dirt || below.tun) && !below.block) {
      ballSnap('x', dt);
      ballAxis('y', -DIG_SPEED * dt);
      P.vx = 0;
    } else {
      if (dy > 0 && P.grounded) {   // a little hop – holding ▲ digs into the ceiling
        P.vy = 8.5; P.grounded = false; SFX.jump(); P.squash = -0.2;
      }
      P.vx = damp(P.vx, dx * ROLL_SPEED, P.grounded ? 10 : 5, dt);
      if (Math.abs(P.vx) < 0.02) P.vx = 0;
      if (P.vx && ballProbe(P.x + Math.sign(P.vx) * 0.06, P.y).dirt) P.vx = clamp(P.vx, -DIG_SPEED, DIG_SPEED);
      if (P.vx && ballAxis('x', P.vx * dt)) P.vx = 0;
    }
    P.inWall = ballInWall();
    if (!P.inWall) {
      P.vy = Math.max(P.vy - GRAV * dt, -18);
      const vy = P.vy;
      const hit = ballAxis('y', vy * dt, !(vy > 0 && dy > 0));
      if (hit && vy <= 0) {
        for (let k = 0; k < 10 && !ballAxis('y', -0.004, true); k++);   // settle exactly on the ground
        if (!P.grounded && vy < -3) { SFX.land(); burst(P.x, P.y + 0.05, 0.3, 0xffe08a, 4, 1.2, { life: 0.3, size: 0.22 }); }
        P.vy = 0; P.grounded = true;
      } else if (hit) { P.vy = 0; }
      else P.grounded = false;
    }
  }
  if (P.y < -0.05) {   // inside a hole, the hole walls hold the ball
    for (const [a, b] of L.gaps) if (P.x > a - 0.3 && P.x < b + 0.3) { P.x = clamp(P.x, a + BS / 2 - 0.05, b - BS / 2 + 0.05); break; }
  }
  const mv = Math.hypot(P.x - ox, P.y - oy);
  P.roll += (P.x - ox) / 0.42 + (P.y - oy) / 0.42 * (P.face || 1) * 0.6;
  P.ballSpd = mv / Math.max(dt, 1e-4);
  P.duck = false; P.onPlat = false;
  P.hidden = P.ballSpd < 0.3;       // a still ornament – nobody notices. Moving? Caught!
  afterMove(BS);
}

function afterMove(h) {
  if (!L.sled && P.y < -2.6) {   // fell into a hole
    state = 'fell'; stateT = 0; SFX.fall();
    setBubble(ui.bubbleW, T.fell, 'big');
    return;
  }
  for (const b of L.bears) {
    if (b.got) continue;
    if (Math.abs(b.x - P.x) < PW / 2 + 0.3 && b.y > P.y - 0.3 && b.y < P.y + h + 0.35) {
      b.got = true; b.m.visible = false;
      L.bearCount++;
      SFX.bear(L.bearCount);
      burst(b.x, b.y, 0, [b.color, 0xffffff], 10, 2.5, { life: 0.5 });
      ui.bearCount.textContent = L.bearCount;
      ui.bearPill.classList.remove('pop'); void ui.bearPill.offsetWidth; ui.bearPill.classList.add('pop');
    }
  }
  const gp = L.gemPos;
  if (Math.abs(P.x - gp.x) < 0.8 && P.y < gp.y + 0.8 && P.y > gp.y - (L.grid ? 1.3 : 2.3)) winLevel();
}

// ---------- Super-Wichtel swinging ----------
function tryGrab() {
  for (const sw of L.swings) {
    if (sw === P.lastSwing && P.grabCD > 0) continue;
    const rx = sw.ax + sw.r * Math.sin(sw.th), ry = sw.ay - sw.r * Math.cos(sw.th);
    if (Math.abs(P.x - rx) < 0.7 && Math.abs(P.y + HANG - ry) < 0.75) {
      const R = sw.r + HANG, th = sw.th;
      const w = (P.vx * Math.cos(th) + P.vy * Math.sin(th)) / R + sw.w * 0.5;
      P.hang = { sw, ax: sw.ax, ay: sw.ay, r: sw.r, th, w: clamp(w, -2.2, 2.2) };
      P.launched = false; P.duck = false; P.vx = 0; P.vy = 0;
      SFX.grab();
      burst(rx, ry, 0.2, 0xffe08a, 8, 1.5, { life: 0.4, size: 0.25 });
      return;
    }
  }
}
function updateHang(dt) {
  const s = P.hang;
  const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  s.w += -(GRAV / s.r) * Math.sin(s.th) * dt;
  // pumping: holding a direction adds energy while moving that way (up to a maximum swing)
  const ampCos = Math.cos(s.th) - s.w * s.w * s.r / (2 * GRAV);
  if (dir && (Math.abs(s.w) < 0.05 || Math.sign(s.w) === dir) && ampCos > Math.cos(MAX_SWING)) s.w += dir * PUMP * dt;
  s.w *= 1 - 0.04 * dt;
  const prevTh = s.th;
  s.th += s.w * dt;
  if (Math.abs(s.th) > 1.45) { s.th = Math.sign(s.th) * 1.45; s.w = 0; }
  if (Math.sign(prevTh) !== Math.sign(s.th) && Math.abs(s.w) > 0.8) SFX.whoosh(Math.min(1, Math.abs(s.w) / 2.6));
  if (Math.abs(s.w) > 0.15) P.face = Math.sign(s.w);
  const R = s.r + HANG;
  P.x = s.ax + R * Math.sin(s.th); P.y = s.ay - R * Math.cos(s.th);
  P.vx = 0; P.vy = 0; P.grounded = false; P.duck = false; P.hidden = false; P.onPlat = false;
  if (P.jumpBuf > 0) { P.jumpBuf = 0; releaseSwing(true); }
  else if (keys.duck) releaseSwing(false);
}
function releaseSwing(jump) {
  const s = P.hang;
  const v = s.w * s.r * 0.85;          // the bigger the swing, the faster (and further) you fly
  P.vx = v * Math.cos(s.th);
  P.vy = v * Math.sin(s.th) + (jump ? 3.2 : 0);
  s.sw.th = s.th; s.sw.w = s.w;
  P.hang = null; P.lastSwing = s.sw; P.grabCD = 0.45; P.launched = true; P.coyote = 0; P.wasGround = false;
  if (jump) { SFX.jump(); P.squash = -0.2; burst(P.x, P.y + 1, 0.2, 0xffffff, 6, 2, { life: 0.35, size: 0.25 }); }
}
function updateSwings(dt) {
  for (const sw of L.swings) {
    if (P.hang && P.hang.sw === sw) { sw.th = P.hang.th; sw.w = P.hang.w; }
    else {
      sw.w += (-(GRAV / sw.r) * Math.sin(sw.th) + Math.sin(clock * 1.3 + sw.ax) * 0.03) * dt;
      sw.w *= 1 - 0.5 * dt;
      sw.th += sw.w * dt;
    }
    sw.pivot.rotation.z = sw.th;
  }
}

function winLevel() {
  state = 'gem'; stateT = 0;
  SFX.gem();
  ev = null; lightTarget = 0; human.visible = false; P.hang = null; P.ball = false; setBallUI();
  setBubble(ui.bubbleH, null); ui.excl.style.display = 'none'; ui.vignette.style.opacity = 0;
  burst(L.gemPos.x, L.gemPos.y + 0.2, 0, [0x7fe7ff, 0xffffff, 0xffd166], 40, 5, { life: 1.0, size: 0.45 });
  gemAnim = { t: 0, from: L.gem.g.position.clone(), gy: supportY(P.x, P.y) };
  setBubble(ui.bubbleW, T.super[Math.floor(Math.random() * T.super.length)], 'big');
  const i = levelIdx;
  save.gems[i] = true;
  save.best[i] = Math.max(save.best[i] || 0, L.bearCount);
  save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, i + 2));
  persist();
  renderGemPill();
  ui.controls.classList.remove('on');
}

// ---------- the light event: footsteps → light on → hide! → light off ----------
function updateEvent(dt) {
  const lv = L.lv;
  if (!ev) {
    for (let i = 0; i < lv.lights.length; i++) {
      const l = lv.lights[i];
      const inside = typeof l === 'number' ? P.x > l : l.car ? P.x > l.x : (P.x > l[0] && P.x < l[1] && P.y > l[2] - 0.1 && P.y < l[3]);
      if (!L.lightsDone[i] && inside) {
        L.lightsDone[i] = true;
        ev = { phase: 'warn', t: 0, stepT: 0.1, fy: typeof l === 'number' || l.car ? 0 : l[2], car: !!l.car, ax: P.x + 6 };
        if (ev.car) car.visible = true;
        return;
      }
    }
    // at the big tree, the grown-up comes again and again
    const ct = lv.climbTree;
    if (ct && P.x > ct.x - 6) {
      L.treeT = (L.treeT == null ? ct.every - 4 : L.treeT) + dt;
      if (L.treeT >= ct.every) { L.treeT = 0; ev = { phase: 'warn', t: 0, stepT: 0.1, fy: 0 }; }
    }
    return;
  }
  ev.t += dt;
  const WARN = lv.warn, ON = 3.8;
  if (ev.phase === 'warn') {
    ev.stepT -= dt;
    if (ev.stepT <= 0) {
      const k = ev.t / WARN;
      if (ev.car) { shake = 0.02 + 0.05 * k; ev.stepT = 0.2; }   // a car is coming… (engine sound: updateCar)
      else { SFX.step(0.18 + 0.4 * k); shake = 0.05 + 0.12 * k; ev.stepT = 0.5 - 0.15 * k; }
    }
    if (ev.t >= WARN) {
      ev.phase = 'on'; ev.t = 0; SFX.click();
      if (!ev.car) ev.ax = P.x;
      ev.walkPh = 0; ev.stepSoundT = 0;
      if (ev.car) car.visible = true; else human.visible = true;
    }
  } else if (ev.phase === 'on') {
    lightTarget = 1;
    if (ev.t > 0.4 && !P.hidden && state === 'play') { getCaught(); return; }
    if (ev.t >= ON) { ev.phase = 'off'; ev.t = 0; SFX.click(); }
  } else if (ev.phase === 'off') {
    lightTarget = 0;
    if (ev.t > (ev.car ? 1.2 : 0.9)) { ev = null; human.visible = false; car.visible = false; }
  }
}
function getCaught() {
  state = 'caught'; stateT = 0;
  SFX.caught();
  P.hang = null; P.launched = false;
  if (P.ball) { P.ball = false; setBallUI(); }
  P.caughtY = supportY(P.x, P.y + 0.01);
  P.vy = 7; P.grounded = false; P.duck = false;
  setBubble(ui.bubbleH, T.caught, 'alarm');
  ui.vignette.style.opacity = 1;
  if (ev) ev.caught = true;
}

// human legs walking behind the Wichtel while the light is on
function updateHuman(dt) {
  if (!human.visible || !ev || ev.car) return;
  const t = ev.phase === 'on' ? ev.t : ev.phase === 'off' ? 3.8 + ev.t : 0;
  let x, walking;
  const a = ev.ax;
  if (ev.caught) { x = damp(human.position.x, P.x + 2.6, 4, dt); walking = Math.abs(x - (P.x + 2.6)) > 0.4; }
  else if (t < 1.1) { x = lerp(a + 13, a + 1.8, t / 1.1); walking = true; }
  else if (t < 2.7) { x = a + 1.8; walking = false; }
  else { x = lerp(a + 1.8, a - 16, Math.min(1, (t - 2.7) / 1.8)); walking = true; }
  human.position.x = x;
  if (L.sled) { const hy = groundY(x); if (hy > -40) human.position.y = hy; } else human.position.y = ev.fy || 0;
  if (walking) {
    ev.walkPh += dt * 9;
    ev.stepSoundT -= dt;
    if (ev.stepSoundT <= 0) { SFX.step(0.3); ev.stepSoundT = Math.PI / 9; shake = 0.12; }
  } else {
    ev.walkPh = damp(ev.walkPh, Math.round(ev.walkPh / Math.PI) * Math.PI, 8, dt);
  }
  humanLegs.forEach((l, i) => {
    const ph = ev.walkPh + i * Math.PI;
    l.g.position.x = Math.sin(ph) * 1.1;
    l.g.position.y = Math.max(0, Math.cos(ph)) * (walking ? 0.8 : 0);
  });
  const looking = !ev.caught && t >= 1.1 && t < 2.7;
  if (looking) { setBubble(ui.bubbleH, P.hidden ? T.hmm : T.who); }
  else if (!ev.caught) setBubble(ui.bubbleH, null);
  if (ui.bubbleH.classList.contains('show')) placeAt(ui.bubbleH, ev.caught ? P.x + 1.2 : x, ev.caught ? P.y + 3.6 : 5.6 + camYoff, ev.caught ? 0 : -1.8);
}

// =====================================================================
// Transformation cut-scene: the 5 diamonds turn him into SUPER-WICHTEL (and later: a king)
// =====================================================================
function elastic(x) { return x <= 0 ? 0 : x >= 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * (2 * Math.PI / 3)) + 1; }
function flash() {
  const f = ui.flash;
  f.style.transition = 'none'; f.style.opacity = 1; void f.offsetWidth;
  f.style.transition = ''; f.style.opacity = 0;
}
// plain colour stage: the Wichtel flies in from far away and grows; the diamonds circle him; BOOM – new colour!
const CINE = {
  super: { a: 0x1b2a6b, b: 0xffc93c, gem: 0 },
  king: { a: 0x3d1a5c, b: 0xf2b705, gem: 5 },
  sled: { a: 0x174a7c, b: 0xbfe6ff, gem: 10 },
};
const rays = new THREE.Mesh(new THREE.PlaneGeometry(44, 44),
  new THREE.MeshBasicMaterial({ map: TEX.rays(), color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false }));
rays.visible = false; scene.add(rays);
function startTransform(kind) {
  state = 'transform'; stateT = 0;
  const gy = gemAnim ? gemAnim.gy : P.y;
  cine = { kind, t: 0, gems: [], gy, cx: P.x, boom: false, shown: false, z: -70, s: 0.25, spin: 0 };
  P.vx = 0; P.vy = 0; P.hang = null; P.duck = false; P.ball = false; P.grounded = true;
  ev = null; lightTarget = 0; lightLvl = 0; human.visible = false;
  setBubble(ui.bubbleW, null); setBubble(ui.bubbleH, null);
  ui.hud.classList.remove('on'); ui.controls.classList.remove('on');
  levelGroup.visible = false; W.shadow.visible = false;
  ui.banner.classList.add('onStage');
  for (const c of confetti) c.m.visible = false;
  scene.background.set(CINE[kind].a); scene.fog.color.set(CINE[kind].a); scene.fog.near = 12; scene.fog.far = 70;
  flash();
  for (let i = 0; i < 5; i++) { const g = makeGem(); g.g.visible = false; scene.add(g.g); cine.gems.push(g); }
  SFX.whoosh(1); SFX.power(1.2);
}
function updateTransform(dt) {
  const c = cine; c.t += dt; const t = c.t, cx = c.cx;
  // 1) flies in from the far background, spinning and growing
  const k = clamp((t - 0.2) / 1.9, 0, 1), e = 1 - Math.pow(1 - k, 3);
  const pulse = c.boom ? 1 + 0.18 * (1 - elastic(clamp((t - 4.6) / 0.9, 0, 1))) : 1;
  c.z = lerp(-70, 0, e); c.s = lerp(0.25, 1.6, e) * pulse; c.spin = (1 - e) * Math.PI * 4;
  if (k > 0 && k < 1 && Math.random() < 0.5) burst(cx + (Math.random() - 0.5) * c.s, c.gy + Math.random() * c.s * 1.5, c.z, 0xffffff, 1, 0.6, { life: 0.5, size: 0.3 });
  if (!c.skill) { P.x = cx; P.y = c.gy - 0.45 + Math.sin(t * 2.2) * 0.08 * e; }
  // 2) the five diamonds of this world circle him and fly into him
  const cy = P.y + 0.8 * c.s;
  const appear = clamp((t - 2.0) / 0.5, 0, 1), conv = clamp((t - 4.0) / 0.6, 0, 1);
  c.gems.forEach((g, i) => {
    if (c.boom) return;
    g.g.visible = t > 2.0;
    const ang = i * Math.PI * 0.4 + t * (1.0 + t * 0.9);
    const rad = 1.7 * c.s * appear * (1 - conv * conv);
    g.g.position.set(cx + Math.cos(ang) * rad, cy + Math.sin(t * 2 + i) * 0.2 - conv * 0.3, Math.sin(ang) * rad * 0.8 + 0.5);
    g.g.scale.setScalar(0.5 * appear * (1 - conv * 0.6));
    g.gem.rotation.y += dt * 5;
    if (g.g.visible && Math.random() < 0.3) burst(g.g.position.x, g.g.position.y, g.g.position.z, 0xffffff, 1, 0.5, { life: 0.6, size: 0.25 });
  });
  const col = CINE[c.kind];
  if (!c.boom && t >= 4.6) {
    // 3) BOOM – new colour, light rays, confetti
    c.boom = true;
    c.gems.forEach(g => scene.remove(g.g));
    flash(); SFX.boom(); shake = 0.3;
    scene.background.set(col.b); scene.fog.color.set(col.b);
    rays.visible = true;
    burst(cx, cy, -1.6, [0xffffff, 0xffd166, 0xff4d6d, 0x7fe7ff], 50, 7, { life: 1.1, size: 0.5 });   // behind him, not on his face
    throwConfetti(cx, c.gy + 4.5);
    showBanner(c.kind === 'super' ? T.superName : c.kind === 'king' ? T.king : T.sledName, 6);
  }
  const tk = c.boom ? elastic(clamp((t - 4.6) / 1.0, 0, 1)) : 0;
  W.superT = c.kind === 'super' ? tk : 1;
  W.crownT = c.kind === 'king' ? tk : c.kind === 'sled' ? 1 : 0;
  W.sledT = c.kind === 'sled' ? tk : 0;
  if (c.boom) {
    rays.position.set(cx, cy, -6);
    rays.rotation.z += dt * 0.3;
    rays.material.opacity = damp(rays.material.opacity, 0.5, 3, dt);
    if (Math.random() < 0.25) { const a = Math.random() * 6.28, r = 1.6 * c.s; burst(cx + Math.cos(a) * r, cy + Math.sin(a) * r, -1.2, [0xffffff, 0xffd166], 1, 0.8, { life: 0.7, size: 0.3 }); }
    if (c.kind === 'sled' && Math.random() < 0.7) burst(cx + (Math.random() - 0.5) * 12, c.gy + 5.5, (Math.random() - 0.5) * 3, 0xffffff, 1, 0.15, { life: 3, size: 0.28, g: 0.6 });
  }
  if (c.boom && c.kind !== 'sled') showSkill(c, t, dt);
  if (t > (c.kind === 'sled' ? 6.3 : c.kind === 'king' ? 10.0 : 9.0) && !c.shown && state === 'transform') { c.shown = true; showScreen('sCine'); }
}
// after the change, he shows off his new power: swinging on a rope, or rolling up into the Kronenball
const CINE_R = 2.25;   // rope length (before scaling)
function buildCineRope() {
  const g = new THREE.Group();
  const tex = TEX.candy().clone(); tex.needsUpdate = true; tex.repeat.set(1, CINE_R * 2);
  cyl(g, 0.045, 0.045, CINE_R + 6, 0, -CINE_R / 2 + 3, 0, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), 8);
  const gold = M(0xffd166, { metalness: 0.6, roughness: 0.3, emissive: 0x553300 });
  add(g, new THREE.TorusGeometry(0.2, 0.05, 10, 24), gold, 0, -CINE_R - 0.17, 0);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow(), color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.position.set(0, -CINE_R - 0.17, 0); glow.scale.set(1.1, 1.1, 1); g.add(glow);
  g.visible = false; scene.add(g);
  return g;
}
function showSkill(c, t, dt) {
  const T0 = 6.6, base = c.gy - 0.45, s = c.s;
  if (t < T0) return;
  if (!c.skill) { c.skill = true; showBanner(c.kind === 'super' ? T.skillSwing : T.skillBall, 30, T.newSkill); }
  if (c.kind === 'super') {
    // a candy rope comes down, he hops up, grabs the ring and swings
    if (!c.rope) c.rope = buildCineRope();
    const R = (CINE_R + HANG) * s, py = base + R, rope = c.rope;
    rope.visible = true; rope.scale.setScalar(s);
    const down = clamp((t - T0) / 0.6, 0, 1);
    rope.position.set(c.cx, py + 7 * (1 - down * (2 - down)), 0);
    if (t < 7.5) {
      const k = clamp((t - 7.2) / 0.3, 0, 1);
      P.y = base + Math.sin(Math.PI * k) * 0.45; P.x = c.cx; rope.rotation.z = 0;
      if (k > 0 && !c.hop) { c.hop = true; SFX.jump(); }
      return;
    }
    if (!P.hang) { P.hang = { th: 0, w: 0 }; SFX.grab(); burst(c.cx, base + 1.5 * s, -1, 0xffe08a, 10, 2, { life: 0.4, size: 0.3 }); }
    const u = t - 7.5, A = Math.min(0.7, 0.12 + 0.22 * u), om = 2.2;
    const th = A * Math.sin(om * u);
    if (Math.sign(th) !== Math.sign(P.hang.th) && Math.abs(A) > 0.3) SFX.whoosh(A);
    P.hang.th = th; P.hang.w = A * om * Math.cos(om * u);
    P.x = c.cx + R * Math.sin(th); P.y = py - R * Math.cos(th);
    rope.rotation.z = th;
    if (Math.random() < 0.3) burst(P.x, P.y + 0.5 * s, -1, 0xffffff, 1, 0.4, { life: 0.5, size: 0.25 });
  } else {
    // curls up into the golden Kronenball and rolls left and right with little hops
    if (!P.ball) { P.ball = true; SFX.morph(true); }   // he curls up and becomes the ball: see animateWichtel
    const u = Math.max(0, t - 8.2);   // first the curl-up transformation, then he rolls
    const ox = P.x;
    P.x = c.cx + 2.6 * Math.sin(1.4 * u);
    P.y = base + Math.abs(Math.sin(2.8 * u)) * 0.6 * Math.min(1, u);
    P.roll += (P.x - ox) / (0.42 * s);
    if (u > 0 && Math.abs(Math.sin(2.8 * u)) < 0.08 && !c.thud) { c.thud = true; SFX.land(); }
    if (Math.abs(Math.sin(2.8 * u)) > 0.3) c.thud = false;
    if (Math.random() < 0.4) burst(P.x - Math.sign(Math.cos(1.4 * u)) * 0.9 * s, P.y + 0.3, -0.8, [0xffd166, 0xffffff], 1, 0.6, { life: 0.5, size: 0.28 });   // trail behind the ball
  }
}
function cineLighting() {
  const k = 0.8;
  amb.color.set(0xffffff); amb.intensity = 0.5 * k;
  hemi.intensity = 0.35 * k; moon.intensity = 0.3 * k; sun.intensity = 0.75 * k;
  accent1.intensity = 0; accent2.intensity = 0;
  lantern.intensity = 0;
}
function endCine() {
  if (cine) { for (const g of cine.gems) scene.remove(g.g); if (cine.rope) scene.remove(cine.rope); }
  cine = null;
  levelGroup.visible = true; rays.visible = false; rays.material.opacity = 0;
  ui.banner.classList.remove('onStage');
  scene.background.copy(DARK_BG); scene.fog.color.copy(DARK_BG); scene.fog.near = 16; scene.fog.far = 48;
  W.root.scale.setScalar(1); W.root.rotation.y = 0;
}
function finishTransform() {
  if (!cine || cine.done) return;
  cine.done = true;
  const kind = cine.kind;
  showScreen(null);
  ui.banner.classList.remove('show'); bannerTimer = 0;
  if (kind === 'super') { save.super = true; persist(); startGame(5); }
  else if (kind === 'king') { save.king = true; save.unlocked = Math.max(save.unlocked, 11); persist(); startGame(10); }
  else { save.sled = true; save.unlocked = Math.max(save.unlocked, 16); persist(); startGame(15); }
}

// =====================================================================
// Animation of the Wichtel model
// =====================================================================
function animateWichtel(dt) {
  const w = W;
  w.root.position.set(P.x, P.y, cine ? cine.z : 0);
  // ball morph: he ducks and curls up, his crown grows, he spins faster and faster –
  // and in the spin he becomes the golden ball, the crown points turning into its spikes
  const rate = cine ? 0.75 : 3.2;
  P.ballK = P.ball ? Math.min(1, P.ballK + rate * dt) : Math.max(0, P.ballK - rate * dt);
  const k = P.ballK, cs = cine ? cine.s : 1;
  const round = sstep(0.15, 0.7, k);            // smaller and rounder
  const gone = sstep(0.6, 0.8, k);              // the spinning Wichtel turns into the ball
  const ballIn = sstep(0.55, 0.8, k);
  P.crownGrow = 1 + 1.3 * sstep(0.15, 0.6, k);  // the crown grows around him
  const keep = Math.max(0.001, 1 - gone);
  w.root.scale.set(cs * (1 - 0.35 * round) * keep, cs * (1 - 0.5 * round) * keep, cs * (1 - 0.35 * round) * keep);
  w.root.rotation.y = cine ? cine.spin : 0;
  // three turns: speeding up while he curls, fastest when he becomes the ball, then slowing down
  const rollDir = P.face >= 0 ? -1 : 1, ang = rollDir * Math.PI * 2 * 3 * sstep(0.08, 1, k);
  if (P.hang) w.root.rotation.z = P.hang.th;
  else if (k > 0.001) {
    const hc = BS / 2 * cs;                     // spin around his middle (where the ball will be)
    w.root.rotation.z = ang;
    w.root.position.x += hc * Math.sin(ang); w.root.position.y += hc * (1 - Math.cos(ang));
  } else if (L.sled && !cine) {   // on the sledge: tilt with the hill, tumble when crashing
    if (state === 'crash') w.root.rotation.z = -P.crashSpin;
    else w.root.rotation.z = damp(w.root.rotation.z, P.grounded || state !== 'play' ? Math.atan(slopeAt(P.x)) : clamp(P.vy * 0.03, -0.35, 0.3), 10, dt);
  } else w.root.rotation.z = damp(w.root.rotation.z, 0, 12, dt);
  BALL.visible = ballIn > 0.01;
  if (BALL.visible) {
    BALL.position.set(P.x, P.y + BS / 2 * cs, cine ? cine.z : 0);
    BALL.scale.setScalar(cs * (0.55 + 0.45 * ballIn) * (1 + Math.sin(clock * 3) * 0.02 * ballIn));
    ballSpikes.scale.setScalar(Math.max(0.001, ballIn));    // the crown points become the spikes
    ballSpin.rotation.z = -P.roll + ang;                    // keeps the spin going, then slows down
    ballSpin.rotation.y = Math.sin(clock * 1.3) * 0.3 * ballIn;
  }
  P.duckT = damp(P.duckT, P.duck ? 1 : 0, 16, dt);
  P.duckT = Math.max(P.duckT, sstep(0, 0.3, k));   // first he ducks down
  P.squash = damp(P.squash, 0, 10, dt);
  const d = P.duckT;
  const front = state === 'gem' || state === 'done' || state === 'transform' || state === 'finale' || !!cine;
  const faceY = state === 'title' ? 0.35 : front ? 0 : (P.face > 0 ? 0.95 : -0.95) * (P.hang ? 0.6 : 1);
  w.turn.rotation.y = damp(w.turn.rotation.y, lerp(faceY, 0, d), 12, dt);
  const sq = P.squash;
  w.body.scale.set(1 + 0.2 * d + sq * 0.4, 1 - 0.42 * d - sq, 1 + 0.2 * d + sq * 0.4);

  const moving = P.grounded && Math.abs(P.vx) > 0.3 && !L.sled;
  if (moving) P.runPh += dt * (8 + Math.abs(P.vx) * 1.6);
  const s = Math.sin(P.runPh);
  const flex = !!(cine && cine.boom);
  let legA = 0, armA = 0, armZ = 0, bob = 0;
  if (P.hang) { armZ = 2.75; legA = Math.sin(clock * 4) * 0.2 - P.hang.w * 0.12; }
  else if (cine) armZ = flex ? 1.6 + Math.sin(clock * 7) * 0.3 : 0.45;
  else if (!P.grounded && state !== 'title') { legA = 0.7; armZ = 0.9; }
  else if (moving) { legA = s * 0.9; armA = s * 0.8; bob = Math.abs(Math.cos(P.runPh)) * 0.05; }
  w.legs[0].rotation.x = damp(w.legs[0].rotation.x, P.grounded ? legA : -legA, 20, dt);
  w.legs[1].rotation.x = damp(w.legs[1].rotation.x, P.grounded ? -legA : legA * 0.4, 20, dt);
  w.arms[0].rotation.x = damp(w.arms[0].rotation.x, -armA, 20, dt);
  w.arms[1].rotation.x = damp(w.arms[1].rotation.x, armA * 0.6, 20, dt);
  let waveZ = 0;
  if (state === 'title' || state === 'gem' || state === 'done' || state === 'finale') waveZ = 2.4 + Math.sin(clock * 9) * 0.4;
  if (P.ballK > 0) { const tuck = 1 - sstep(0, 0.3, P.ballK); armZ *= tuck; waveZ *= tuck; }   // arms in when curling up
  w.arms[0].rotation.z = damp(w.arms[0].rotation.z, -(armZ + waveZ), 14, dt);
  w.arms[1].rotation.z = damp(w.arms[1].rotation.z, armZ + (state === 'gem' || state === 'done' || state === 'finale' ? waveZ : 0), 14, dt);
  w.body.position.y = bob + (P.grounded && !moving ? Math.sin(clock * 2.5) * 0.008 : 0);
  w.head.rotation.x = damp(w.head.rotation.x, d * 0.55 - (state === 'transform' && !flex ? 0.25 : 0), 14, dt);
  // hat wobble – trails behind when running, flops when jumping
  w.hat[0].rotation.x = damp(w.hat[0].rotation.x, -0.08 - Math.abs(P.vx) * 0.02 + d * 0.35, 10, dt);
  w.hat[1].rotation.x = -0.3 + Math.sin(clock * 3) * 0.05 - Math.abs(P.vx) * 0.05 + clamp(P.vy * 0.02, -0.3, 0.3);
  w.hat[2].rotation.x = -0.45 + Math.sin(clock * 3 + 1) * 0.08 - Math.abs(P.vx) * 0.06 + clamp(P.vy * 0.03, -0.4, 0.4);
  // eyes: blink, close when hiding, big when surprised
  P.blink -= dt;
  let eyeS = 1;
  if (P.blink < 0.12) eyeS = 0.15;
  if (P.blink < 0) P.blink = 2 + Math.random() * 3;
  if (d > 0.5) eyeS = 0.12;
  if (state === 'caught' || (state === 'transform' && !flex)) eyeS = 1.5;
  w.eyes.forEach(e => { e.scale.y = damp(e.scale.y, eyeS, 30, dt); e.scale.x = eyeS > 1 ? 1.3 : 1; });

  // super powers: biceps, cape, emblem – and the crown for the king
  if (!cine) {
    W.superT = (state === 'title' ? save.super : isSuper()) ? 1 : 0;
    W.crownT = save.king && (state === 'title' || isSuper()) ? 1 : 0;
    W.sledT = (save.sled && state === 'title') || (L.sled && state !== 'title') ? 1 : 0;
  }
  w.sled.visible = W.sledT > 0.01; w.sled.scale.setScalar(Math.max(0.001, W.sledT));
  w.turn.position.y = 0.2 * clamp(W.sledT, 0, 1);
  const st = Math.max(0.001, W.superT);
  w.biceps.forEach(b => b.scale.setScalar(st * (flex ? 1.15 + Math.sin(clock * 7) * 0.12 : 1)));
  w.cape.scale.setScalar(st); w.cape.visible = W.superT > 0.01;
  w.cape.rotation.x = 0.15 + Math.min(0.9, Math.abs(P.vx) * 0.12 + Math.max(0, -P.vy) * 0.04 + (P.hang ? Math.abs(P.hang.w) * 0.3 : 0)) + Math.sin(clock * 8) * 0.05;
  w.emblem.scale.set(st, st, st * 0.35);
  w.crown.visible = W.crownT > 0.01; w.crown.scale.setScalar(Math.max(0.001, W.crownT) * (P.crownGrow || 1));

  // lantern flicker, dims while hiding or when the room light is on
  const lf = (1 - d * 0.85) * (1 - lightLvl);
  w.flameMat.emissiveIntensity = (1.2 + Math.sin(clock * 17) * 0.15 + Math.sin(clock * 7.3) * 0.1) * Math.max(lf, 0.15);
  lantern.position.set(P.x + 0.3 * P.face, P.y + 1.0, 0.9);
  lantern.intensity = 1.9 * lf * (0.92 + Math.sin(clock * 13) * 0.08) * (L.sled ? 0.45 : 1);
  // blob shadow
  const gy = supportY(P.x, P.y);
  W.shadow.visible = gy > -10 && P.y >= gy - 0.01 && !cine;
  const hgt = Math.max(0, P.y - gy);
  W.shadow.position.set(P.x, gy + 0.02, 0);
  const sc = clamp(1 - hgt * 0.25, 0.35, 1) * (1 + d * 0.2);
  W.shadow.scale.set(sc, sc, sc);
  W.shadow.material.opacity = 0.35 * sc;
}

// =====================================================================
// Camera (follows up the tree and on the swings)
// =====================================================================
function cameraTargetX() { return state === 'title' ? P.x - 4 : P.x + 1.6; }
function updateCamera(dt) {
  const aspect = window.innerWidth / window.innerHeight;
  camDist = Math.max(9.5, 11 / (2 * TANH * aspect));
  shake = Math.max(0, shake - dt * 0.6);
  const sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake;
  if (cine) {
    camera.position.set(cine.cx + sx, cine.gy + 1.5 + sy, 8.5);
    camera.lookAt(cine.cx, cine.gy + 1.15, 0);
    return;
  }
  if (finale) return;   // the finale flies the camera itself
  const half = camDist * TANH * aspect;
  if (L.sled) {   // sledging: look ahead, follow down the hill
    const cd = camDist * 1.3, hw = cd * TANH * aspect;
    let tx = state === 'title' ? P.x - 4 : P.x + 3.8;
    tx = clamp(tx, L.minX + hw - 0.6, L.maxX - hw + 0.6);
    camX = damp(camX, tx, 5, dt);
    if (state !== 'crash' || P.crash !== 'splash') camYoff = damp(camYoff, P.y, 4, dt);
    camera.position.set(camX + sx, camYoff + 3.6 + sy, cd);
    camera.lookAt(camX, camYoff + 1.5, 0);
    return;
  }
  let tx = cameraTargetX();
  const lo = L.minX + half - 0.6, hi = L.maxX - half + 0.6;
  tx = lo > hi ? (lo + hi) / 2 : clamp(tx, lo, hi);
  camX = damp(camX, tx, 5, dt);
  const lift = (state === 'fell' || P.y < 0) ? camYoff : L.grid ? Math.max(0, P.y - 1.0) : Math.max(0, P.y - 1.3) * 0.85;
  camYoff = damp(camYoff, lift, 3.5, dt);
  let camY = 2.9 + camYoff;
  if (state === 'fell') camY = 2.4 + camYoff;
  camera.position.set(camX + sx, camY + sy, camDist);
  camera.lookAt(camX, 1.45 + camYoff, 0);
}

// =====================================================================
// Environment lighting (dark ↔ light)
// =====================================================================
function updateLighting(dt) {
  lightLvl = damp(lightLvl, lightTarget, lightTarget > lightLvl ? 18 : 3.5, dt);
  const k = lightLvl;
  amb.intensity = lerp(0.55, 0.6, k);
  amb.color.lerpColors(AMB_DARK, AMB_LIGHT, k);
  hemi.intensity = lerp(0.35, 0.3, k);
  moon.intensity = (L.sled ? 0.85 : 0.55) * (1 - k);
  sun.intensity = (L.sled ? 0.3 : 0.6) * k;
  if (L.sled) amb.intensity = lerp(0.55, 0.42, k);
  scene.background.lerpColors(L.sled ? SLED_DARK : DARK_BG, L.sled ? SLED_LIGHT : LIGHT_BG, k);
  if (L.sled) for (const lp of L.sled.lamps) {   // the garden lamp switches on with the grown-up
    lp.k = damp(lp.k || 0, ev && !ev.car && ev.phase === 'on' && Math.abs(lp.x - P.x) < 30 ? 1 : 0, 10, dt);
    lp.head.emissiveIntensity = 2.5 * lp.k; lp.glow.material.opacity = 0.9 * lp.k;
  }
  scene.fog.color.copy(scene.background);
  for (const m of L.moons) m.material.opacity = 0.16 * (1 - k);

  let doorK = 0;
  if (ev && ev.phase === 'warn') doorK = clamp(ev.t / L.lv.warn, 0, 1);
  else if (ev && ev.phase === 'on') doorK = 1;
  else if (ev && ev.phase === 'off') doorK = 1 - clamp(ev.t / 0.6, 0, 1);
  let nearest = null, nd = 1e9;
  for (const d of L.doors) {
    const dd = Math.abs(d.x - P.x);
    if (dd < nd) { nd = dd; nearest = d; }
    d.strip.material.opacity = 0.05 + 0.95 * doorK;
    d.spill.material.opacity = 0.45 * doorK * (1 - k * 0.6);
  }
  if (nearest) { accent1.position.set(nearest.x, 1.2, -1.4); accent1.intensity = 2.2 * doorK * (1 - k); }
  else accent1.intensity = 0;

  let glow = null; nd = 1e9;
  for (const g of L.glows) { const dd = Math.abs(g.x - camX); if (dd < nd) { nd = dd; glow = g; } }
  if (glow) {
    accent2.position.set(glow.x, glow.y, glow.z);
    accent2.color.set(glow.color);
    accent2.intensity = (glow.base + Math.sin(clock * 9) * glow.flicker * 0.5 + Math.sin(clock * 23) * glow.flicker * 0.3) * (1 - 0.7 * k);
  } else accent2.intensity = 0;
  if (L.treeLights) {
    L.treeLights.forEach((m, i) => {
      const on = Math.sin(clock * 2.2 + i * 1.7) > -0.2;
      const base = [0xff4040, 0xffd040, 0x40a0ff, 0x60ff80][i];
      m.color.set(on ? base : 0x332222);
    });
  }
  if (L.flames) L.flames.forEach((f, i) => { f.scale.y = 0.8 + Math.sin(clock * 11 + i * 2) * 0.25 + Math.sin(clock * 27 + i) * 0.1; f.scale.x = 1 + Math.sin(clock * 7 + i) * 0.12; });
}

// =====================================================================
// Hints & warnings (for kids who can't read yet: buttons pulse)
// =====================================================================
function updateHints() {
  let pulseJump = false, pulseRight = false, pulseBall = false, pulseUp = false, pulseDuck = false, hint = null;
  const lv = L.lv;
  if (state === 'play' && !ev && L.sled) {
    // world 4: hop over snowballs and fences, duck under socks and branches, speed up before streams
    for (const o of L.sled.obs) {
      const d = o.x0 - P.x;
      if (d > 0.4 && d < 1.4 + P.vx * 0.5) {
        if (o.type === 'sock' || o.type === 'branch') { pulseDuck = !P.duck; if (levelIdx <= 16 && !P.duck) hint = T.duckNow; }
        else if (P.grounded) pulseJump = true;
      }
    }
    for (const gp of L.sled.gaps) {
      const d = gp.x0 - P.x;
      if (d > -2.4 && d < 14 && P.grounded) { pulseRight = d > 2.4; pulseJump = d < 2.6; hint = d > 2.4 ? T.faster : T.jump; }
    }
  }
  if (state === 'play' && !ev && L.grid) {
    // world 3: roll into a ball in front of walls, dig upwards where needed
    if (!P.ball && P.grounded) {
      let wall = false;
      forCells(P.x + P.face * 0.3 - 0.01, P.x + P.face * 1.4, P.y + 0.1, P.y + 1.0, (i, j, v) => { if (v === DIRT) { wall = true; return false; } });
      if (wall) { pulseBall = true; if (levelIdx === 10) hint = T.crown; }
    }
    if (P.ball) {
      for (const z of lv.upZones || []) if (P.x > z[0] && P.x < z[1] && P.y > z[2] - 0.05 && P.y < z[3]) { pulseUp = true; hint = T.up; }
      for (const [a, b] of L.gaps) if (a - P.x > -0.5 && a - P.x < 2.5 && P.grounded && P.y < 0.1) { pulseBall = true; hint = T.jump; }
    }
  }
  if (state === 'play' && !ev && !L.grid) {
    if (levelIdx === 0) for (const s of L.solids) if (s.x0 - P.x > 0.4 && s.x0 - P.x < 2.6 && P.grounded) pulseJump = true;
    if (levelIdx === 0 || levelIdx === 5) for (const [a] of L.gaps) if (a - P.x > 0.2 && a - P.x < 2.2 && P.grounded) pulseJump = true;
    if (lv.climbTree && P.grounded && P.x > lv.climbTree.x - 5 && P.y < 9) { pulseJump = true; hint = T.climb; }
    if (P.hang && levelIdx === 5) {
      if (P.hang.th > 0.55 && P.hang.w > 0) { pulseJump = true; hint = T.jump; }
      else { pulseRight = true; hint = T.swing; }
    }
  }
  ui.cJump.classList.toggle('pulse', pulseJump);
  ui.cRight.classList.toggle('pulse', pulseRight);
  ui.cBall.classList.toggle('pulse', pulseBall);
  ui.cUp.classList.toggle('pulse', pulseUp);
  const warnNow = state === 'play' && ev && (ev.phase === 'warn' || ev.phase === 'on') && !P.hidden;
  ui.cDuck.classList.toggle('pulse', (!!warnNow && !P.ball) || pulseDuck);
  ui.cLeft.classList.toggle('pulse', !!warnNow && !!L.sled && P.vx > 0.4);

  if (state === 'play') {
    if (ev && ev.phase === 'warn' && !P.hidden && L.sled) setBubble(ui.bubbleW, P.vx > 0.4 ? T.brake : T.hide, 'alarm');
    else if (ev && ev.phase === 'warn' && !P.hidden) setBubble(ui.bubbleW, P.ball ? T.still : (P.onPlat || P.hang || (P.y > 0.5 && !L.grid)) ? T.down : T.hide, 'alarm');
    else if (ev && (ev.phase === 'on' || ev.phase === 'warn') && P.hidden) setBubble(ui.bubbleW, T.psst);
    else if (hint) setBubble(ui.bubbleW, hint);
    else if (pulseJump && !(L.sled && levelIdx > 16)) setBubble(ui.bubbleW, T.jump);
    else setBubble(ui.bubbleW, null);
  }
  if (ui.bubbleW.classList.contains('show')) placeAt(ui.bubbleW, P.x, P.y + (P.ball ? 1.5 : P.duck ? 1.2 : P.hang ? 2.2 : 1.85), 0);
  const showExcl = state === 'play' && ev && ev.phase === 'warn';
  ui.excl.style.display = showExcl ? 'block' : 'none';
  if (showExcl) placeAt(ui.excl, P.x - 0.9, P.y + 2.0, 0);
}

// =====================================================================
// Main loop
// =====================================================================
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock += dt;
  update(dt);
  renderer.render(scene, camera);
}

function update(dt) {
  stateT += dt;
  musicWanted = musicMode === 'carol' ? 0.8 : (state === 'title' || state === 'done' || state === 'pause' || (state === 'play' && !ev) || (state === 'transform' && cine && cine.boom)) ? 0.55 : 0;

  if (state === 'play') {
    updatePlayer(dt);
    if (state === 'play') updateEvent(dt);
  } else if (state === 'caught') {
    P.vy -= GRAV * dt; P.y += P.vy * dt;
    if (P.y <= P.caughtY && P.caughtY > -10) { P.y = P.caughtY; P.vy = 0; }
    if (stateT > 2.3 && !ev.restarting) { ev.restarting = true; if (L.sled) sledRespawn(); else restartLevel(); }
  } else if (state === 'crash') {
    updateCrash(dt);
  } else if (state === 'finale') {
    updateFinale(dt);
  } else if (state === 'fell') {
    P.vy -= GRAV * 0.4 * dt; P.y += P.vy * dt;
    if (stateT > 1.3 && !P.restarting) { P.restarting = true; restartLevel(); }
  } else if (state === 'gem') {
    gemAnim.t += dt;
    const k = Math.min(1, gemAnim.t / 0.8);
    L.gem.g.position.lerpVectors(gemAnim.from, tmpV.set(P.x, P.y + 2.5, 0.2), k * k * (3 - 2 * k));
    L.gem.g.scale.setScalar(1 + k * 0.5);
    if (P.grounded && stateT > 0.3) { P.vy = 7; P.grounded = false; }
    P.vy -= GRAV * dt; P.y += P.vy * dt;
    if (P.y <= gemAnim.gy) { P.y = gemAnim.gy; P.vy = 0; P.grounded = true; }
    if (Math.random() < 0.3) burst(L.gem.g.position.x, L.gem.g.position.y, 0.2, [0x7fe7ff, 0xffffff], 1, 2, { life: 0.6 });
    if (stateT > 0.9 && !gemAnim.conf) { gemAnim.conf = true; throwConfetti(P.x, P.y + 3); SFX.win(); }
    if (stateT > 2.4) {
      if (levelIdx === 4) startTransform('super');
      else if (levelIdx === 9) startTransform('king');
      else if (levelIdx === 14) startTransform('sled');
      else if (levelIdx === 19) startFinale();
      else showDone();
    }
  } else if (state === 'title') {
    P.x = 5.2; P.y = L.sled ? groundY(P.x) : 0;
  }
  if (P.restarting && state !== 'fell') P.restarting = false;
  if (cine && state !== 'pause') updateTransform(dt);

  if (state !== 'pause') {
    updateSwings(dt);
    updateHuman(dt);
    updateCar(dt);
    updateSky(dt);
    if (cine) cineLighting(); else updateLighting(dt);
    animateWichtel(dt);
    updateCamera(dt);
    updateParts(dt);
    updateConfetti(dt);
    for (const b of L.bears) {
      if (b.got) continue;
      b.m.position.y = b.y + Math.sin(clock * 3 + b.ph) * 0.08;
      b.m.rotation.y = Math.sin(clock * 1.5 + b.ph) * 0.8;
    }
    if (state !== 'gem' && state !== 'transform') {
      L.gem.g.position.y = L.gemPos.y + Math.sin(clock * 2) * 0.12;
      L.gem.gem.rotation.y += dt * 1.6;
      if (Math.random() < dt * 4) burst(L.gemPos.x + (Math.random() - 0.5) * 0.8, L.gemPos.y + Math.random() - 0.2, 0.3, 0xbff4ff, 1, 0.4, { life: 0.8, size: 0.3 });
    } else L.gem.gem.rotation.y += dt * 8;
    gemLight.intensity = 1.6 + Math.sin(clock * 3) * 0.4;
    if (cine) { gemLight.position.set(P.x, P.y + 3.2, 2.5); gemLight.intensity = 0; }
    else gemLight.position.copy(L.gem.g.position).add(tmpV.set(0, 0.6, 1.2));
    updateHints();
  }

  ui.vignette.style.opacity = state === 'caught' ? 1 : (ev && ev.phase === 'on' && !P.hidden && state === 'play') ? 0.6 : 0;
  if (bannerTimer > 0) { bannerTimer -= dt; if (bannerTimer <= 0) ui.banner.classList.remove('show'); }
}

function showDone() {
  if (state === 'done') return;
  state = 'done';
  setBubble(ui.bubbleW, null);
  ui.hud.classList.remove('on');
  $('doneTitle').textContent = T.super[levelIdx % T.super.length];
  $('doneBears').textContent = `${L.bearCount} / ${L.bearTotal}`;
  showScreen('sDone');
}
function showFinal() {
  setBubble(ui.bubbleW, null);
  ui.hud.classList.remove('on');
  $('finalGems').innerHTML = LEVELS.map((_, i) => `<svg class="gem-big" style="width:22px;height:22px;animation-delay:${i * 0.1}s"><use href="#i-gem"/></svg>`).join('');
  $('finalBears').textContent = save.best.reduce((a, b) => a + b, 0);
  showScreen('sFinal');
  throwConfetti(P.x, P.y + 6);
}

// =====================================================================
// Boot
// =====================================================================
loadLevel(defaultLevel());
renderTitle();
showScreen('sTitle');
requestAnimationFrame(frame);
// debug hook for automated tests
window.__wichtel = { P, get state() { return state; }, get L() { return L; }, get ev() { return ev; }, get cine() { return cine; },
  startGame, keys: kbState, pressJump() { jumpEdge = true; }, pressBall() { ballEdge = true; }, finishTransform, ballInWall, ballProbe, gridCell, groundY, get finale() { return finale; } };
})();
