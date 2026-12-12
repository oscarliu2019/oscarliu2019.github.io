import * as T from 'three';
import { clamp, closeBall, perfectWindow } from './duel';
import { randomStream } from './ship';

const tau = Math.PI * 2;
const lerp = T.MathUtils.lerp;
function sentinel(leader, flare) {
  const root = new T.Group(),
    body = new T.Group();
  root.add(body);
  const metal = (c) =>
    new T.MeshStandardMaterial({ color: c, roughness: 0.32, metalness: 0.39, flatShading: true });
  const light = (c) => new T.MeshBasicMaterial({ color: c });
  const pearl = metal(0x514269),
    rim = metal(leader ? 0xffb546 : 0xfb3254),
    black = metal(0x171632),
    neon = light(0xff285d),
    gold = light(0xffda70);
  function piece(parent, g, mat, x = 0, y = 0, z = 0) {
    const o = new T.Mesh(g, mat);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }
  const torus = (r, t) => new T.TorusGeometry(r, t, 6, 32);
  piece(body, new T.IcosahedronGeometry(0.89, 1), black).scale.set(1, 0.83, 1.16);
  const mask = piece(body, new T.DodecahedronGeometry(0.773, 0), pearl, 0, 0.008, 0.343);
  mask.scale.set(1.18, 0.92, 0.84);
  piece(body, torus(0.542, 0.106), rim, 0, 0, 0.805);
  piece(body, new T.SphereGeometry(0.513, 18, 12), black, 0, 0, 0.86).scale.z = 0.44;
  piece(body, torus(0.402, 0.04), neon, 0, 0, 1.019);
  const eye = piece(body, new T.OctahedronGeometry(0.298), gold, 0, 0, 1.08);
  const glint = flare(body, 0, 0, 1.215, 0xff1d53, 1.12);
  const halo = new T.Group();
  body.add(halo);
  const wings = [];
  for (const sign of [-1, 1]) {
    const w = new T.Group();
    body.add(w);
    w.position.x = 0.55 * sign;
    const fin = (path, mat, z, depth) => {
      const poly = new T.Shape(path.map(([x, y]) => new T.Vector2(sign * x, y)));
      return piece(
        w,
        new T.ExtrudeGeometry(poly, {
          depth,
          bevelEnabled: true,
          bevelSegments: 1,
          bevelSize: 0.035,
          bevelThickness: 0.041,
        }),
        mat,
        0,
        0,
        z,
      );
    };
    fin(
      [
        [0, 0.34],
        [0.56, 0.64],
        [1.68, 0.79],
        [1.01, 0.09],
        [0.55, -0.51],
        [0, -0.38],
      ],
      black,
      -0.24,
      0.47,
    );
    fin(
      [
        [0.18, 0.39],
        [0.57, 0.66],
        [1.72, 0.84],
        [0.94, 0.29],
        [0.46, 0.03],
      ],
      rim,
      0.25,
      0.116,
    );
    fin(
      [
        [0.39, -0.014],
        [1.225, 0.362],
        [0.77, -0.095],
        [0.43, -0.465],
      ],
      pearl,
      0.265,
      0.09,
    );
    fin(
      [
        [0.561, 0.473],
        [1.464, 0.742],
        [0.79, 0.437],
      ],
      gold,
      0.378,
      0.026,
    );
    for (let j = 0; j < 3; j++) {
      const l = piece(
        w,
        new T.BoxGeometry(0.075, 0.212, 0.049),
        neon,
        0.43 + j * 0.183,
        -0.18 + j * 0.097,
        0.388,
      );
      l.rotation.z = -sign * 0.44;
    }
    if (leader) {
      fin(
        [
          [0.31, -0.37],
          [1.35, 0.11],
          [1.13, -0.56],
          [1.55, -1.26],
          [0.49, -0.754],
        ],
        rim,
        -0.22,
        0.3,
      );
      fin(
        [
          [0.31, -0.37],
          [1.18, -0.06],
          [1.02, -0.56],
          [1.35, -1.053],
          [0.51, -0.642],
        ],
        black,
        0.155,
        0.12,
      );
      piece(body, new T.ConeGeometry(0.194, 0.966, 6), rim, sign * 0.511, 0.811, 0.27).rotation.z =
        -sign * 0.357;
    }
    wings.push(w);
  }
  if (leader) {
    piece(halo, torus(1.35, 0.075), black, 0, 0, -0.49);
    piece(halo, torus(1.31, 0.034), neon, 0, 0, -0.398);
    for (let j = 0; j < 12; j++) {
      const a = (j * tau) / 12;
      const gem = piece(
        halo,
        new T.OctahedronGeometry(0.18),
        j % 3 ? rim : gold,
        Math.sin(a) * 1.357,
        Math.cos(a) * 1.357,
        -0.432,
      );
      gem.rotation.z = -a;
      gem.scale.y = 1.91;
    }
  }
  return {
    root,
    animate(f, t) {
      const angry = leader && f.hp <= f.max * 0.5;
      body.rotation.set(0.1 * Math.sin(t * 3), f.bank * 0.82, f.bank * 0.68);
      wings.forEach(
        (w, i) =>
          (w.rotation.z =
            (i ? 1 : -1) * (0.17 * Math.sin(t * 4 + f.id) + f.wind * 0.38 + (angry ? 0.4 : 0))),
      );
      halo.rotation.z = t * (angry ? 2.76 : 0.89);
      eye.rotation.z = t * 2;
      eye.scale.setScalar(1 + f.wind * 0.71);
      glint.scale.setScalar(0.92 + f.wind * 3.3);
      rim.emissive.setHex(f.lit > 0 ? 0xffb658 : angry ? 0xb5112c : 0x320412);
      pearl.emissive.setHex(f.lit > 0 ? 0xff7244 : 0x000000);
    },
  };
}
export function arena({ scene, camera, canvas, flare, pilot, trails, ship, escorts }) {
  const group = new T.Group();
  scene.add(group);
  const drones = Array.from({ length: 5 }, (_, i) => sentinel(i === 4, flare));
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
  const origin = new T.Vector3(),
    startPos = ship.position.clone();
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
      d.boss ? 25 + 4 * Math.cos(s.time * 1.66) : 22 + Math.sin(s.time * 1.54 + d.id * 1.925) * 4;
    camera.position.set(s.x * 1.1 + Math.sin(clock * 0.6) * 1.5, 14 + s.y * 0.7, 90);
    camera.rotation.order = 'YXZ';
    camera.rotation.set(
      -0.121 + s.y * 0.043,
      -s.x * 0.072 + 0.061 * Math.sin(clock * 0.47),
      clamp((s.x - s.goX) * 0.038, -0.094, 0.094),
    );
    camera.updateMatrixWorld(true);
    const place = (obj, [x, y], distance, radius) => {
      origin.set((x - w / 2) * span * distance, (h / 2 - y) * span * distance, -distance);
      obj.position.copy(origin.applyQuaternion(camera.quaternion).add(camera.position));
      obj.scale.setScalar(span * distance * radius);
      obj.quaternion.copy(camera.quaternion);
    };
    ship.position.set(-15 * Math.cos(clock * 0.145), -4, 11 * Math.cos(clock * 0.18));
    escorts.forEach((o) => (o.visible = false));
    pools.forEach((o) => (o.visible = false));
    drones.forEach((d) => (d.root.visible = false));
    for (const f of s.foes) {
      if (f.hp <= 0) continue;
      const d = drones[f.boss ? 4 : f.id];
      d.root.visible = true;
      const r = (f.boss ? 1.175 : 0.504) * unit;
      const z = depth(f);
      place(d.root, aim(f.x, f.y), z, r * (0.52 + (0.48 * 23) / z));
      d.animate(f, clock);
    }
    const player = jet(s.x, s.y),
      dist = 7.5;
    const size = Math.min(unit * 1.19, h * 0.121);
    place(pilot, player, dist, size);
    pilot.visible = s.hp > 0;
    const roll = s.roll > 0 ? tau * (1 - s.roll / 0.79) : 0;
    pilot.rotateZ(clamp((s.x - s.goX) * 0.32, -0.83, 0.83) + roll);
    pilot.rotateX(0.36 + (s.goY - s.y) * 0.032);
    pilot.rotateY(-s.x * 0.04 + clamp((s.x - s.goX) * 0.19, -0.38, 0.38));
    for (const t of trails) {
      t.visible = true;
      t.scale.y = (s.roll > 0 ? 2.65 : 1.17) + 0.11 * Math.sin(clock * 38);
      t.position.z = 1.16 + t.scale.y * 0.5;
    }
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
      const burst = e.type === 'break',
        blue = e.type === 'roll',
        p = burst ? aim(e.x, e.y) : jet(e.x, e.y);
      const r = unit * (0.42 + e.age * (blue ? 9 : 3.68)),
        alpha = Math.max(0, 1 - e.age / 0.76);
      const edge = rings(i),
        pieces = bits(i);
      place(edge, p, 6.31, r);
      place(pieces, p, 6.21, r * 1.64);
      const c = blue ? 0x69faff : burst ? 0xffd85c : 0xff2047;
      for (const o of [pieces, edge]) {
        o.material.color.setHex(c);
        o.material.opacity = alpha;
      }
      pieces.material.size = span * 6.21 * unit * 0.161;
      pieces.rotateZ(e.age * 0.63);
    });
    const pos = lineGeo.attributes.position;
    for (let i = 0; i < pos.count; i += 2) {
      let z = pos.getZ(i) + dt * (s.roll ? 61 : 27);
      if (z > 1) z -= 123;
      pos.setZ(i, z);
      pos.setZ(i + 1, z + (s.roll ? 2.8 : 0.66));
    }
    pos.needsUpdate = true;
    dust.quaternion.copy(camera.quaternion);
    dust.position.copy(camera.position);
  }
  function hud(s) {
    const { aim, jet, unit, vertical } = layout();
    return {
      phase: s.phase,
      round: s.round,
      hp: s.hp,
      max: s.max,
      points: s.score,
      top: s.top,
      combo: s.chain,
      kills: s.kills,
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
    if (!on) {
      pilot.scale.setScalar(1);
      pilot.visible = true;
      pilot.rotation.set(0, 0, 0);
      camera.rotation.order = 'XYZ';
      ship.position.copy(startPos);
      escorts.forEach((o, i) => (o.visible = escortPos[i]));
    }
  }
  return { render, hud, dims, visible };
}
