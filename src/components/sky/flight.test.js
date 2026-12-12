import { lanes, cross, newFlight, earnsPaint, starLane } from './flight';

test.each([0, 1, 2])('a full route %i allows one choice per fork and a perfect score', (r) => {
  let gold = newFlight(),
    blue = newFlight();
  lanes[r].forEach((x, i) => {
    const mark = starLane(r, i);
    if (mark != null) {
      expect(Math.abs(mark - x)).toBeGreaterThan(3);
      expect(Math.abs(mark)).toBeLessThan(4);
    }
    gold = cross(gold, r, x);
    blue = cross(blue, r, mark ?? x);
  });
  expect(gold).toMatchObject({ hits: 8, stars: 0, combo: 8, points: 1480 });
  expect(blue).toMatchObject({ hits: 8, stars: 3, combo: 8, points: 1900 });
  expect(earnsPaint(gold)).toBe(false);
  expect(earnsPaint(blue)).toBe(true);
});
test('a miss resets the combo and precision is optional', () => {
  let s = cross(newFlight(), 0, 0.65);
  expect(s.bonus).toBe(100);
  s = cross(s, 0, 0);
  expect(s).toMatchObject({ hits: 1, combo: 0, points: 100 });
  expect(cross(s, 0, 1).bonus).toBe(150);
  expect(earnsPaint({ hits: 4, stars: 3 })).toBe(false);
  expect(earnsPaint({ hits: 5, stars: 2 })).toBe(true);
});
