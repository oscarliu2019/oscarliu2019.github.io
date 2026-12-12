// The arcade simulation runs without WebGL. X and Y are the coordinates on the flight display.
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const waves = ['日落港', '霓虹航道', '风暴领主'];
export const gear = [
  { name: '星光连发', info: '自动攻击加快 40%' },
  { name: '光翼增幅', info: '锁定范围扩大 45%' },
  { name: '紧急修复', info: '增加 1 格上限，恢复 3 格' },
  { name: '回旋引擎', info: '翻滚冷却缩短 45%' },
];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const pulse = (s, type, x, y) => s.effects.push({ id: ++s.serial, type, x, y, age: 0 });
function wave(s) {
  const count = [3, 4, 1][s.round];
  s.time = 0;
  s.delay = 0;
  s.phase = 'live';
  s.balls = [];
  s.shots = [];
  s.effects = [];
  s.cool = 0;
  s.roll = 0;
  s.holding = false;
  s.charge = 0;
  s.links = [];
  s.surge = 0;
  s.burstDelay = 0;
  s.volley = [];
  s.storm = null;
  s.passes = 0;
  s.escaped = 0;
  s.perfect = 0;
  s.flash = 0;
  s.lock = null;
  s.reload = 0;
  s.goX = s.goY = s.x = s.y = 0;
  s.foes = Array.from({ length: count }, (_, i) => {
    const boss = s.round === 2;
    const health = (boss ? 43 : s.round === 0 ? 6 : 8) + (boss ? 6 : 1) * s.level;
    return {
      id: i,
      boss,
      x: 0,
      y: 0,
      hp: health,
      max: health,
      bank: 0,
      lit: 0,
      wind: 0,
      evade: 0,
      slip: 0,
      follow: 0,
      next: 1.55 + i * (s.round === 0 ? 1.12 : 0.71),
      swoop: 0,
    };
  });
  positions(s, 0);
}
export function newDuel(level = 0) {
  const s = {
    phase: 'ready',
    round: 0,
    level,
    hp: 5,
    max: 5,
    score: 0,
    serial: 0,
    skills: [],
    deflected: 0,
    counters: 0,
    maxLinks: 0,
    kills: 0,
    chain: 0,
    top: 0,
    streak: 0,
    range: 1.36,
    cooldown: 4,
    interval: 0.205,
  };
  wave(s);
  s.phase = 'ready';
  return s;
}
export function moveTo(s, x, y) {
  if (s.phase === 'ready') s.phase = 'live';
  if (s.phase !== 'live') return;
  const nextX = clamp(x, -4, 4),
    nextY = clamp(y, -2.42, 2.42);
  // A quick finger sweep may cross a target between animation frames.
  if (s.holding && !s.burstDelay) {
    const dx = nextX - s.goX,
      dy = nextY - s.goY;
    const len = dx * dx + dy * dy;
    for (const f of s.foes) {
      if (!f.hp || s.links.includes(f.id)) continue;
      const t = len ? clamp(((f.x - s.goX) * dx + (f.y - s.goY) * dy) / len, 0, 1) : 0;
      if (Math.hypot(f.x - s.goX - t * dx, f.y - s.goY - t * dy) <= s.range) s.links.push(f.id);
    }
  }
  s.goX = nextX;
  s.goY = nextY;
}
export function upgrade(s, index) {
  if (s.phase !== 'upgrade' || !gear[index] || s.skills.includes(index)) return;
  s.skills.push(index);
  if (index === 0) s.interval /= 1.4;
  if (index === 1) s.range *= 1.45;
  if (index === 2) {
    s.max++;
    s.hp = Math.min(s.max, s.hp + 3);
  }
  if (index === 3) s.cooldown *= 0.55;
  s.round++;
  wave(s);
}
function positions(s, dt) {
  const t = s.time * (1 + s.level * 0.12);
  for (const f of s.foes) {
    const k = f.id,
      prev = f.x;
    if (!s.round) {
      f.x = (k - 1) * 3.15 + Math.sin(t * 1.16 + k * Math.PI) * 0.76;
      f.y = (k === 1 ? -0.69 : 1.08) + 0.72 * Math.sin(t * 1.56 + k * Math.PI);
    } else if (s.round === 1) {
      const a = t * 0.72 + (k * Math.PI) / 2;
      f.x = 3.68 * Math.sin(a);
      f.y = 1.84 * Math.cos(a) + 0.39 * Math.sin(a * 3);
    } else {
      const fast = f.hp <= f.max / 2;
      f.swoop += dt * (fast ? 1.37 : 0.91) * (1 + s.level * 0.09);
      f.x = 2.13 * Math.sin(f.swoop) + 0.27 * Math.sin(f.swoop * 2.24);
      f.y = 0.43 + 1.43 * Math.sin(f.swoop * 1.48);
    }
    // Scouts drift toward the player's lane, then peel away after being tagged.
    f.follow += (s.x - f.follow) * (1 - Math.exp(-dt * 0.73));
    f.slip *= Math.exp(-dt * 3.5);
    f.evade += (f.slip - f.evade) * (1 - Math.exp(-dt * 11));
    if (!f.boss) {
      f.x = clamp(f.x * 0.86 + f.follow * 0.14 + f.evade, -3.76, 3.76);
    }
    f.bank = dt ? clamp(((prev - f.x) / dt) * 0.102, -0.57, 0.57) : 0;
    f.lit = Math.max(0, f.lit - dt);
    f.wind = clamp(1 - (f.next - s.time) / 0.66, 0, 1);
  }
}
function damage(s, f, n) {
  if (f.hp <= 0) return;
  if (f.hp % 3 === 0) f.slip = (f.x > 0 ? -1 : 1) * 1.21;
  f.hp = Math.max(0, f.hp - n);
  f.lit = 0.079;
  s.score += 10;
  if (f.hp === 0) {
    s.kills++;
    s.score += f.boss ? 800 : 150;
    pulse(s, 'break', f.x, f.y);
  }
}
// Sweeping the same group is deliberate: keep a mark after leaving it, then let go.
export function hold(s) {
  if (s.phase === 'ready') moveTo(s, s.x, s.y);
  if (s.phase === 'live') s.holding = true;
}
export function cancel(s) {
  s.holding = false;
  s.charge = 0;
  s.links = [];
}
export function unleash(s) {
  if (!s.holding || s.phase !== 'live') return 0;
  const tags = s.links.filter((i) => s.foes[i].hp > 0);
  const n = tags.length;
  cancel(s);
  if (!n || s.burstDelay > 0) return 0;
  s.maxLinks = Math.max(s.maxLinks, n);
  s.surge = 0.48;
  s.burstDelay = 0.86;
  s.volley = tags.map((i) => ({ x: s.foes[i].x, y: s.foes[i].y }));
  s.score += n * n * 24;
  for (const i of tags) {
    const f = s.foes[i];
    damage(s, f, f.boss ? (n === 3 ? 3 : 2) : Math.min(6, 2 * n));
    pulse(s, 'link', f.x, f.y);
  }
  if (n >= 3) {
    s.deflected += s.balls.length;
    s.balls = [];
  }
  if (s.foes.every((f) => !f.hp)) clearWave(s);
  return n;
}
function clearWave(s) {
  cancel(s);
  s.balls = [];
  s.shots = [];
  s.storm = null;
  s.lock = null;
  s.delay = 0.8;
  s.phase = 'clear';
  s.score += s.hp * 35;
}
export const closeBall = (s, p) => Math.hypot(p.toX - s.x, p.toY - s.y) < 1.04;
export const perfectWindow = (s, p) => closeBall(s, p) && (1 - p.t) * p.duration <= 0.33;
export function roll(s) {
  if (s.phase !== 'live' || s.cool > 0) return false;
  s.roll = 0.79;
  s.cool = s.cooldown;
  const perfect = s.balls.some((p) => perfectWindow(s, p));
  if (perfect) {
    s.perfect = 1.1;
    s.counters++;
    s.score += 120;
    s.cool *= 0.5;
  }
  s.deflected += s.balls.length;
  s.score += s.balls.length * 30;
  if (s.balls.length) {
    for (const f of s.foes) damage(s, f, perfect ? 3 : 1);
  }
  s.balls = [];
  pulse(s, 'roll', s.x, s.y);
  if (s.foes.every((f) => f.hp <= 0)) clearWave(s);
  return true;
}
function impact(s) {
  if (s.roll || s.flash) return;
  s.hp--;
  s.flash = 1.16;
  s.chain = 0;
  pulse(s, 'hurt', s.x, s.y);
  if (!s.hp) {
    cancel(s);
    s.phase = 'lost';
    s.lock = null;
  }
}
const gapRadius = 1.33;
function advanceStorm(s, dt) {
  const f = s.foes[0];
  if (!s.storm && s.passes < 2 && f.hp / f.max <= [0.73, 0.36][s.passes]) {
    const duration = 1.83 - s.level * 0.16;
    s.storm = { x: s.x > 0 ? -2.23 : 2.23, left: duration, duration, radius: gapRadius };
    s.passes++;
    s.balls = [];
    f.next = s.time + duration + 0.25;
  }
  if (!s.storm) return;
  s.storm.left -= dt;
  if (s.storm.left > 0) return;
  if (s.roll || Math.abs(s.x - s.storm.x) <= gapRadius) {
    s.score += 150;
    s.escaped = 0.86;
  } else impact(s);
  s.storm = null;
}
export function step(s, dt) {
  if (s.phase !== 'live' && s.phase !== 'clear' && s.phase !== 'lost') return;
  s.surge = Math.max(0, s.surge - dt);
  s.burstDelay = Math.max(0, s.burstDelay - dt);
  s.effects = s.effects.filter((p) => (p.age += dt) < 0.76);
  if (s.phase === 'lost') return;
  if (s.phase === 'clear') {
    s.delay -= dt;
    if (s.delay <= 0) s.phase = s.round === 2 ? 'won' : 'upgrade';
    return;
  }
  // Give the player a short breath after releasing a chain.
  if (s.surge > 0.235) dt *= 0.33;
  s.time += dt;
  for (const key of ['roll', 'cool', 'reload', 'perfect', 'flash', 'streak', 'escaped'])
    s[key] = Math.max(0, s[key] - dt);
  if (!s.streak) s.chain = 0;
  const a = 1 - Math.exp(-dt * 14);
  s.x += (s.goX - s.x) * a;
  s.y += (s.goY - s.y) * a;
  positions(s, dt);
  if (s.round === 2) advanceStorm(s, dt);
  if (s.phase === 'lost') return;
  let target = null,
    near = Infinity;
  for (const f of s.foes) {
    if (f.hp <= 0) continue;
    const d = dist(s, f);
    if (d < near && d <= s.range + (f.boss ? 0.54 : 0)) {
      near = d;
      target = f;
    }
    if (s.time >= f.next) {
      const furious = f.boss && f.hp <= f.max * 0.5;
      const spread = furious ? [-1.8, 0, 1.8] : [0];
      for (const dx of spread) {
        s.balls.push({
          id: ++s.serial,
          x: f.x,
          y: f.y,
          toX: s.x + dx,
          toY: s.y,
          t: 0,
          duration: (furious ? 1.04 : 1.29) - s.level * 0.119,
        });
      }
      f.next =
        s.time + (f.boss ? (furious ? 1.17 : 1.49) : s.round === 1 ? 3.37 : 4.12) * (1 - s.level * 0.095);
    }
  }
  s.lock = target?.id ?? null;
  if (s.holding && !s.burstDelay) {
    s.links = s.links.filter((i) => s.foes[i].hp > 0);
    if (target) {
      const tagged = s.links.includes(target.id);
      if (!tagged) s.links.push(target.id);
      if (target.boss && s.links.length < 3) {
        s.charge += dt;
        if (s.charge >= 0.53) {
          s.charge = 0;
          s.links.push(target.id);
        }
      }
    }
  }
  if (target && s.reload === 0) {
    s.reload = s.interval;
    s.shots.push({ id: ++s.serial, x: s.x, y: s.y, who: target.id, t: 0 });
  }
  s.shots = s.shots.filter((p) => {
    p.t += dt / 0.17;
    if (p.t < 1) return true;
    const f = s.foes[p.who];
    if (f.hp > 0) {
      s.chain++;
      s.streak = 1.34;
      s.top = Math.max(s.top, s.chain);
      s.score += Math.min(10, s.chain - 1) * 2;
      damage(s, f, 1);
    }
    return false;
  });
  if (s.foes.every((f) => f.hp <= 0)) {
    clearWave(s);
    return;
  }
  s.balls = s.balls.filter((p) => {
    p.t += dt / p.duration;
    if (p.t < 1) return true;
    if (closeBall(s, p)) impact(s);
    return false;
  });
}
