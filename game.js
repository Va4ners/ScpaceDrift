
const TAU = Math.PI * 2;

function rand(min, max) {
  return Math.random() * (max - min) + min;
}
function randInt(min, max) {
  return Math.floor(rand(min, max + 1));
}
function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}
function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = 800, H = 600, DPR = 1;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = Math.max(window.innerWidth, 320);
  H = Math.max(window.innerHeight, 240);
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  initStars();
}

const stars = [];
function initStars() {
  stars.length = 0;
  const layers = [
    {n: 90, speed: 9, s0: 0.5, s1: 1.2, a0: 0.25, a1: 0.55},
    {n: 50, speed: 22, s0: 0.8, s1: 1.8, a0: 0.35, a1: 0.75},
    {n: 24, speed: 46, s0: 1.2, s1: 2.4, a0: 0.55, a1: 0.95}
  ];
  for (const L of layers) {
    for (let i = 0; i < L.n; i++) {
      stars.push({x: Math.random() * W, y: Math.random() * H, s: rand(L.s0, L.s1), a: rand(L.a0, a1(L)), v: L.speed * rand(0.8, 1.2)});
    }
  }
  function a1(L) { return L.a1; }
}

const UPGRADES = [
  {id: 'firerate', name: 'Скорострельность', desc: 'Пушки стреляют чаще', max: 5},
  {id: 'damage', name: 'Усилитель заряда', desc: 'Больше урона и крупнее пули', max: 4},
  {id: 'cannons', name: 'Дополнительная пушка', desc: 'Плюс один ствол на корпусе', max: 3},
  {id: 'engine', name: 'Ионный двигатель', desc: 'Корабль летает быстрее', max: 4},
  {id: 'splitter', name: 'Расщепитель', desc: 'Боковые стволы стреляют веером', max: 2},
  {id: 'ricochet', name: 'Рикошет', desc: 'Пули отскакивают от краёв поля', max: 2},
  {id: 'pierce', name: 'Бронебойный заряд', desc: 'Пули пробивают астероиды насквозь', max: 2},
  {id: 'crystal', name: 'Кристаллизатор', desc: 'Плюс 50% очков с кристаллов', max: 3},
  {id: 'magnet', name: 'Магнитное поле', desc: 'Кристаллы притягиваются к кораблю', max: 3},
  {id: 'repair', name: 'Ремонтный модуль', desc: 'Плюс одно максимальное сердце', max: 3},
  {id: 'armor', name: 'Композитная броня', desc: 'Дольше неуязвимость после удара', max: 3}
];
const upLv = {};
function up(id) {
  return upLv[id] || 0;
}
function totalUpLevels() {
  let t = 0;
  for (const u of UPGRADES) t += up(u.id);
  return t;
}
function allMaxed() {
  for (const u of UPGRADES) if (up(u.id) < u.max) return false;
  return true;
}

const MODELS = [
  {name: 'МК-I «Стриж»', color: '#40e0d0', glow: '#9ffcf0', w: 1},
  {name: 'МК-II «Ястреб»', color: '#5bb8ff', glow: '#b4dcff', w: 1.08},
  {name: 'МК-III «Феникс»', color: '#b06bff', glow: '#dcb8ff', w: 1.16},
  {name: 'МК-IV «Титан»', color: '#ffa63e', glow: '#ffd9a8', w: 1.24},
  {name: 'МК-V «Астра»', color: '#ff4d6d', glow: '#ff9fb3', w: 1.34}
];
function modelIndex() {
  const t = totalUpLevels();
  if (t >= 28) return 4;
  if (t >= 21) return 3;
  if (t >= 14) return 2;
  if (t >= 7) return 1;
  return 0;
}

const BOSSES = [
  {name: 'Пожиратель', hp: 70, r: 56, color: '#ff5470', pattern: 'aimed'},
  {name: 'Гончая', hp: 95, r: 48, color: '#ffb545', pattern: 'fan'},
  {name: 'Голиаф', hp: 150, r: 78, color: '#a06bff', pattern: 'ring'},
  {name: 'Ядро Пустоты', hp: 120, r: 60, color: '#5ef2ff', pattern: 'spiral'}
];

function loadRecord() {
  try {
    const v = parseInt(localStorage.getItem('kd_record'), 10);
    return isFinite(v) && v > 0 ? v : 0;
  } catch (e) {
    return 0;
  }
}
function saveRecord(v) {
  try {
    localStorage.setItem('kd_record', String(v));
  } catch (e) {}
}

const S = {
  state: 'menu',
  score: 0,
  record: 0,
  level: 1,
  lives: 3,
  maxLives: 3,
  ship: null,
  asteroids: [],
  bullets: [],
  enemyBullets: [],
  crystals: [],
  drops: [],
  particles: [],
  floats: [],
  boss: null,
  bossSpawned: 0,
  bossPending: false,
  warnTimer: 0,
  nextBossScore: 1200,
  spawnTimer: 0.5,
  cometTimer: 8,
  crystalTimer: 2.5,
  dropTimer: 22,
  fireCd: 0,
  slowmo: 0,
  shield: 0,
  magnet: 0,
  invuln: 0,
  nextUpgrade: 500,
  recordMode: false,
  bannerT: 0,
  bannerText: '',
  shake: 0,
  hitFlash: 0
};

