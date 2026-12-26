// 浏览器单机与房间服务共用。坐标以脚底中心为准，速度为像素/秒，计时单位为秒。
export const CFG = Object.freeze({
  width: 1200, height: 600, seconds: 90, hz: 60, hp: 100,
  speed: 300, jumpSpeed: 760, gravity: 1960,
  dashSpeed: 900, dashTime: 10 / 60, dashCd: 2,
  fireCd: 0.5, damage: 25, shotSpeed: 700, shotGravity: 1150,
  skillCd: 6, burstSize: 5, burstCd: 0.1, burstDamage: 15,
  respawn: 2.2, shield: 1.3,
});

// 单向平台：上升时穿过，下降时站稳，按下可主动穿过悬空平台。
export const PLATFORMS = [
  { x: 0, y: 540, w: 1200 },
  { x: 110, y: 424, w: 260 }, { x: 830, y: 424, w: 260 },
  { x: 442, y: 324, w: 316 },
  { x: 220, y: 232, w: 190 }, { x: 790, y: 232, w: 190 },
];
const starts = [[340, 540], [860, 540], [200, 424], [1000, 424],
  [315, 232], [885, 232], [600, 324], [600, 540]];
const dt = 1 / CFG.hz;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const inBounds = x => clamp(x, 24, CFG.width - 24);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const tick = value => value <= dt + 1e-8 ? 0 : value - dt;

function spawn([x, y]) {
  return {
    x, y, vx: 0, vy: 0, dir: x > CFG.width / 2 ? -1 : 1, grounded: true,
    hp: CFG.hp, respawn: 0, shield: 0, hit: 0, throwing: 0, dash: 0,
    dashCd: 0, skillCd: 0, fireCd: 0, ammo: 0, jumpTarget: null,
  };
}

export function createGame(roster, seconds = CFG.seconds) {
  return {
    players: roster.map(({ id, name, color, bot }, i) =>
      ({ id, name, color, bot: !!bot, score: 0, ...spawn(starts[i]) })),
    shots: [], events: [], frame: 0, nextShot: 0,
    time: seconds, done: false,
  };
}

export function ranking(state) {
  const sorted = [...state.players].sort((a, b) => b.score - a.score);
  let rank = 0;
  return sorted.map((p, i) => {
    if (i === 0 || p.score !== sorted[i - 1].score) rank = i + 1;
    return { ...p, rank };
  });
}

function notify(state, p, type) {
  state.events.push({ type, x: p.x, y: p.y, id: p.id });
}

function respawn(state, p) {
  // 选离最近敌人最远的出生点，不让一群人刚复活就挤在一起。
  const enemies = state.players.filter(q => q !== p && !q.respawn);
  let best = -1, spot;
  for (const [x, y] of starts) {
    const safety = Math.min(...enemies.map(q => distance(q, { x, y })));
    if (safety > best) {
      best = safety;
      spot = [x, y];
    }
  }
  Object.assign(p, spawn(spot), { shield: CFG.shield });
  notify(state, p, 'spawn');
}

function nearest(players, p, forwardOnly = false) {
  let chosen, best = Infinity;
  for (const other of players) {
    if (other === p || other.respawn) continue;
    if (forwardOnly && (other.x - p.x) * p.dir < 0) continue;
    const d = distance(other, p);
    if (d < best) {
      chosen = other;
      best = d;
    }
  }
  return chosen;
}

// 电脑也通过按键移动和攻击。按所在层寻找下一块跳得上的台阶。
function think(state, p) {
  const enemy = nearest(state.players, p);
  if (!enemy) return {};
  const dx = enemy.x - p.x, dy = enemy.y - p.y;
  const phase = state.frame + p.color * 79;
  let direction = Math.abs(dx) > 220 ? Math.sign(dx) : 0;
  let jump = false, down = false, dash = false;
  if (Math.abs(dx) < 90 + 12 * p.color) direction = dx > 0 ? -1 : 1;
  if (!p.grounded && p.jumpTarget !== null) {
    // 起跳后锁定落点，不能在半空中提前改道去下一层。
    direction = Math.abs(p.jumpTarget - p.x) < 3 ? 0 : Math.sign(p.jumpTarget - p.x);
  } else if (p.grounded && dy < -70) {
    const above = PLATFORMS.filter(q => q.y < p.y && q.y >= p.y - 140);
    const via = enemy.y < PLATFORMS[1].y && p.y === PLATFORMS[0].y ? p.x : enemy.x;
    above.sort((a, b) => Math.abs(a.x + a.w / 2 - via) - Math.abs(b.x + b.w / 2 - via));
    const ledge = above[0];
    if (ledge) {
      const gap = clamp(p.x, ledge.x + 25, ledge.x + ledge.w - 25) - p.x;
      direction = Math.sign(gap);
      jump = Math.abs(gap) < 132;
      if (jump) p.jumpTarget = gap + p.x;
    }
  } else if (dy > 78 && p.grounded) {
    down = true;
  } else if (p.grounded && phase % 149 === 0) {
    jump = true;
  }
  // 同层拉开距离时，台边停步，避免反复摔下去再爬回来。
  if (p.grounded && !jump && !down && direction * dx < 0) {
    const next = p.x + direction * 15;
    if (!PLATFORMS.some(q => q.y === p.y && next >= q.x && next <= q.x + q.w)) direction = 0;
  }

  const threat = state.shots.find(shot => {
    if (shot.owner === p.id || !shot.vx) return false;
    const t = (p.x - shot.x) / shot.vx;
    return t > 0 && t < 0.19 &&
      Math.abs(shot.y + shot.vy * t + CFG.shotGravity * t * t / 2 - (p.y - 28)) < 40;
  });
  if (threat && !p.dashCd && phase % 85 < 62) {
    dash = true;
    direction = -Math.sign(threat.vx);
  } else if (threat && phase % 18 === 0) {
    jump = true;
  }
  const inRange = distance(enemy, p) < 540 && enemy.shield < 0.4;
  return {
    left: direction < 0, right: direction > 0, jump, down, dash,
    fire: inRange && phase % 49 < 15, skill: inRange && phase % 253 < 12,
  };
}

