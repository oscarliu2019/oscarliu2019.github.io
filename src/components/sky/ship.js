import * as T from 'three';

const shell = 0xdee4df,
  slate = 0x384656,
  navy = 0x162331,
  steel = 0x8797a3,
  sky = 0x78eeff,
  amber = 0xffaf40,
  orange = 0xfc521c,
  white = 0xfffcdb;
const tau = Math.PI * 2;
export function randomStream(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
// Bake the hull plating, vents, painted markings and cabin lights into two draws.
function builder() {
  const group = new T.Group(),
    arrays = [
      { p: [], c: [] },
      { p: [], c: [] },
    ];
  const unit = new T.BoxGeometry(),
    matrix = new T.Matrix4(),
    vec = new T.Vector3();
  function add(g, col, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, lit = false) {
    const a = arrays[+lit],
      color = new T.Color(col);
    matrix
      .makeRotationFromEuler(new T.Euler(rx, ry, rz))
      .scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z);
    const pos = g.attributes.position;
    for (let j = 0; j < (g.index?.count || pos.count); j++) {
      vec.fromBufferAttribute(pos, g.index ? g.index.getX(j) : j).applyMatrix4(matrix);
      a.p.push(vec.x, vec.y, vec.z);
      a.c.push(color.r, color.g, color.b);
    }
  }
  function box(c, ...v) {
    add(unit, c, ...v);
  }
  function light(c, x, y, z, w, h, d, ry = 0) {
    box(c, x, y, z, w, h, d, 0, ry, 0, true);
  }
  function disk(c, x, y, z, r, h, top = 1, rx = 0, lit = false) {
    add(new T.CylinderGeometry(r * top, r, h, 32), c, x, y, z, 1, 1, 1, rx, 0, 0, lit);
  }
  function ring(c, x, y, z, r, t, rx = 0, lit = false) {
    add(new T.TorusGeometry(r, t, 8, 48), c, x, y, z, 1, 1, 1, rx, 0, 0, lit);
  }
  function slab(c, x, y, z, w, h, d, k = 0.15) {
    const a = w / 2,
      b = d / 2,
      q = Math.min(k, a * 0.95, b * 0.95);
    const path = new T.Shape(
      [
        [-a + q, -b],
        [a - q, -b],
        [a, -b + q],
        [a, b - q],
        [a - q, b],
        [-a + q, b],
        [-a, b - q],
        [-a, -b + q],
      ].map(([i, j]) => new T.Vector2(i, j)),
    );
    const bevel = Math.min(0.075, h * 0.18, w * 0.09);
    const geo = new T.ExtrudeGeometry(path, {
      depth: h - 2 * bevel,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 1,
    });
    geo.center();
    add(geo, c, x, y, z, 1, 1, 1, -Math.PI / 2);
  }
  function finish() {
    arrays.forEach(({ p, c }, i) => {
      if (!p.length) return;
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
      g.computeVertexNormals();
      const m = new T.Mesh(
        g,
        i
          ? new T.MeshBasicMaterial({ vertexColors: true })
          : new T.MeshStandardMaterial({
              vertexColors: true,
              roughness: 0.58,
              metalness: 0.28,
              flatShading: true,
            }),
      );
      m.castShadow = !i;
      m.receiveShadow = !i;
      group.add(m);
    });
    return group;
  }
  return { group, box, disk, ring, light, slab, add, finish };
}

export function shuttle() {
  const { box, disk, slab, add, light, finish } = builder();
  slab(shell, 0, 0, 0, 0.53, 0.33, 1.92, 0.22);
  add(new T.SphereGeometry(1, 14, 9), 0x15364a, 0, 0.16, -0.24, 0.226, 0.176, 0.51);
  box(orange, 0, 0.173, 0.54, 0.31, 0.04, 0.54);
  for (const s of [-1, 1]) {
    box(shell, s * 0.61, -0.04, 0.195, 0.975, 0.086, 0.5, 0, -s * 0.42);
    box(orange, s * 1.03, 0.041, 0.371, 0.06, 0.23, 0.39, 0, -s * 0.26, s * 0.34);
    slab(slate, s * 0.32, 0.046, 0.49, 0.216, 0.246, 1.03);
    disk(navy, s * 0.32, 0.06, 1.02, 0.12, 0.16, 1, Math.PI / 2);
    disk(sky, s * 0.32, 0.06, 1.105, 0.085, 0.02, 1, Math.PI / 2, true);
    box(orange, s * 0.285, 0.254, 0.733, 0.065, 0.43, 0.305, -0.37, 0, -s * 0.32);
    light(s === 1 ? sky : 0xff6154, s * 1.03, 0.165, 0.362, 0.062, 0.028, 0.136);
  }
  return finish();
}