function newShip() {
  return {x: W / 2, y: H - 90, vx: 0, vy: 0, r: 14};
}

function startGame() {
  S.state = 'playing';
  S.score = 0;
  S.level = 1;
  S.lives = 3;
  S.maxLives = 3;
  S.ship = newShip();
  S.asteroids = [];
  S.bullets = [];
  S.enemyBullets = [];
  S.crystals = [];
  S.drops = [];
  S.particles = [];
  S.floats = [];
  S.boss = null;
  S.bossSpawned = 0;
  S.bossPending = false;
  S.warnTimer = 0;
  S.nextBossScore = 1200;
  S.spawnTimer = 0.6;
  S.cometTimer = 8;
  S.crystalTimer = 2.5;
  S.dropTimer = 22;
  S.fireCd = 0;
  S.slowmo = 0;
  S.shield = 0;
  S.magnet = 0;
  S.invuln = 1;
  for (const k in upLv) delete upLv[k];
  S.nextUpgrade = 500;
  S.recordMode = false;
  S.bannerT = 0;
  S.shake = 0;
  S.hitFlash = 0;
  S.record = loadRecord();
  showOverlay(null);
}

function pauseGame() {
  if (S.state === 'playing') {
    S.state = 'paused';
    showOverlay('pause');
  }
}
function resumeGame() {
  if (S.state === 'paused') {
    S.state = 'playing';
    showOverlay(null);
  }
}
function gameOver() {
  S.state = 'gameover';
  let rec = false;
  if (isFinite(S.score) && S.score > S.record) {
    S.record = Math.round(S.score);
    saveRecord(S.record);
    rec = true;
  }
  document.getElementById('final-score').textContent = isFinite(S.score) ? String(Math.round(S.score)) : '0';
  document.getElementById('final-record').textContent = String(S.record);
  document.getElementById('final-mode').textContent = S.recordMode ? 'Ты дошёл до режима рекорда ×5!' : '';
  document.getElementById('final-record-badge').textContent = rec ? 'Новый рекорд!' : '';
  showOverlay('gameover');
}

const keys = {};
const KEYMAP = {ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down'};
window.addEventListener('keydown', function (e) {
  const m = KEYMAP[e.code];
  if (m) keys[m] = true;
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (S.state === 'playing') pauseGame();
    else if (S.state === 'paused') resumeGame();
  }
  if (m || e.code === 'Space') e.preventDefault();
});
window.addEventListener('keyup', function (e) {
  const m = KEYMAP[e.code];
  if (m) keys[m] = false;
});

function showOverlay(name) {
  const ids = ['menu', 'pause', 'upgrade', 'gameover'];
  for (const id of ids) {
    const el = document.getElementById('overlay-' + id);
    if (el) el.style.display = name === id ? 'flex' : 'none';
  }
  const badge = document.getElementById('record-badge');
  if (badge) badge.style.display = S.recordMode && S.state === 'playing' ? 'block' : 'none';
}

function bind(id, fn) {
  const el = document.getElementById(id);
  if (el) el.addEventListener('click', fn);
  else console.error('Не найден элемент: ' + id);
}
bind('btn-start', startGame);
bind('btn-resume', resumeGame);
bind('btn-restart', startGame);
bind('btn-restart2', startGame);
bind('btn-restart3', startGame);

function addScore(n) {
  if (typeof n !== 'number' || !isFinite(n) || n <= 0) return;
  S.score += Math.round(n);
}
function addFloat(x, y, text, color) {
  S.floats.push({x: x, y: y, text: text, color: color || '#9ffcf0', life: 1});
}
function boom(x, y, color, n, spd) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU;
    const v = rand(30, spd || 180);
    S.particles.push({x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rand(1.5, 3.5), life: rand(0.4, 0.9), maxLife: 0.9, color: color});
  }
}

function makeVerts(r) {
  const n = randInt(7, 10);
  const v = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    v.push({a: a, d: r * rand(0.78, 1.05)});
  }
  return v;
}

function spawnInterval() {
  const base = Math.max(0.3, 1.6 - S.level * 0.08);
  return S.recordMode ? base / 5 : base;
}
function asteroidSpeed() {
  const base = 65 + S.level * 11;
  return S.recordMode ? base * 1.5 : base;
}