function move(state, p, keys) {
  const dir = Number(!!keys.right) - Number(!!keys.left);
  if (dir && !p.dash) p.dir = dir;
  if (keys.dash && !p.dashCd) {
    p.dash = CFG.dashTime;
    p.dashCd = CFG.dashCd;
    notify(state, p, 'dash');
  }
  if (p.grounded && keys.down && p.y < PLATFORMS[0].y) {
    p.y += 1;
    p.grounded = false;
  } else if (p.grounded && keys.jump) {
    p.vy = -CFG.jumpSpeed;
    p.grounded = false;
    notify(state, p, 'jump');
  }
  p.vx = p.dash ? p.dir * CFG.dashSpeed : dir * CFG.speed;
  p.x = inBounds(p.x + p.vx * dt);
  p.vy += CFG.gravity * dt;
  const oldY = p.y, wasGrounded = p.grounded;
  p.y += p.vy * dt;
  p.grounded = false;
  for (const q of PLATFORMS) {
    if (p.x < q.x - 10 || p.x > q.x + q.w + 10 || oldY > q.y || p.y < q.y) continue;
    p.y = q.y;
    p.vy = 0;
    p.grounded = true;
    p.jumpTarget = null;
    if (!wasGrounded) notify(state, p, 'land');
    break;
  }
}

function shoot(state, p, keys) {
  if (keys.skill && !p.skillCd) {
    p.ammo = CFG.burstSize;
    p.skillCd = CFG.skillCd;
    p.fireCd = 0;
    notify(state, p, 'skill');
  }
  if (p.fireCd || (!keys.fire && !p.ammo)) return;
  const rapid = p.ammo > 0;
  if (rapid) p.ammo--;
  p.fireCd = p.ammo ? CFG.burstCd : CFG.fireCd;
  p.throwing = 0.18;

  // 只在出手瞬间计算抛物线。站定时可转身，跑动时只瞄前方。
  const enemy = nearest(state.players, p, !!(keys.left || keys.right || p.dash));
  let vx = p.dir * CFG.shotSpeed, vy = -390;
  if (enemy && distance(p, enemy) < 575) {
    const dx = enemy.x - p.x, dy = enemy.y - p.y;
    p.dir = Math.sign(dx) || p.dir;
    const t = Math.max(0.18, Math.abs(dx) / CFG.shotSpeed, Math.abs(dy) / 475);
    vx = dx / t;
    vy = dy / t - CFG.shotGravity * t / 2;
  }
  state.shots.push({
    id: state.nextShot++, owner: p.id, rapid,
    x: p.x, y: p.y - 30, vx, vy,
  });
  notify(state, p, 'throw');
}

function advanceShot(state, shot) {
  const oldY = shot.y;
  shot.x += shot.vx * dt;
  shot.y += shot.vy * dt + CFG.shotGravity * dt * dt / 2;
  shot.vy += CFG.shotGravity * dt;
  if (shot.x < 0 || shot.x > CFG.width) return false;
  for (const p of state.players) {
    if (p.id === shot.owner || p.respawn || p.dash || p.shield) continue;
    if (Math.abs(p.x - shot.x) > 30 || Math.abs(p.y - 28 - shot.y) > 34) continue;
    p.hit = 0.17;
    p.hp = Math.max(0, p.hp - (shot.rapid ? CFG.burstDamage : CFG.damage));
    notify(state, p, 'hit');
    if (p.hp === 0) {
      const shooter = state.players.find(q => q.id === shot.owner);
      if (shooter) shooter.score++;
      p.respawn = CFG.respawn;
      p.vx = p.vy = p.dash = p.throwing = p.ammo = 0;
      notify(state, p, 'ko');
    }
    return false;
  }
  return !PLATFORMS.some(q => shot.x >= q.x && shot.x <= q.x + q.w &&
    oldY <= q.y && shot.y >= q.y);
}

export function step(state, inputs = {}) {
  state.events = [];
  if (state.done) return;
  state.frame++;
  const actions = state.players.map(p => {
    if (p.respawn) return {};
    return p.bot ? think(state, p) : inputs[p.id] || {};
  });
  state.players.forEach((p, i) => {
    if (p.respawn) {
      p.respawn = tick(p.respawn);
      if (!p.respawn) respawn(state, p);
      return;
    }
    p.shield = tick(p.shield);
    p.dash = tick(p.dash);
    p.dashCd = tick(p.dashCd);
    p.skillCd = tick(p.skillCd);
    p.fireCd = tick(p.fireCd);
    p.hit = tick(p.hit);
    p.throwing = tick(p.throwing);
    move(state, p, actions[i]);
  });
  state.players.forEach((p, i) => {
    if (!p.respawn) shoot(state, p, actions[i]);
  });
  state.shots = state.shots.filter(shot => advanceShot(state, shot));
  state.time = Math.max(0, Math.round(state.time * CFG.hz - 1) / CFG.hz);
  state.done = !state.time;
}
