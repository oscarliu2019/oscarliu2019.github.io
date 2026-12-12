export const routes = ['日落航线', '极光航线', '夜航挑战'];
export const lanes = [
  [0, -2, 1, 3, 0, -3, -1, 1],
  [1, -3, 2, -2, -3, 2, 3, -2],
  [-3, 3, -2, 2, -3, 2, -2, 3],
];
export const forks = [1, 4, 6];
export const gateZ = (i) => 240 - i * 28;
export const starLane = (r, i) => (forks.includes(i) ? (lanes[r][i] > 0 ? -3.15 : 3.15) : null);
export function newFlight() {
  return { passed: 0, hits: 0, stars: 0, combo: 0, points: 0, centers: 0 };
}
export function cross(score, route, x) {
  const mark = starLane(route, score.passed);
  const star = mark != null && Math.abs(x - mark) <= 0.79;
  const distance = Math.abs(x - (star ? mark : lanes[route][score.passed]));
  const good = star || distance <= 1.24;
  const center = distance <= 0.32;
  const combo = good ? score.combo + 1 : 0;
  const bonus = good ? (star ? 240 : 100) + (center ? 50 : 0) + 10 * (combo - 1) : 0;
  return {
    passed: score.passed + 1,
    hits: score.hits + Number(good),
    stars: score.stars + Number(star),
    points: score.points + bonus,
    combo,
    centers: score.centers + Number(center),
    bonus,
    star,
    center,
  };
}
export const earnsPaint = (s) => s.hits >= 5 && s.stars >= 2;
