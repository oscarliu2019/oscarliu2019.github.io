// Trace the ball centre, not a zero-width ray. The probe never enters the live
// world. Moving obstacles are sampled at their current positions on each frame.
import Matter from 'matter-js';

export function aimProbe() {
  const probe = Matter.Bodies.circle(0, 0, 22);
  return (runtime, count) => {
    const { launcher, aiming, width, height, bumpers, walls, drains, vortices } = runtime;
    const dx = aiming.x - launcher.x,
      dy = aiming.y - launcher.y;
    const len = Math.hypot(dx, dy);
    if (len < 25) return [];
    const points = [];
    const solids = [...bumpers, ...walls];
    const stops = [...drains, ...vortices].map((v) => v.body);
    let x = launcher.x,
      y = launcher.y,
      vx = dx / len,
      vy = dy / len;
    for (let i = 1; i <= count * 6; i++) {
      x += 3 * vx;
      y += 3 * vy;
      if (x < 22 || x > width - 22) {
        vx = -vx;
        x = Math.min(width - 22, Math.max(22, x));
      }
      if (y < 22 || y > height - 22) {
        vy = -vy;
        y = Math.min(height - 22, Math.max(22, y));
      }
      Matter.Body.setPosition(probe, { x, y });
      if (Matter.Query.collides(probe, stops).length) break;
      const collision = Matter.Query.collides(probe, solids)[0];
      if (collision) {
        const sign = collision.bodyA === probe ? 1 : -1;
        const nx = sign * collision.normal.x,
          ny = sign * collision.normal.y;
        const dot = nx * vx + ny * vy;
        x += nx * (collision.depth + 0.05);
        y += ny * (collision.depth + 0.05);
        if (dot < 0) {
          vx -= 2 * nx * dot;
          vy -= 2 * ny * dot;
        }
      }
      if (i % 6 === 0) points.push({ x, y, vx, vy });
    }
    return points;
  };
}