export function carrier() {
  const { group, box, disk, slab, ring, light, finish } = builder();
  const rng = randomStream(520);
  const rotors = [];
  // The aft edge of the landing strip is at z=16. Flight coordinates share this origin.
  slab(navy, 0, -1.62, -0.68, 7.85, 2.68, 31.9, 2.1);
  slab(slate, 0, -2.87, -0.46, 5.4, 1.11, 27.25, 1.99);
  slab(steel, 0, -3.35, -1.26, 2.98, 0.61, 23, 1.32);
  slab(shell, 0, -0.55, -0.55, 10.28, 1.02, 34.28, 1.6);
  slab(slate, 0, 0.013, -0.55, 5.14, 0.128, 33.57, 0.76);
  slab(0x202e3a, 0, 0.084, -0.55, 4.48, 0.046, 33.43, 0.64);
  for (let i = 0; i < 47; i++) {
    const z = i * 0.685 - 16.2;
    box(steel, 0, 0.109, z, 4.22, 0.006, 0.012);
    if (Math.abs(z - 6) > 2.25) box(white, 0, 0.118, z, 0.058, 0.014, 0.31);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 2; j++)
      box(j ? white : amber, s * (1.93 + j * 0.135), 0.121, -0.42, 0.056, 0.014, 31.53);
    box(orange, s * 2.67, 0.019, -0.54, 0.132, 0.08, 30.94);
    for (let i = 0; i < 30; i++) {
      light(i < 3 || i > 26 ? amber : sky, s * 2.34, 0.12, i * 1.069 - 15.85, 0.1, 0.052, 0.247);
      if (i % 2 === 0) box(0xffefd6, s * 0.92, 0.13, i * 1.04 - 14.62, 0.073, 0.021, 0.58, 0, s * 0.57);
    }
    for (let i = 0; i < 7; i++) {
      const z = -13.67 + 4.42 * i;
      slab(i === 4 ? steel : shell, s * 3.855, 0.045, z, 2.15, 0.145, 4.31, 0.19);
      box(slate, s * 4.81, 0.04, z, 0.055, 0.18, 4.295);
      for (let j = 0; j < 6; j++) box(slate, s * 4.236, 0.137, z + 0.097 * j + 1.1, 0.69, 0.024, 0.054);
      for (let j = 0; j < 3; j++)
        box(
          i % 3 === 0 ? orange : steel,
          s * 3.394,
          0.134,
          z + 0.157 * j - 1.54,
          0.766,
          0.022,
          0.079,
          0,
          0.35,
        );
      slab(slate, s * 4.58, -1.266, z, 1.37, 1.665, 4.19, 0.32);
      slab(i === 0 || i === 5 ? orange : shell, s * 5.19, -1.296, z, 0.26, 1.17, 3.86, 0.114);
      box(navy, s * 5.332, -1.213, z, 0.043, 0.37, 3.7);
      for (let j = 0; j < 12; j++)
        light(rng() < 0.45 ? white : sky, s * 5.364, -1.202, z + j * 0.288 - 1.63, 0.047, 0.138, 0.18);
      box(slate, s * 4.254, -2.278, z, 1.129, 0.416, 3.25, 0, 0, s * 0.65);
      for (let j = 0; j < 11; j++) {
        const a = (i * 11 + j) * 0.406 - 15.692;
        box(rng() < 0.27 ? steel : slate, s * 3.823, -2.189, a, 0.458, 0.39 + rng() * 0.65, 0.328);
        light(rng() < 0.6 ? sky : amber, s * 4.058, -2.214, a, 0.036, 0.07, 0.202);
      }
    }
    for (const z of [-9.28, 9.28]) {
      const x = s * 8.45;
      slab(navy, s * 6.069, -0.86, z, 4.572, 1.54, 5.27, 0.848);
      slab(steel, s * 6.034, -0.049, z, 4.404, 0.39, 4.771, 0.7);
      disk(navy, x, -1.168, z, 2.489, 2.431, 1.138);
      disk(steel, x, -1.95, z, 2.542, 0.388, 1.018);
      disk(navy, x, -0.085, z, 2.95, 0.37, 1.032);
      ring(shell, x, 0.296, z, 2.711, 0.355, Math.PI / 2);
      ring(sky, x, 0.224, z, 2.401, 0.066, Math.PI / 2, true);
      ring(sky, x, -2.28, z, 2.414, 0.109, Math.PI / 2, true);
      disk(slate, x, 0.35, z, 0.593, 0.45, 0.88);
      disk(orange, x, 0.627, z, 0.459, 0.118, 0.838);
      disk(white, x, 0.71, z, 0.165, 0.048);
      const blade = builder();
      for (let i = 0; i < 16; i++) {
        const a = (tau * i) / 16;
        blade.box(
          i % 2 ? steel : 0x68788a,
          Math.sin(a) * 1.412,
          0.303,
          Math.cos(a) * 1.412,
          0.394,
          0.069,
          1.855,
          0,
          a + 0.14,
          0.14,
        );
        blade.box(amber, Math.sin(a) * 2.19, 0.356, Math.cos(a) * 2.19, 0.264, 0.035, 0.19, 0, a);
        box(
          i % 4 === 0 ? orange : steel,
          x + Math.sin(a) * 2.93,
          0.236,
          z + Math.cos(a) * 2.93,
          0.445,
          0.61,
          0.292,
          0,
          a,
        );
      }
      const rotor = blade.finish();
      rotor.name = 'Lift rotor ' + (rotors.length + 1);
      rotor.position.set(x, 0, z);
      group.add(rotor);
      rotors.push(rotor);
      for (const sign of [-1, 1]) {
        box(steel, s * 5.936, -0.818, z + sign * 2.48, 0.632, 0.682, 4.142, 0, -s * sign * 0.6);
        light(amber, s * 5.945, -0.45, z + sign * 2.48, 0.053, 0.063, 3.94, -s * sign * 0.6);
      }
    }
    // Exhaust cones, staggered ribs, navigation beacons.
    for (const x of [1.205, 3.349]) {
      const z = x > 2 ? 15.77 : 16.356,
        y = -1.659;
      disk(navy, s * x, y, z, 1.116, 2.147, 0.936, Math.PI / 2);
      for (let k = 0; k < 5; k++)
        disk(k === 2 ? orange : steel, s * x, y, z + k * 0.149, 1.119 - k * 0.014, 0.082, 1, Math.PI / 2);
      ring(steel, s * x, y, z + 1.062, 0.977, 0.09);
      ring(sky, s * x, y, z + 1.107, 0.794, 0.065, 0, true);
      disk(0x198ec9, s * x, y, z + 1.108, 0.679, 0.016, 1, Math.PI / 2, true);
      disk(0xadfcff, s * x, y, z + 1.124, 0.515, 0.027, 1, Math.PI / 2, true);
      for (let i = 0; i < 12; i++)
        box(
          white,
          s * x + Math.sin((i * tau) / 12) * 0.754,
          y + Math.cos((i * tau) / 12) * 0.754,
          z + 1.162,
          0.078,
          0.088,
          0.08,
        );
    }
    slab(shell, s * 3.931, -0.92, -16.11, 1.893, 1.663, 4.795, 0.87);
    slab(orange, s * 3.922, -0.961, -18.2, 1.676, 1.293, 1.221, 0.528);
    light(sky, s * 3.95, -0.766, -18.833, 0.674, 0.194, 0.085);
    for (let i = 0; i < 6; i++) box(white, s * (0.168 + i * 0.281), 0.137, 14.784, 0.158, 0.014, 1.104);
    // Swept vertical stabilisers on each aft corner.
    box(shell, s * 4.452, 1.171, 13.937, 0.354, 2.721, 1.92, 0.514, 0, -s * 0.193);
    box(orange, s * 4.731, 2.38, 14.681, 0.404, 0.537, 1.944, 0.514, 0, -s * 0.193);
    light(sky, s * 4.78, 2.737, 14.21, 0.28, 0.157, 0.164);
  }

  ring(white, 0, 0.13, 6, 1.63, 0.055, Math.PI / 2);
  ring(amber, 0, 0.13, 6, 1.468, 0.028, Math.PI / 2);
  for (const s of [-1, 1]) box(white, s * 0.492, 0.13, 6, 0.211, 0.027, 1.78);
  box(white, 0, 0.131, 6, 1, 0.024, 0.208);
  // Asymmetric observatory, stepped panoramic windows and aerials.
  const x = 4.17;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const z = i * 2.1 - 13.69;
      box(navy, s * 2.946, 0.123, z, 0.089, 0.061, 1.98);
      light(i % 3 ? sky : amber, s * 2.946, 0.16, z, 0.051, 0.036, 1.327);
    }
    for (let j = 0; j < 6; j++) {
      box(
        slate,
        s * (4.45 + j * 0.047),
        0.79 + j * 0.226,
        13.8 + j * 0.114,
        0.444,
        0.057,
        1.44,
        0.514,
        0,
        -s * 0.193,
      );
    }
  }

  slab(navy, x, 0.405, 0.16, 3.17, 0.695, 6.254, 0.721);
  for (let i = 0; i < 3; i++) {
    const w = 2.815 - i * 0.385,
      d = 5.05 - i * 0.936,
      z = 0.183 + i * 0.433,
      y = 0.925 + i * 0.915;
    slab(shell, x, y, z, w, 0.556, d, 0.42);
    slab(0x07304a, x, y + 0.416, z, w + 0.147, 0.326, d + 0.14, 0.472);
    slab(steel, x, y + 0.643, z, w + 0.37, 0.126, d + 0.326, 0.44);
    for (let j = 0; j < 10; j++)
      for (const s of [-1, 1])
        light(
          j % 5 === 1 ? white : sky,
          x + s * (w * 0.5 + 0.151),
          y + 0.425,
          z + ((j - 4.5) * (d - 0.86)) / 10,
          0.042,
          0.118,
          0.159,
        );
    for (const s of [-1, 1])
      for (let j = -2; j <= 2; j++)
        light(sky, x + j * 0.212, y + 0.438, z + s * (d / 2 + 0.151), 0.143, 0.122, 0.05);
  }
  for (let i = 0; i < 4; i++) {
    const h = [2.498, 1.132, 0.882, 1.657][i],
      z = 0.08 + i * 0.605;
    disk(slate, x, 3.504 + h / 2, z, 0.088, h, 0.56);
    disk(orange, x, 3.57 + h, z, 0.072, 0.253);
    light(0xff3040, x, 3.721 + h, z, 0.122, 0.146, 0.122);
  }
  box(steel, x, 4.357, 0.08, 1.619, 0.124, 0.168);
  slab(orange, x, 3.491, 0.911, 1.143, 0.291, 1.962, 0.242);
  for (let i = 0; i < 5; i++) {
    const f = shuttle();
    f.name = 'Shuttle ' + (i + 1);
    const s = i < 3 ? -1 : 1;
    f.scale.setScalar(0.833);
    f.position.set(s * 3.776, 0.31, [-11, -5, 1, -9, 8][i]);
    f.rotation.y = 0.15 * s;
    group.add(f);
  }
  for (let i = 0; i < 9; i++) {
    const x = -4.52 + (i % 3) * 0.797,
      z = 4.18 + Math.floor(i / 3) * 1.56;
    slab(i % 4 === 0 ? orange : steel, x, 0.446, z, 0.712, 0.65, 1.43, 0.057);
    for (let j = -1; j <= 1; j++) box(slate, x, 0.778, z + 0.42 * j, 0.714, 0.032, 0.073);
  }
  const ship = finish();
  ship.name = 'YUAN 07 · Cloud Ark';
  return { ship, rotors };
}