function spawnAsteroid(opts) {
  opts = opts || {};
  let size = opts.size || (Math.random() < 0.3 ? 3 : Math.random() < 0.55 ? 2 : 1);
  let armored = !opts.comet && S.level >= 4 && Math.random() < Math.min(0.26, 0.05 + S.level * 0.02);
  let r = size === 3 ? rand(34, 46) : size === 2 ? rand(20, 30) : rand(11, 17);
  if (armored) r *= 0.85;
  const x = rand(r, Math.max(r + 1, W - r));
  const y = -r - 10;
  let vx = rand(-45, 45);
  let vy = rand(0.75, 1) * asteroidSpeed();
  if (opts.comet) {
    vy = asteroidSpeed() * 1.9;
    vx = rand(-170, 170);
    armored = false;
  }
  const hp = opts.comet ? 2 : armored ? 3 * size : size;
  S.asteroids.push({x: x, y: y, vx: vx, vy: vy, r: r, size: size, hp: hp, maxHp: hp, armored: armored, comet: !!opts.comet, rot: Math.random() * TAU, vr: rand(-1.6, 1.6), verts: makeVerts(r), hitFlash: 0});
}

function spawnCrystal(x, y) {
  S.crystals.push({x: x, y: y, vy: rand(50, 90), vx: rand(-25, 25), r: 6, t: Math.random() * TAU});
}
function spawnDrop(x, y, kind) {
  S.drops.push({x: x, y: y, vy: 70, kind: kind, r: 11, t: 0});
}
function randomDrop() {
  const roll = Math.random();
  if (roll < 0.38) return 'shield';
  if (roll < 0.72) return 'slow';
  return 'magnet';
}

function fire() {
  const n = 1 + up('cannons');
  const dmg = 1 + up('damage');
  const speed = 560;
  const r = 3 + up('damage') * 0.7;
  const bounces = up('ricochet');
  const pierce = 1 + up('pierce');
  const sy = S.ship.y - 18;
  const splitter = up('splitter');
  const spread = 0.1 + splitter * 0.09;
  for (let i = 0; i < n; i++) {
    const frac = n === 1 ? 0 : i / (n - 1) - 0.5;
    const bx = S.ship.x + frac * 16;
    let ang = -Math.PI / 2;
    if (splitter > 0 && i !== (n - 1) / 2) ang += (i % 2 === 0 ? 1 : -1) * spread;
    S.bullets.push({x: bx, y: sy, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, r: r, dmg: dmg, pierce: pierce, bounces: bounces, hits: []});
  }
  S.fireCd = Math.max(0.14, 0.42 - up('firerate') * 0.055);
}

function damageTierColor(dmg) {
  if (dmg >= 4) return '#ff4d6d';
  if (dmg >= 3) return '#ffa63e';
  if (dmg >= 2) return '#ffe66d';
  return '#7df9ff';
}

function hitAsteroid(a, b) {
  if (b.hits.indexOf(a) !== -1) return;
  b.hits.push(a);
  a.hp -= b.dmg;
  a.hitFlash = 0.12;
  boom(b.x, b.y, '#ffe66d', 4, 90);
  if (b.pierce <= b.hits.length) b.dead = true;
  if (a.hp <= 0) destroyAsteroid(a);
}

function destroyAsteroid(a) {
  a.dead = true;
  const base = a.armored ? 40 : a.comet ? 25 : a.size === 3 ? 20 : a.size === 2 ? 15 : 10;
  addScore(base);
  addFloat(a.x, a.y, '+' + base, a.armored ? '#cfd8e3' : '#9ffcf0');
  boom(a.x, a.y, a.armored ? '#aab6c4' : a.comet ? '#5ef2ff' : '#c9a8ff', a.size * 9, 200);
  S.shake = Math.min(S.shake + 2 + a.size, 10);
  if (a.size === 3 && !a.armored && !a.comet) {
    for (let i = 0; i < 2; i++) {
      const ang = Math.random() * TAU;
      const child = {
        x: a.x + Math.cos(ang) * 14, y: a.y + Math.sin(ang) * 14,
        vx: a.vx * 0.6 + Math.cos(ang) * 90, vy: a.vy * 0.6 + Math.sin(ang) * 60,
        r: rand(15, 20), size: 2, hp: 2, maxHp: 2, armored: false, comet: false,
        rot: Math.random() * TAU, vr: rand(-2, 2), verts: makeVerts(rand(15, 20)), hitFlash: 0
      };
      S.asteroids.push(child);
    }
  }
  if (Math.random() < 0.16) spawnCrystal(a.x, a.y);
  if (Math.random() < 0.05) spawnDrop(a.x, a.y, randomDrop());
}

function hitShip() {
  if (S.invuln > 0) return;
  if (S.shield > 0) {
    S.shield = 0;
    S.invuln = 1;
    boom(S.ship.x, S.ship.y, '#7df9ff', 24, 240);
    addFloat(S.ship.x, S.ship.y - 30, 'Щит поглощён!', '#7df9ff');
    return;
  }
  S.lives -= 1;
  S.invuln = 1.3 + 0.5 * up('armor');
  S.shake = 12;
  S.hitFlash = 0.35;
  boom(S.ship.x, S.ship.y, '#ff5470', 26, 260);
  if (S.lives <= 0) gameOver();
}

