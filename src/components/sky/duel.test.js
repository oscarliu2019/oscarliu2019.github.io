import { newDuel, moveTo, step, roll, upgrade, hold, unleash, cancel } from './duel';
const advance = (s, n) => {
  for (let i = 0; i < n; i++) step(s, 1 / 60);
};
test('input starts the match, boundaries and idle defeat', () => {
  const s = newDuel();
  advance(s, 600);
  expect(s.time).toBe(0);
  moveTo(s, 55, -12);
  advance(s, 90);
  expect(s.x).toBeCloseTo(4);
  expect(s.y).toBeCloseTo(-2.42);
  advance(s, 1800);
  expect(s.phase).toBe('lost');
  expect(s.hp).toBe(0);
});
test('rolling clears incoming stars, blocks repeats and awards a counter', () => {
  const s = newDuel();
  moveTo(s, -4, -2);
  advance(s, 100);
  expect(s.balls.length).toBe(1);
  expect(roll(s)).toBe(true);
  expect(roll(s)).toBe(false);
  expect(s.foes[0].hp).toBe(s.foes[0].max - 1);
  expect(s.balls).toHaveLength(0);
  advance(s, 250);
  expect(s.cool).toBe(0);
});
test.each([0, 1, 2])('all three waves clear at level %i with movement, upgrades and counters', (level) => {
  const s = newDuel(level);
  for (let i = 0; i < 60 * 90 && s.phase !== 'won' && s.phase !== 'lost'; i++) {
    if (s.phase === 'upgrade') upgrade(s, s.round === 0 ? 0 : 2);
    const f = s.foes.find((f) => f.hp > 0);
    if (f) moveTo(s, f.x, f.y);
    if (s.balls.some((b) => b.t > 0.81)) roll(s);
    step(s, 1 / 60);
  }
  expect(s.phase).toBe('won');
  expect(s.skills).toEqual([0, 2]);
  expect(s.kills).toBe(8);
  expect(s.score).toBeGreaterThan(2000);
});

test('late roll only rewards a nearby ball and shortens cooldown', () => {
  const s = newDuel();
  moveTo(s, 0, 0);
  s.balls = [{ t: 0.8, duration: 1.2, toX: 0, toY: 0 }];
  const before = s.foes[0].hp;
  expect(roll(s)).toBe(true);
  expect(s.foes[0].hp).toBe(before - 3);
  expect(s.cool).toBe(2);
  expect(s.counters).toBe(1);
  s.cool = 0;
  s.balls = [{ t: 0.9, duration: 1.1, toX: 3, toY: 0 }];
  roll(s);
  expect(s.cool).toBe(4);
  expect(s.counters).toBe(1);
});

test('a sweep can hit three different aircraft between frames, once', () => {
  const s = newDuel();
  hold(s);
  for (const f of s.foes) moveTo(s, f.x, f.y);
  s.balls.push({});
  expect(unleash(s)).toBe(3);
  expect(s.balls).toHaveLength(0);
  expect(s.kills).toBe(3);
  expect(s.phase).toBe('clear');
  expect(unleash(s)).toBe(0);
});
test('cancel discards marks and does not trigger a flash', () => {
  const s = newDuel();
  hold(s);
  moveTo(s, 0, 0);
  cancel(s);
  expect(unleash(s)).toBe(0);
  expect(s.score).toBe(0);
});
test.each(['gap', 'roll', 'miss'])('boss sweep resolves once with %s', (method) => {
  const s = newDuel();
  s.phase = 'upgrade';
  s.round = 1;
  upgrade(s, 1);
  s.foes[0].hp = 27;
  step(s, 0.01);
  expect(s.storm).not.toBeNull();
  moveTo(s, method === 'gap' ? s.storm.x : -s.storm.x, -2);
  advance(s, 82);
  if (method === 'roll') roll(s);
  advance(s, 34);
  expect(s.hp).toBe(method === 'miss' ? 4 : 5);
  expect(s.storm).toBeNull();
});
