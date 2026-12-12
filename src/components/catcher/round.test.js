import { press, tick, newRound, seats } from './round';

function until(g, target) {
  for (let i = 0; i < 250 && g.phase !== target; i++) tick(g, 1 / 60);
  expect(g.phase).toBe(target);
}
function grab(g, index, center = true) {
  g.x = seats[index];
  press(g);
  until(g, 'grip');
  if (center) while (g.pressure < 0.48) tick(g, 1 / 60);
  press(g);
  until(g, 'open');
}
test('one token per attempt, including repeated taps and misses', () => {
  const g = newRound();
  for (let left = 4; left >= 0; left--) {
    g.x = 0;
    press(g);
    press(g);
    expect(g.left).toBe(left);
    until(g, left ? 'aim' : 'lost');
  }
  press(g);
  expect(g.left).toBe(0);
  expect(g.caught).toEqual([false, false]);
});
test('weak grip and duplicate do not count, last coin can win', () => {
  const g = newRound();
  grab(g, 0, false);
  until(g, 'aim');
  expect(g.caught).toEqual([false, false]);
  grab(g, 1);
  until(g, 'aim');
  expect(g.caught).toEqual([false, true]);
  g.x = seats[1];
  press(g);
  until(g, 'aim');
  expect(g.caught).toEqual([false, true]);
  g.x = 0;
  press(g);
  until(g, 'aim');
  grab(g, 0);
  until(g, 'win');
  expect(g.left).toBe(0);
  expect(g.caught).toEqual([true, true]);
  expect(newRound().caught).toEqual([false, false]);
});

test('only a centered grip gets a crown, starting over clears both', () => {
  const g = newRound();
  grab(g, 0);
  until(g, 'aim');
  g.x = seats[1];
  press(g);
  until(g, 'grip');
  g.pressure = 0.64;
  press(g);
  until(g, 'win');
  expect(g.crowns).toEqual([true, false]);
  expect(newRound().crowns).toEqual([false, false]);
});