function openUpgrade() {
  if (S.state !== 'playing' || allMaxed()) return;
  S.state = 'upgrade';
  const avail = UPGRADES.filter(function (u) { return up(u.id) < u.max; });
  const opts = [];
  const pool = avail.slice();
  while (opts.length < 3 && pool.length > 0) {
    const i = Math.floor(Math.random() * pool.length);
    opts.push(pool.splice(i, 1)[0]);
  }
  const box = document.getElementById('upgrade-cards');
  box.innerHTML = '';
  for (const u of opts) {
    const card = document.createElement('div');
    card.className = 'card';
    const lv = up(u.id);
    card.innerHTML = '<div class="card-name">' + u.name + '</div><div class="card-desc">' + u.desc + '</div><div class="card-level">Ур. ' + lv + ' / ' + u.max + '</div>';
    card.addEventListener('click', (function (def) {
      return function () { takeUpgrade(def); };
    })(u));
    box.appendChild(card);
  }
  showOverlay('upgrade');
}

function takeUpgrade(u) {
  if (S.state !== 'upgrade' || up(u.id) >= u.max) return;
  upLv[u.id] = up(u.id) + 1;
  S.upTaken = totalUpLevels();
  if (u.id === 'repair') {
    S.maxLives = Math.min(9, S.maxLives + 1);
    S.lives = Math.min(S.maxLives, S.lives + 1);
  }
  S.nextUpgrade = 500 * (totalUpLevels() + 1);
  S.state = 'playing';
  addFloat(S.ship.x, S.ship.y - 40, u.name + '!', '#ffe66d');
  boom(S.ship.x, S.ship.y, '#ffe66d', 20, 200);
  if (allMaxed() && !S.recordMode) {
    S.recordMode = true;
    showBanner('ВСЕ УЛУЧШЕНИЯ МАКСИМАЛЬНЫ — РЕЖИМ РЕКОРДА ×5');
  }
  showOverlay(null);
}

function showBanner(text) {
  S.bannerText = text;
  S.bannerT = 3;
}

function spawnBoss() {
  const idx = S.bossSpawned % BOSSES.length;
  const cycle = Math.floor(S.bossSpawned / BOSSES.length);
  const t = BOSSES[idx];
  const hp = Math.round((t.hp + 35 * cycle) * (S.recordMode ? 2 : 1));
  S.boss = {
    id: S.bossSpawned, name: t.name, type: t.pattern, x: W / 2, y: -90,
    ty: 120, r: t.r, hp: hp, maxHp: hp, color: t.color, fireT: 1.4,
    spiral: Math.random() * TAU, t: 0, dir: Math.random() < 0.5 ? 1 : -1, cycle: cycle
  };
  S.bossSpawned++;
}

function bossShoot(spd, ang) {
  const bs = spd * (S.boss.rage ? 1.4 : 1) * (S.recordMode ? 1.25 : 1);
  S.enemyBullets.push({x: S.boss.x, y: S.boss.y + S.boss.r * 0.4, vx: Math.cos(ang) * bs, vy: Math.sin(ang) * bs, r: 6, t: 0});
}

function updateBoss(dt) {
  const b = S.boss;
  if (!b) return;
  b.t += dt;
  if (!b.rage && b.hp <= b.maxHp / 2) {
    b.rage = true;
    boom(b.x, b.y, b.color, 40, 300);
    addFloat(b.x, b.y - b.r - 20, 'ЯРОСТЬ!', '#ff5470');
  }
  if (b.y < b.ty) {
    b.y += 90 * dt;
  } else {
    const spd = 70 * (b.rage ? 1.5 : 1) * (S.recordMode ? 1.5 : 1);
    b.x += b.dir * spd * dt;
    if (b.x < b.r + 10) { b.x = b.r + 10; b.dir = 1; }
    if (b.x > W - b.r - 10) { b.x = W - b.r - 10; b.dir = -1; }
    b.y = b.ty + Math.sin(b.t * 1.4) * 26;
  }
  b.fireT -= dt * (b.rage ? 1.5 : 1);
  if (b.fireT <= 0 && b.y > 40) {
    const spd = 170 + S.level * 5;
    if (b.type === 'aimed') {
      const shots = b.rage ? 3 : 1;
      const base = Math.atan2(S.ship.y - b.y, S.ship.x - b.x);
      for (let i = 0; i < shots; i++) bossShoot(spd, base + (i - (shots - 1) / 2) * 0.16);
      b.fireT = b.rage ? 0.7 : 1.1;
    } else if (b.type === 'fan') {
      const n = b.rage ? 7 : 5;
      const base = Math.PI / 2;
      for (let i = 0; i < n; i++) bossShoot(spd, base + (i - (n - 1) / 2) * 0.22);
      b.fireT = b.rage ? 0.9 : 1.3;
    } else if (b.type === 'ring') {
      const n = b.rage ? 18 : 12;
      for (let i = 0; i < n; i++) bossShoot(spd * 0.8, (i / n) * TAU + b.t);
      b.fireT = b.rage ? 1.3 : 1.9;
    } else {
      b.spiral += 0.55;
      bossShoot(spd * 0.75, b.spiral);
      bossShoot(spd * 0.75, b.spiral + Math.PI);
      b.fireT = 0.11;
    }
  }
  if (dist2(b.x, b.y, S.ship.x, S.ship.y) < Math.pow(b.r + S.ship.r, 2)) {
    if (S.shield > 0) {
      b.hp -= 4;
      S.invuln = 0.5;
      boom(S.ship.x, S.ship.y, '#7df9ff', 10, 160);
    } else {
      hitShip();
    }
  }
}

