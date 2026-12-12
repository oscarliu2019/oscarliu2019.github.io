import { ribbons } from './ribbons';
import { falcon } from './falcon';
import * as T from 'three';
import { nightCity } from './city';
import { clamp, closeBall, perfectWindow } from './duel';
import { randomStream } from './ship';

const tau = Math.PI * 2;
const lerp = T.MathUtils.lerp;
export function arena({ scene, camera, canvas, flare, pilot, trails, ship, escorts, sky, vapor }) {
  const group = new T.Group();
  scene.add(group);
  const flyCity = nightCity(group);
  const streaks = ribbons(group);
  const fill = new T.DirectionalLight(0x8dbaff, 1.54);
  fill.position.set(-2, 7, 6);
  group.add(fill);
  const drones = Array.from({ length: 5 }, (_, i) => falcon(i === 4, flare));
  drones.forEach((d) => group.add(d.root));
  const ball = new T.SphereGeometry(1, 12, 9);
  const plain = (color) => new T.MeshBasicMaterial({ color });
  const pools = [];
  function pool(n, make) {
    const list = Array.from({ length: n }, () => {
      const obj = make();
      obj.visible = false;
      group.add(obj);
      pools.push(obj);
      return obj;
    });
    return (i) => {
      const o = list[i % list.length];
      o.visible = true;
      return o;
    };
  }
  const hot = plain(0xfe1842),
    cold = plain(0x18eeff),
    ice = plain(0xffffdd);
  const ring = new T.TorusGeometry(1, 0.064, 5, 24);
  function orb(bad) {
    const o = new T.Group();
    const core = new T.Mesh(ball, bad ? hot : cold);
    o.add(core);
    const dot = new T.Mesh(ball, ice);
    dot.position.z = 0.696;
    dot.scale.setScalar(0.573);
    o.add(dot);
    if (bad) {
      const edge = new T.Mesh(ring, hot);
      edge.scale.setScalar(1.47);
      o.add(edge);
    } else core.scale.z = 2.75;
    flare(o, 0, 0, 1.27, bad ? 0xff2d46 : 0x22edff, 5.74);
    return o;
  }
  const red = pool(12, () => orb(true)),
    cyan = pool(6, () => orb(false));
  const rings = pool(
    8,
    () => new T.Mesh(ring, new T.MeshBasicMaterial({ transparent: true, depthWrite: false })),
  );
  const bits = pool(6, () => {
    const g = new T.BufferGeometry(),
      points = [];
    for (let i = 0; i < 47; i++) {
      const a = i * 2.399,
        r = 0.22 + (0.77 * (i % 13)) / 12;
      points.push(Math.sin(a) * r, Math.cos(a) * r, Math.sin(3 * a) * 0.63);
    }
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    return new T.Points(g, new T.PointsMaterial({ transparent: true, depthWrite: false }));
  });
  const rnd = randomStream(712),
    lines = [],
    lineGeo = new T.BufferGeometry();
  for (let i = 0; i < 205; i++) {
    const a = rnd() * tau,
      r = 5 + rnd() * 28;
    const x = Math.sin(a) * r,
      y = Math.cos(a) * r,
      z = -rnd() * 122;
    lines.push(x, y, z, x, y, z + 0.42 + rnd() * 0.79);
  }
  lineGeo.setAttribute('position', new T.Float32BufferAttribute(lines, 3));
  const dust = new T.LineSegments(
    lineGeo,
    new T.LineBasicMaterial({ color: 0xa2e4ff, transparent: true, opacity: 0.47 }),
  );
  dust.frustumCulled = false;
  group.add(dust);
  const origin = new T.Vector3();
  const escortPos = escorts.map((o) => o.visible);
  const dims = () => {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight);
    return {
      w,
      h,
      unit: Math.min(0.093 * w, 0.137 * h),
      vertical: Math.min(0.116 * w, 0.065 * h),
      cy: (h < 500 ? 0.433 : 0.45) * h,
    };
  };
  function layout() {
    const { w, h, unit, vertical, cy } = dims();
    const aim = (x, y) => [w / 2 + x * unit, cy - y * vertical];
    const jet = (x, y) => [w / 2 + x * unit * 0.765, h * 0.74 - y * vertical * 0.53];
    return { w, h, unit, vertical, aim, jet };
  }
  function render(s, dt, clock) {
    const { w, h, unit, aim, jet } = layout();
    const span = (2 * Math.tan((camera.fov * Math.PI) / 360)) / h;
    const depth = (d) =>
      d.boss ? 25 + 4 * Math.cos(s.time * 1.66) : 23 + Math.sin(s.time * 1.54 + d.id * 1.925) * 5.7;
    camera.position.set(s.x * 1.1 + Math.sin(clock * 0.6) * 1.5, 14 + s.y * 0.7, 90);
    camera.rotation.order = 'YXZ';
    camera.rotation.set(
      -0.121 + s.y * 0.043,
      -s.x * 0.043 + 0.037 * Math.sin(clock * 0.47),
      clamp((s.x - s.goX) * 0.038, -0.094, 0.094),
    );
    camera.updateMatrixWorld(true);
    const place = (obj, [x, y], distance, radius) => {
      origin.set((x - w / 2) * span * distance, (h / 2 - y) * span * distance, -distance);
      obj.position.copy(origin.applyQuaternion(camera.quaternion).add(camera.position));
      obj.scale.setScalar(span * distance * radius);
      obj.quaternion.copy(camera.quaternion);
    };
    flyCity(camera, dt, s);
    escorts.forEach((o) => (o.visible = false));
    pools.forEach((o) => (o.visible = false));
    drones.forEach((d) => (d.root.visible = false));
    for (const f of s.foes) {
      if (f.hp <= 0) continue;
      const d = drones[f.boss ? 4 : f.id];
      d.root.visible = true;
      const r = (f.boss ? 0.953 : 0.558) * unit;
      const z = depth(f);
      place(d.root, aim(f.x, f.y), z, r * (0.35 + (0.65 * 23) / z));
      d.animate(f, clock);
    }
    const player = jet(s.x, s.y),
      dist = 7.5;
    const size =
      Math.min(unit * 1.24, h * 0.116) * (s.surge ? 0.88 + 0.12 * Math.cos((0.48 - s.surge) * 13) : 1);
    place(pilot, player, dist, size);
    pilot.visible = s.hp > 0;
    const roll = s.roll > 0 ? tau * (1 - s.roll / 0.79) : 0;
    pilot.rotateZ(clamp((s.x - s.goX) * 0.32, -0.83, 0.83) + roll);
    pilot.rotateX(0.42 + (s.goY - s.y) * 0.032);
    pilot.rotateY(-s.x * 0.04 + clamp((s.x - s.goX) * 0.19, -0.38, 0.38));
    for (const t of trails) {
      t.visible = false;
      t.scale.y = (s.roll > 0 ? 2.65 : 1.17) + 0.11 * Math.sin(clock * 38);
      t.position.z = 1.16 + t.scale.y * 0.5;
    }
    streaks(s, camera, pilot, dt, aim, jet, span, unit, player);
    function stream(o, t, a, b, za, zb, r) {
      place(o, [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], lerp(za, zb, t), r);
    }
    s.balls.forEach((p, i) =>
      stream(red(i), p.t, aim(p.x, p.y), jet(p.toX, p.toY), 20, dist - 0.67, unit * (0.169 + 0.133 * p.t)),
    );
    s.shots.forEach((p, i) => {
      const foe = s.foes[p.who];
      const from = jet(p.x, p.y);
      from[0] += ((p.id % 2) * 2 - 1) * unit * 0.74;
      stream(cyan(i), p.t, from, aim(foe.x, foe.y), dist + 1, depth(foe), unit * 0.148);
    });
    s.effects.forEach((e, i) => {
      const burst = e.type === 'break' || e.type === 'link',
        blue = e.type === 'roll',
        p = burst ? aim(e.x, e.y) : jet(e.x, e.y);
      const r = unit * (0.42 + e.age * (blue ? 9 : 3.68)),
        alpha = Math.max(0, 1 - e.age / 0.76);
      const edge = rings(i),
        pieces = bits(i);
      place(edge, p, 6.31, r);
      place(pieces, p, 6.21, r * 1.64);
      const c = blue ? 0x69faff : e.type === 'link' ? 0xfff4cd : burst ? 0xffa643 : 0xff2047;
      for (const o of [pieces, edge]) {
        o.material.color.setHex(c);
        o.material.opacity = alpha;
      }
      pieces.material.size = span * 6.21 * unit * 0.161;
      pieces.rotateZ(e.age * 0.63);
    });
    const pos = lineGeo.attributes.position;
    for (let i = 0; i < pos.count; i += 2) {
      let z = pos.getZ(i) + dt * (s.roll || s.surge ? 72 : 29);
      if (z > 1) z -= 123;
      pos.setZ(i, z);
      pos.setZ(i + 1, z + (s.roll || s.surge ? 3.6 : 0.8));
    }
    pos.needsUpdate = true;
    dust.quaternion.copy(camera.quaternion);
    dust.position.copy(camera.position);
  }
  function hud(s) {
    const { aim, jet, unit, vertical } = layout();
    return {
      storm: s.storm
        ? {
            x: jet(s.storm.x, 0)[0],
            half: unit * 0.765 * s.storm.radius,
            left: s.storm.left,
            progress: 1 - s.storm.left / s.storm.duration,
            safe: Math.abs(s.x - s.storm.x) <= s.storm.radius,
          }
        : null,
      escaped: s.escaped,
      phase: s.phase,
      round: s.round,
      hp: s.hp,
      max: s.max,
      points: s.score,
      top: s.top,
      combo: s.chain,
      kills: s.kills,
      links: [...s.links],
      maxLinks: s.maxLinks,
      volley: s.volley.length,
      surge: s.surge,
      charged: s.burstDelay === 0,
      charging: s.holding,
      deflected: s.deflected,
      perfect: s.perfect,
      counters: s.counters,
      skills: [...s.skills],
      flash: s.flash,
      roll: s.roll,
      cool: s.cool,
      lock: s.lock,
      aim: aim(s.x, s.y),
      jet: jet(s.x, s.y),
      unit,
      vertical,
      range: s.range,
      threats: s.balls.map((p) => ({
        id: p.id,
        pos: jet(p.toX, p.toY),
        t: p.t,
        near: closeBall(s, p),
        perfect: perfectWindow(s, p),
      })),
      foes: s.foes
        .filter((f) => f.hp > 0)
        .map((f) => ({ id: f.id, pos: aim(f.x, f.y), hp: f.hp, max: f.max, boss: f.boss, wind: f.wind })),
    };
  }
  function visible(on) {
    group.visible = on;
    ship.visible = sky.visible = vapor.visible = !on;
    if (!on) {
      pilot.scale.setScalar(1);
      pilot.visible = true;
      pilot.rotation.set(0, 0, 0);
      camera.rotation.order = 'XYZ';

      escorts.forEach((o, i) => (o.visible = escortPos[i]));
    }
  }
  return { render, hud, dims, visible };
}
