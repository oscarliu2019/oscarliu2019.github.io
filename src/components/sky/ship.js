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

export const paints = [
  ['橘子汽水', orange, shell, sky],
  ['落日蜜桃', 0xff3163, 0xffe4cb, 0xffcc53],
  ['极地薄荷', 0x00e9c8, 0x18345c, 0x76ffca],
  ['星夜紫罗兰', 0xba76ff, 0x35234c, 0xff95fc],
];
export function shuttle(paint = 0) {
  const [, accent, body, jet] = paints[paint];
  const { box, slab, add, light, finish } = builder();
  // Tapered cross-sections form a continuous nose, canopy and swept wings.
  function loft(c, sections) {
    const pts = [];
    const point = ([z, x, y, w, h], i) => [
      x + w * Math.cos((i * tau) / 12),
      y + h * Math.sin((i * tau) / 12),
      z,
    ];
    for (let j = 1; j < sections.length; j++)
      for (let i = 0; i < 12; i++) {
        const a = sections[j - 1],
          b = sections[j];
        pts.push(
          ...point(a, i),
          ...point(a, i + 1),
          ...point(b, i + 1),
          ...point(a, i),
          ...point(b, i + 1),
          ...point(b, i),
        );
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    add(g, c, 0, 0, 0, 1, 1, 1);
  }
  loft(body, [
    [-1.52, 0, -0.035, 0.002, 0.002],
    [-1.06, 0, -0.01, 0.166, 0.117],
    [-0.32, 0, 0, 0.31, 0.202],
    [0.38, 0, 0.02, 0.34, 0.201],
    [0.99, 0, 0.02, 0.16, 0.104],
    [1.04, 0, 0.02, 0.001, 0.001],
  ]);
  loft(navy, [
    [-1.536, 0, -0.036, 0.001, 0.001],
    [-1.24, 0, -0.019, 0.124, 0.081],
  ]);
  loft(0x10466a, [
    [-1.02, 0, 0.058, 0.004, 0.006],
    [-0.58, 0, 0.134, 0.196, 0.172],
    [-0.19, 0, 0.17, 0.232, 0.201],
    [0.18, 0, 0.154, 0.188, 0.154],
    [0.46, 0, 0.165, 0.07, 0.016],
  ]);
  for (const [z, y, w, h] of [
    [-0.48, 0.151, 0.215, 0.184],
    [0.115, 0.16, 0.206, 0.173],
  ]) {
    add(new T.TorusGeometry(1, 0.041, 5, 20, Math.PI), steel, 0, y, z, w, h, 0.24);
  }
  slab(accent, 0, 0.209, 0.47, 0.18, 0.11, 0.59, 0.08);
  for (let i = 0; i < 5; i++) box(navy, 0, 0.27, 0.366 + i * 0.071, 0.123, 0.018, 0.036);
  for (const s of [-1, 1]) {
    // Wing panels, illuminated tips, stabilizers and turbine petals.
    const panel = (color, points, height, base) => {
      const shape = new T.Shape(points.map(([x, z]) => new T.Vector2(s * x, -z)));
      add(
        new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false }),
        color,
        0,
        base,
        0,
        1,
        1,
        1,
        -Math.PI / 2,
      );
    };
    panel(
      body,
      [
        [0.19, -0.83],
        [0.56, -0.22],
        [1.4, 0.54],
        [1.36, 0.89],
        [0.36, 0.63],
      ],
      0.09,
      -0.063,
    );
    panel(
      accent,
      [
        [0.48, -0.21],
        [1.37, 0.56],
        [1.39, 0.704],
        [0.47, 0.02],
      ],
      0.012,
      0.029,
    );
    panel(
      slate,
      [
        [0.56, 0.53],
        [1.36, 0.75],
        [1.36, 0.883],
        [0.56, 0.68],
      ],
      0.02,
      0.029,
    );
    for (let i = 0; i < 3; i++)
      box(steel, s * (0.73 + i * 0.142), 0.055, 0.649 + i * 0.043, 0.016, 0.014, 0.133);
    box(accent, s * 1.392, 0.086, 0.702, 0.06, 0.245, 0.376, -0.4, 0, -s * 0.42);
    light(s > 0 ? 0x73ffcc : 0xff404e, s * 1.44, 0.207, 0.744, 0.065, 0.026, 0.216);
    slab(slate, s * 0.367, 0.039, 0.391, 0.315, 0.309, 1.327, 0.146);
    box(accent, s * 0.37, 0.335, 0.685, 0.069, 0.508, 0.392, -0.48, 0, -s * 0.42);
    box(body, s * 0.45, 0.515, 0.777, 0.077, 0.08, 0.391, -0.48, 0, -s * 0.42);
    box(steel, s * 0.363, 0.209, 0.207, 0.194, 0.082, 0.541);
    for (let i = 0; i < 6; i++) box(navy, s * 0.363, 0.257, 0.06 + i * 0.058, 0.147, 0.027, 0.034, -0.44);
    for (const [z, r, c] of [
      [-0.312, 0.139, steel],
      [-0.339, 0.111, navy],
      [0.95, 0.199, navy],
      [1, 0.191, steel],
      [1.07, 0.187, navy],
      [1.12, 0.145, jet],
      [1.123, 0.1, white],
    ]) {
      add(
        new T.CylinderGeometry(r, r * 0.93, 0.051, 16),
        c,
        s * 0.37,
        0.057,
        z,
        1,
        1,
        1,
        Math.PI / 2,
        0,
        0,
        c === jet || c === white,
      );
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      box(
        i % 3 ? steel : accent,
        s * 0.37 + 0.178 * Math.sin(a),
        0.057 + 0.178 * Math.cos(a),
        1.065,
        0.065,
        0.036,
        0.133,
        0,
        0,
        -a,
      );
    }
    light(jet, s * 0.096, 0.022, 1.012, 0.05, 0.044, 0.07);
    box(slate, s * 0.242, -0.17, 0.415, 0.105, 0.116, 0.47);
    box(steel, s * 0.242, -0.235, 0.415, 0.112, 0.034, 0.56);
    box(slate, s * 0.073, -0.158, -0.718, 0.054, 0.167, 0.175);
  }
  const ship = finish();
  ship.name = 'Kite · ' + paints[paint][0];
  return ship;
}
export function carrier() {
  const { group, box, disk, slab, ring, light, add, finish } = builder();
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
  const parked = shuttle();
  for (let i = 0; i < 5; i++) {
    const f = parked.clone();
    f.name = 'Shuttle ' + (i + 1);
    const s = i < 3 ? -1 : 1;
    f.scale.setScalar(0.71);
    f.position.set(s * 3.776, 0.352, [-11, -5, 1, -9, 8][i]);
    f.rotation.y = 0.15 * s;
    group.add(f);
  }
  for (let i = 0; i < 9; i++) {
    const x = -4.52 + (i % 3) * 0.797,
      z = 4.18 + Math.floor(i / 3) * 1.56;
    slab(i % 4 === 0 ? orange : steel, x, 0.446, z, 0.712, 0.65, 1.43, 0.057);
    for (let j = -1; j <= 1; j++) box(slate, x, 0.778, z + 0.42 * j, 0.714, 0.032, 0.073);
  }
  // Promenade garden, skylight, platform railings and a little cargo tram.
  const orb = new T.SphereGeometry(1, 10, 7);
  const bulb = (c, x, y, z, w, h = w, d = w, lit = false) => add(orb, c, x, y, z, w, h, d, 0, 0, 0, lit);
  const rail = (x, y, z, len) => {
    const n = Math.ceil(len / 0.52);
    for (let i = 0; i <= n; i++) box(slate, x, y + 0.21, z - len / 2 + (i * len) / n, 0.044, 0.428, 0.044);
    for (const q of [0.208, 0.423]) box(q > 0.4 ? amber : steel, x, y + q, z, 0.053, 0.038, len + 0.036);
  };
  for (const s of [-1, 1]) {
    for (const z of [-12.8, -4.5, 4.9, 11.7]) rail(s * 4.953, 0.157, z, 4.15);
    for (const z of [-9.28, 9.28]) {
      const cx = s * 8.45;
      for (let j = 0; j < 32; j++) {
        const a = (tau * j) / 32,
          sn = Math.sin(a),
          cs = Math.cos(a);
        box(
          j % 4 === 0 ? orange : slate,
          cx + sn * 2.805,
          -0.927,
          z + cs * 2.805,
          0.277,
          1.274,
          0.092,
          0,
          a,
        );
        light(j % 4 === 0 ? amber : sky, cx + sn * 2.853, -0.75, z + cs * 2.853, 0.12, 0.184, 0.035, a);
        box(j % 8 === 0 ? orange : navy, cx + sn * 2.732, 0.654, z + cs * 2.732, 0.164, 0.025, 0.141, 0, a);
      }
      disk(0x19548e, cx, -2.41, z, 2.295, 0.072, 1, 0, true);
      disk(sky, cx, -2.46, z, 1.745, 0.05, 1, 0, true);
      disk(navy, cx, -2.49, z, 1.374, 0.06, 0.86);
      for (let j = 0; j < 8; j++) {
        const a = (tau * j) / 8;
        box(steel, cx + Math.sin(a) * 1.22, -2.536, z + Math.cos(a) * 1.22, 0.23, 0.1, 2.28, 0, a);
      }
    }
    for (let i = 0; i < 13; i++) {
      const z = -12 + i * 2;
      box(steel, s * 2.61, -3.221, z, 0.25, 0.28, 1.7, 0, 0, s * 0.72);
      light(i % 3 ? sky : amber, s * 2.67, -3.294, z, 0.08, 0.116, 0.97);
      for (let j = 0; j < 3; j++) box(steel, s * 1.564, -3.49, z + j * 0.162, 0.138, 0.243, 0.071);
    }
    for (const x of [1.205, 3.349]) {
      const z = x > 2 ? 16.893 : 17.479;
      for (let i = 0; i < 24; i++) {
        const a = (tau * i) / 24;
        box(
          i % 6 ? slate : orange,
          s * x + Math.sin(a) * 0.947,
          -1.659 + Math.cos(a) * 0.947,
          z,
          0.176,
          0.114,
          0.28,
          0,
          0,
          -a,
        );
      }
    }
  }
  // Observatory under a lattice of bronze arches.
  const gx = 3.84,
    gz = -5.226;
  slab(slate, gx, 0.349, gz, 2.18, 0.372, 4.27, 0.43);
  slab(0x197869, gx, 0.57, gz, 2.03, 0.18, 4.02, 0.39);
  for (let i = 0; i < 13; i++) {
    const x = gx + Math.sin(i * 2.72) * 0.542,
      z = gz - 1.62 + i * 0.265,
      h = 0.383 + rng() * 0.42;
    bulb([0x1e876f, 0x54b987, 0xbad660, 0xff8f58][i % 4], x, 0.651 + h * 0.41, z, 0.34, h * 0.68, 0.356);
    light(white, gx - 0.975, 0.66, z, 0.056, 0.084, 0.116);
  }
  for (let i = 0; i < 7; i++) {
    const z = gz - 1.98 + i * 0.66;
    add(new T.TorusGeometry(1.04, 0.037, 6, 20, Math.PI), i % 3 ? white : amber, gx, 0.668, z, 1, 1.24, 1);
  }
  for (let j = 0; j <= 8; j++) {
    const a = (Math.PI * j) / 8;
    box(j % 2 ? steel : amber, gx + Math.cos(a) * 1.04, 0.668 + Math.sin(a) * 1.29, gz, 0.038, 0.038, 4);
  }
  const glass = new T.Mesh(
    new T.CylinderGeometry(1, 1, 3.95, 24, 1, false, Math.PI / 2, Math.PI),
    new T.MeshStandardMaterial({
      color: 0x47e8f8,
      metalness: 0.26,
      roughness: 0.2,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  glass.name = 'Observation garden';
  glass.rotation.x = Math.PI / 2;
  glass.scale.set(1, 1, 1.24);
  glass.position.set(gx, 0.668, gz);
  group.add(glass);
  for (const s of [-1, 1]) {
    rail(4.17 + s * 1.495, 1.645, 0.18, 4.31);
    for (let j = 0; j < 3; j++) {
      const w = 2.815 - j * 0.385,
        d = 5.05 - j * 0.936,
        z = 0.183 + j * 0.433,
        y = 0.925 + j * 0.915;
      for (let i = -3; i <= 3; i++) {
        box(slate, 4.17 + s * (w * 0.5 + 0.146), y + 0.41, z + (i * (d - 0.97)) / 6, 0.06, 0.357, 0.053);
        box(steel, 4.17 + (i * (w - 0.95)) / 6, y + 0.4, z + s * (d * 0.5 + 0.139), 0.038, 0.327, 0.071);
      }
    }
    for (let i = 0; i < 7; i++) box(slate, 4.17 + s * 0.987, 3.56, 0.38 + i * 0.194, 0.256, 0.067, 0.089);
    bulb(white, 4.17 + s * 0.726, 3.813, 1.73, 0.262, 0.319, 0.262);
  }
  for (let i = 0; i < 5; i++) box(orange, 4.17, 4.24 + i * 0.28, 0.084, 0.442 - i * 0.053, 0.055, 0.113);
  for (let i = 0; i < 9; i++) {
    const x = -4.52 + (i % 3) * 0.797,
      z = 4.18 + Math.floor(i / 3) * 1.56;
    for (let j = -3; j <= 3; j++) box(slate, x + j * 0.088, 0.456, z + 0.724, 0.038, 0.458, 0.035);
    for (const s of [-1, 1]) box(white, x + s * 0.287, 0.787, z, 0.032, 0.044, 1.438);
  }
  // Small scale cues at the landing pad.
  for (const [x, z] of [
    [3.61, 4.11],
    [-3.77, -7.74],
  ]) {
    slab(amber, x, 0.377, z, 0.812, 0.286, 1.49, 0.109);
    slab(navy, x, 0.613, z + 0.283, 0.691, 0.34, 0.69, 0.076);
    slab(white, x, 0.826, z + 0.283, 0.75, 0.091, 0.772, 0.065);
    light(amber, x, 0.925, z + 0.264, 0.125, 0.113, 0.13);
    for (const s of [-1, 1])
      for (const d of [-1, 1]) {
        add(
          new T.CylinderGeometry(0.161, 0.161, 0.129, 12),
          navy,
          x + s * 0.391,
          0.312,
          z + 0.483 * d,
          1,
          1,
          1,
          0,
          0,
          Math.PI / 2,
        );
        light(white, x + 0.283 * s, 0.451, z + 0.754 * d, 0.092, 0.075, 0.044);
      }
  }
  for (const [x, z] of [
    [3.19, 5.353],
    [3.64, 5.66],
    [-3.156, 2.725],
    [-4.12, -8.87],
    [4.03, -13.51],
  ]) {
    const s = Math.sign(x);
    for (const d of [-1, 1]) {
      box(navy, x, 0.26, z + d * 0.058, 0.081, 0.211, 0.072);
      box(orange, x, 0.491, z + d * 0.133, 0.074, 0.202, 0.069, 0.43 * d);
    }
    box(orange, x, 0.465, z, 0.17, 0.246, 0.19);
    box(white, x, 0.41, z, 0.18, 0.044, 0.195);
    bulb(white, x, 0.692, z, 0.153);
    bulb(navy, x - s * 0.094, 0.698, z, 0.086, 0.088, 0.134);
    light(sky, x - s * 0.179, 0.702, z, 0.012, 0.019, 0.092);
  }
  const ship = finish();
  ship.name = 'YUAN 07 · Cloud Ark';
  return { ship, rotors };
}