function dist2(x1, y1, x2, y2) {
  const dx = x1 - x2, dy = y1 - y2;
  return dx * dx + dy * dy;
}

function killBoss() {
  const b = S.boss;
  const reward = 300 + 100 * b.cycle;
  addScore(reward);
  addFloat(b.x, b.y, '+' + reward, '#ffe66d');
  boom(b.x, b.y, b.color, 90, 360);
  S.shake = 14;
  for (let i = 0; i < 7; i++) spawnCrystal(b.x + rand(-60, 60), b.y + rand(-40, 40));
  spawnDrop(b.x, b.y, randomDrop());
  S.boss = null;
  S.enemyBullets.length = 0;
}

function update(dt) {
  S.time += dt;
  const ts = S.slowmo > 0 ? 0.45 : 1;
  const wdt = dt * ts;

  S.level = 1 + Math.floor(S.score / 500);

  if (!S.recordMode && allMaxed() && S.upTaken > 0) {
    S.recordMode = true;
    showBanner('ВСЕ УЛУЧШЕНИЯ МАКСИМАЛЬНЫ — РЕЖИМ РЕКОРДА ×5');
    showOverlay(null);
  }

  if (S.score >= S.nextUpgrade && S.state === 'playing' && !allMaxed()) openUpgrade();
  if (S.score >= S.nextBossScore && !S.boss && !S.bossPending && S.state === 'playing') {
    S.nextBossScore += 1200;
    S.bossPending = true;
    S.warnTimer = 2;
  }
  if (S.bossPending) {
    S.warnTimer -= dt;
    if (S.warnTimer <= 0) {
      S.bossPending = false;
      spawnBoss();
    }
  }

  const sh = S.ship;
  const accel = 1900;
  const maxSpd = 330 + 38 * up('engine');
  let ax = 0, ay = 0;
  if (keys.left) ax -= 1;
  if (keys.right) ax += 1;
  if (keys.up) ay -= 1;
  if (keys.down) ay += 1;
  if (ax !== 0 && ay !== 0) { ax *= 0.7071; ay *= 0.7071; }
  sh.vx += ax * accel * wdt;
  sh.vy += ay * accel * wdt;
  const damp = Math.pow(0.0006, wdt);
  sh.vx *= damp;
  sh.vy *= damp;
  const spd = Math.sqrt(sh.vx * sh.vx + sh.vy * sh.vy);
  if (spd > maxSpd) { sh.vx = sh.vx / spd * maxSpd; sh.vy = sh.vy / spd * maxSpd; }
  sh.x = clamp(sh.x + sh.vx * wdt, 20, W - 20);
  sh.y = clamp(sh.y + sh.vy * wdt, 60, H - 30);

  S.fireCd -= wdt;
  if (S.fireCd <= 0) fire();

  S.slowmo = Math.max(0, S.slowmo - dt);
  S.shield = Math.max(0, S.shield - dt);
  S.magnet = Math.max(0, S.magnet - dt);
  S.invuln = Math.max(0, S.invuln - dt);
  S.shake = Math.max(0, S.shake - dt * 30);
  S.hitFlash = Math.max(0, S.hitFlash - dt);
  S.bannerT = Math.max(0, S.bannerT - dt);

  for (const b of S.bullets) {
    b.x += b.vx * wdt;
    b.y += b.vy * wdt;
    if (b.x < 0 || b.x > W) {
      if (b.bounces > 0) { b.vx = -b.vx; b.bounces--; b.hits = []; }
      else b.dead = true;
    }
    if (b.y < -20 || b.y > H + 20) b.dead = true;
  }
  S.bullets = S.bullets.filter(function (b) { return !b.dead; });

  for (const b of S.enemyBullets) {
    b.x += b.vx * wdt;
    b.y += b.vy * wdt;
    b.t += wdt;
    if (b.x < -30 || b.x > W + 30 || b.y < -30 || b.y > H + 30) b.dead = true;
    if (dist2(b.x, b.y, sh.x, sh.y) < Math.pow(b.r + sh.r - 2, 2)) {
      b.dead = true;
      hitShip();
    }
  }
  S.enemyBullets = S.enemyBullets.filter(function (b) { return !b.dead; });

  S.spawnTimer -= wdt;
  if (S.spawnTimer <= 0 && !S.boss && !S.bossPending) {
    if (S.level >= 4) {
      const n = S.recordMode ? randInt(2, 4) : randInt(1, 2);
      for (let i = 0; i < n; i++) spawnAsteroid({});
    } else {
      spawnAsteroid({});
    }
    S.spawnTimer = spawnInterval();
  }
  S.cometTimer -= wdt;
  if (S.cometTimer <= 0) {
    spawnAsteroid({comet: true, size: 1});
    S.cometTimer = (S.recordMode ? 1.6 : Math.max(3, 9 - S.level * 0.4));
  }
  if (S.boss) {
    if (Math.random() < wdt * 0.5) spawnAsteroid({size: 1});
  }

  for (const a of S.asteroids) {
    a.x += a.vx * wdt;
    a.y += a.vy * wdt;
    a.rot += a.vr * wdt;
    a.hitFlash = Math.max(0, a.hitFlash - dt);
    if (a.x < a.r) { a.x = a.r; a.vx = Math.abs(a.vx); }
    if (a.x > W - a.r) { a.x = W - a.r; a.vx = -Math.abs(a.vx); }
    if (a.y > H + a.r + 20) a.dead = true;
    if (dist2(a.x, a.y, sh.x, sh.y) < Math.pow(a.r + sh.r - 2, 2)) {
      if (S.shield > 0 && !a.comet) {
        destroyAsteroid(a);
      } else if (!a.armored || S.shield > 0) {
        a.dead = true;
        destroyAsteroid(a);
        if (S.shield <= 0) hitShip();
      } else {
        hitShip();
      }
    }
  }
  S.asteroids = S.asteroids.filter(function (a) { return !a.dead; });

  for (const b of S.bullets) {
    if (b.dead) continue;
    for (const a of S.asteroids) {
      if (a.dead) continue;
      if (dist2(b.x, b.y, a.x, a.y) < Math.pow(a.r + b.r, 2)) {
        hitAsteroid(a, b);
        if (b.dead) break;
      }
    }
    const boss = S.boss;
    if (boss && !b.dead) {
      if (b.hits.indexOf(boss) === -1 && dist2(b.x, b.y, boss.x, boss.y) < Math.pow(boss.r + b.r, 2)) {
        b.hits.push(boss);
        boss.hp -= b.dmg;
        boom(b.x, b.y, '#ffe66d', 5, 110);
        if (b.pierce <= b.hits.length) b.dead = true;
        if (boss.hp <= 0) killBoss();
      }
    }
  }
  S.bullets = S.bullets.filter(function (b) { return !b.dead; });

  S.crystalTimer -= wdt;
  if (S.crystalTimer <= 0) {
    spawnCrystal(rand(30, W - 30), -20);
    S.crystalTimer = rand(1.5, 3.5);
  }
  const magnetR = S.magnet > 0 ? 320 : up('magnet') > 0 ? 90 + 65 * up('magnet') : 0;
  for (const c of S.crystals) {
    c.t += wdt * 4;
    c.y += c.vy * wdt;
    c.x += c.vx * wdt;
    const d2 = dist2(c.x, c.y, sh.x, sh.y);
    if (magnetR > 0 && d2 < magnetR * magnetR) {
      const d = Math.sqrt(d2) || 1;
      c.x += (sh.x - c.x) / d * 260 * wdt;
      c.y += (sh.y - c.y) / d * 260 * wdt;
    }
    if (d2 < Math.pow(c.r + sh.r + 6, 2)) {
      c.dead = true;
      const val = Math.round(15 * (1 + 0.5 * up('crystal')));
      addScore(val);
      addFloat(c.x, c.y, '+' + val, '#5ef2ff');
      boom(c.x, c.y, '#5ef2ff', 6, 90);
    }
    if (c.y > H + 20) c.dead = true;
  }
  S.crystals = S.crystals.filter(function (c) { return !c.dead; });

  S.dropTimer -= wdt;
  if (S.dropTimer <= 0) {
    spawnDrop(rand(40, W - 40), -20, randomDrop());
    S.dropTimer = S.recordMode ? 9 : rand(14, 22);
  }
  for (const d of S.drops) {
    d.t += wdt;
    d.y += d.vy * wdt;
    if (dist2(d.x, d.y, sh.x, sh.y) < Math.pow(d.r + sh.r + 4, 2)) {
      d.dead = true;
      if (d.kind === 'shield') { S.shield = 8; addFloat(sh.x, sh.y - 30, 'Щит!', '#7df9ff'); }
      if (d.kind === 'slow') { S.slowmo = 6; addFloat(sh.x, sh.y - 30, 'Замедление!', '#c9a8ff'); }
      if (d.kind === 'magnet') { S.magnet = 8; addFloat(sh.x, sh.y - 30, 'Магнит!', '#ffb545'); }
      boom(d.x, d.y, '#ffe66d', 12, 140);
    }
    if (d.y > H + 20) d.dead = true;
  }
  S.drops = S.drops.filter(function (d) { return !d.dead; });

  if (S.boss) updateBoss(wdt);

  for (const p of S.particles) {
    p.x += p.vx * wdt;
    p.y += p.vy * wdt;
    p.vx *= Math.pow(0.2, wdt);
    p.vy *= Math.pow(0.2, wdt);
    p.life -= dt;
    if (p.life <= 0) p.dead = true;
  }
  S.particles = S.particles.filter(function (p) { return !p.dead; });

  for (const f of S.floats) {
    f.y -= 40 * dt;
    f.life -= dt;
    if (f.life <= 0) f.dead = true;
  }
  S.floats = S.floats.filter(function (f) { return !f.dead; });

  if (!isFinite(S.score)) S.score = 0;
  if (!isFinite(sh.x) || !isFinite(sh.y)) {
    sh.x = W / 2;
    sh.y = H - 90;
    sh.vx = 0;
    sh.vy = 0;
  }
  S.asteroids = S.asteroids.filter(function (a) { return isFinite(a.x) && isFinite(a.y); });
}

