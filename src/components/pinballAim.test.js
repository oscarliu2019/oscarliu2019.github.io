import Matter from 'matter-js';
import { aimProbe } from './pinballAim';
const setup = () => ({
  width: 390,
  height: 650,
  launcher: { x: 195, y: 578 },
  aiming: { x: 195, y: 100 },
  bumpers: [],
  walls: [],
  drains: [],
  vortices: [],
});
test('aim line rebounds at the central flower without moving it', () => {
  const g = setup(),
    flower = Matter.Bodies.circle(195, 397, 31, { isStatic: true });
  g.bumpers.push(flower);
  const pts = aimProbe()(g, 18);
  expect(pts.every((p) => p.y > 445)).toBe(true);
  expect(pts[9].vy).toBeGreaterThan(0);
  expect(flower.position).toEqual({ x: 195, y: 397 });
});
test('bridge reflects and a drain ends the guide', () => {
  const g = setup();
  g.walls.push(Matter.Bodies.rectangle(195, 350, 150, 20, { isStatic: true, angle: 0.29 }));
  const trace = aimProbe();
  expect(trace(g, 18).some((p) => Math.abs(p.vx) > 0.25)).toBe(true);
  g.drains.push({ body: Matter.Bodies.circle(195, 430, 20, { isSensor: true }) });
  expect(trace(g, 18).length).toBeLessThan(7);
});