function drawAsteroid(a) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.rot);
  ctx.beginPath();
  for (let i = 0; i < a.verts.length; i++) {
    const v = a.verts[i];
    const x = Math.cos(v.a) * v.d;
    const y = Math.sin(v.a) * v.d;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  if (a.comet) {
    ctx.fillStyle = 'rgba(94,242,255,0.22)';
    ctx.strokeStyle = '#5ef2ff';
    ctx.lineWidth = 2;
  } else if (a.armored) {
    ctx.fillStyle = 'rgba(140,155,170,0.30)';
    ctx.strokeStyle = a.hitFlash > 0 ? '#ffffff' : '#9aa7b4';
    ctx.lineWidth = 2.5;
  } else {
    ctx.fillStyle = 'rgba(120,90,200,0.28)';
    ctx.strokeStyle = a.hitFlash > 0 ? '#ffffff' : '#b08aff';
    ctx.lineWidth = 2;
  }
  ctx.fill();
  ctx.stroke();
  if (a.hp < a.maxHp) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    const cracks = a.maxHp - a.hp;
    for (let i = 0; i < cracks; i++) {
      const ang = a.rot * 0 + i * 2.1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * a.r * 0.15, Math.sin(ang) * a.r * 0.15);
      ctx.lineTo(Math.cos(ang + 0.5) * a.r * 0.8, Math.sin(ang + 0.5) * a.r * 0.8);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawShip() {
  const m = MODELS[modelIndex()];
  const s = m.w;
  const sh = S.ship;
  const blink = S.invuln > 0 && Math.floor(S.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(sh.x, sh.y);
  if (blink) ctx.globalAlpha = 0.35;
  ctx.shadowColor = m.color;
  ctx.shadowBlur = 16;
  const barrels = 1 + up('cannons');
  ctx.fillStyle = m.glow;
  for (let i = 0; i < barrels; i++) {
    const frac = barrels === 1 ? 0 : i / (barrels - 1) - 0.5;
    ctx.fillRect(frac * 16 - 1.5, -24 * s, 3, 9);
  }
  ctx.beginPath();
  ctx.moveTo(0, -18 * s);
  ctx.lineTo(9 * s, -2);
  ctx.lineTo(16 * s, 9 * s);
  ctx.lineTo(7 * s, 6);
  ctx.lineTo(5 * s, 15 * s);
  ctx.lineTo(-5 * s, 15 * s);
  ctx.lineTo(-7 * s, 6);
  ctx.lineTo(-16 * s, 9 * s);
  ctx.lineTo(-9 * s, -2);
  ctx.closePath();
  ctx.fillStyle = 'rgba(10,20,35,0.9)';
  ctx.fill();
  ctx.strokeStyle = m.color;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (S.shield > 0) {
    ctx.beginPath();
    ctx.arc(0, 0, 26 * s, 0, TAU);
    ctx.strokeStyle = 'rgba(125,249,255,' + (0.4 + 0.25 * Math.sin(S.time * 8)) + ')';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawBoss() {
  const b = S.boss;
  if (!b) return;
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.shadowColor = b.color;
  ctx.shadowBlur = 22;
  ctx.beginPath();
  const n = 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + Math.PI / 6;
    const x = Math.cos(a) * b.r;
    const y = Math.sin(a) * b.r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(20,10,35,0.92)';
  ctx.fill();
  ctx.strokeStyle = b.rage && Math.floor(S.time * 8) % 2 === 0 ? '#ffffff' : b.color;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, b.r * 0.35, 0, TAU);
  ctx.fillStyle = b.color;
  ctx.globalAlpha = 0.7;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
  const bw = Math.min(420, W * 0.5);
  const bx = (W - bw) / 2;
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(bx, 26, bw, 10);
  ctx.fillStyle = b.color;
  ctx.fillRect(bx, 26, bw * clamp(b.hp / b.maxHp, 0, 1), 10);
  ctx.fillStyle = '#fff';
  ctx.font = '12px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(b.name + (b.rage ? ' — ЯРОСТЬ' : ''), W / 2, 20);
}

function render() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0b0b1e');
  g.addColorStop(0.5, '#120d26');
  g.addColorStop(1, '#0a0a18');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  if (S.shake > 0) ctx.translate(rand(-S.shake, S.shake) * 0.4, rand(-S.shake, S.shake) * 0.4);

  for (const st of stars) {
    st.y += st.v * (S.state === 'playing' ? (S.slowmo > 0 ? 0.45 : 1) : 0.3) * lastDt;
    if (st.y > H) { st.y = 0; st.x = Math.random() * W; }
    ctx.globalAlpha = st.a;
    ctx.fillStyle = '#dfe8ff';
    ctx.fillRect(st.x, st.y, st.s, st.s);
  }
  ctx.globalAlpha = 1;

  for (const c of S.crystals) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.t);
    ctx.shadowColor = '#5ef2ff';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 0);
    ctx.lineTo(0, 7);
    ctx.lineTo(-5, 0);
    ctx.closePath();
    ctx.fillStyle = '#5ef2ff';
    ctx.fill();
    ctx.restore();
  }

  for (const d of S.drops) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.shadowColor = '#ffe66d';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(0, 0, d.r, 0, TAU);
    ctx.fillStyle = 'rgba(255,230,109,0.16)';
    ctx.fill();
    ctx.strokeStyle = '#ffe66d';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffe66d';
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(d.kind === 'shield' ? 'Щ' : d.kind === 'slow' ? 'Т' : 'М', 0, 1);
    ctx.restore();
  }

  for (const a of S.asteroids) drawAsteroid(a);

  for (const b of S.bullets) {
    ctx.save();
    ctx.shadowColor = damageTierColor(b.dmg);
    ctx.shadowBlur = 8;
    ctx.fillStyle = damageTierColor(b.dmg);
    ctx.beginPath();
    ctx.ellipse(b.x, b.y, b.r * 0.55, b.r * 1.4, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  for (const b of S.enemyBullets) {
    ctx.save();
    ctx.shadowColor = '#ff5470';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ff5470';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  if (S.boss) drawBoss();
  if (S.ship && S.state !== 'gameover') drawShip();

  for (const p of S.particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  for (const f of S.floats) {
    ctx.globalAlpha = clamp(f.life, 0, 1);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 14px "Segoe UI", sans-serif';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  if (S.warnTimer > 0 && Math.floor(S.time * 6) % 2 === 0) {
    ctx.fillStyle = 'rgba(255,84,112,0.14)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ff5470';
    ctx.font = 'bold 40px "Segoe UI", sans-serif';
    ctx.fillText('ВНИМАНИЕ: БОСС', W / 2, H / 2 - 60);
  }

  if (S.hitFlash > 0) {
    ctx.fillStyle = 'rgba(255,60,90,' + (S.hitFlash * 0.7) + ')';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

let lastDt = 0.016;
function updateHud() {
  document.getElementById('hud-score').textContent = 'Очки: ' + Math.round(S.score);
  document.getElementById('hud-record').textContent = 'Рекорд: ' + S.record;
  document.getElementById('hud-level').textContent = 'Ур. ' + S.level;
  document.getElementById('hud-model').textContent = MODELS[modelIndex()].name;
  document.getElementById('hud-lives').textContent = '♥'.repeat(Math.max(0, S.lives)) + '♡'.repeat(Math.max(0, S.maxLives - S.lives));
  const parts = [];
  if (S.shield > 0) parts.push('Щит ' + Math.ceil(S.shield));
  if (S.slowmo > 0) parts.push('Замедление ' + Math.ceil(S.slowmo));
  if (S.magnet > 0) parts.push('Магнит ' + Math.ceil(S.magnet));
  document.getElementById('hud-bonus').textContent = parts.join('  ');
}

let lastTime = performance.now();
function loop(now) {
  try {
    let dt = (now - lastTime) / 1000;
    lastTime = now;
    dt = clamp(dt, 0, 0.05);
    lastDt = dt;
    if (S.state === 'playing') {
      update(dt);
      updateHud();
      render();
    } else {
      for (const p of S.particles) {
        p.x += p.vx * dt * 0.3;
        p.y += p.vy * dt * 0.3;
        p.life -= dt;
        if (p.life <= 0) p.dead = true;
      }
      S.particles = S.particles.filter(function (p) { return !p.dead; });
      render();
    }
  } catch (err) {
    console.error(err);
  }
  requestAnimationFrame(loop);
}

resize();
S.record = loadRecord();
showOverlay('menu');
updateHud();
requestAnimationFrame(loop);
