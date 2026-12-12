import * as T from 'three';

// All parts share unit geometries within one cabinet. Keep the named groups
// separate so the same figures can also be posed in Blender.
export function toyKit() {
  const geometry = new T.SphereGeometry(1, 32, 22);
  const materials = new Map();
  function material(color, glossy = false) {
    const key = color + (glossy ? '-' : '');
    if (!materials.has(key))
      materials.set(
        key,
        new T.MeshStandardMaterial({
          color,
          roughness: glossy ? 0.24 : 0.73,
          metalness: 0,
        }),
      );
    return materials.get(key);
  }
  function part(parent, name, x = 0, y = 0, z = 0) {
    const obj = new T.Group();
    obj.name = name;
    parent.add(obj);
    obj.position.set(x, y, z);
    return obj;
  }
  function ball(parent, color, x, y, z, a, b = a, c = a, tilt = 0, glossy = false) {
    const obj = new T.Mesh(geometry, material(color, glossy));
    obj.position.set(x, y, z);
    obj.scale.set(a, b, c);
    obj.rotation.z = tilt;
    parent.add(obj);
    return obj;
  }
  function line(parent, color, r, points) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    const obj = new T.Mesh(new T.TubeGeometry(curve, 20, r, 9, false), material(color));
    parent.add(obj);
    for (const p of [points[0], points[points.length - 1]]) ball(parent, color, ...p, r);
    return obj;
  }

  function makeToy(cake) {
    const root = new T.Group();
    root.name = cake ? 'Strawberry shortcake' : 'Ramen';
    const cream = '#fff6dd',
      red = '#ef3352',
      biscuit = '#efad49',
      leaf = '#349867';
    const lathe = (profile, c) => {
      const geo = new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, y)),
        56,
      );
      const o = new T.Mesh(geo, material(c, true));
      root.add(o);
      return o;
    };
    const band = (r, y, thick, c) => {
      const o = new T.Mesh(new T.TorusGeometry(r, thick, 12, 56), material(c, true));
      o.rotation.x = Math.PI / 2;
      o.position.y = y;
      root.add(o);
      return o;
    };
    if (cake) {
      lathe(
        [
          [0, 0.045],
          [0.615, 0.045],
          [0.714, 0.093],
          [0.746, 0.153],
          [0.746, 1.04],
          [0.71, 1.09],
          [0, 1.09],
        ],
        biscuit,
      );
      for (const h of [0.13, 0.557, 1.02]) band(0.693, h, 0.083, cream);
      band(0.73, 0.495, 0.034, red);
      ball(root, cream, 0, 1.075, 0, 0.763, 0.153, 0.763);
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6,
          x = Math.sin(a),
          z = Math.cos(a);
        ball(root, cream, x * 0.622, 1.098, z * 0.622, 0.17, i % 2 ? 0.214 : 0.275, 0.17);
        ball(root, i % 2 ? '#ff7480' : red, x * 0.742, 0.558, z * 0.742, 0.059, 0.073, 0.059);
      }
      for (const k of [-1, 1]) {
        const berry = part(root, 'Berry', k * 0.263, 1.435, k * 0.06);
        berry.rotation.z = k * 0.31;
        ball(berry, red, 0, 0, 0, 0.259, 0.321, 0.254, 0, true);
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5;
          ball(berry, leaf, 0.127 * Math.sin(a), 0.249, 0.117 * Math.cos(a), 0.115, 0.056, 0.107);
          const h = i % 2 ? 0.072 : -0.11;
          ball(
            berry,
            '#ffcf74',
            Math.sin(i * 1.28) * 0.24,
            h,
            Math.cos(i * 1.28) * 0.24,
            0.02,
            0.032,
            0.02,
          );
        }
        ball(berry, leaf, 0, 0.302, 0, 0.046, 0.092, 0.047);
      }
    } else {
      lathe(
        [
          [0, 0.027],
          [0.424, 0.027],
          [0.431, 0.167],
          [0.51, 0.21],
          [0.685, 0.424],
          [0.785, 0.68],
          [0.836, 0.958],
          [0.82, 1.01],
          [0.719, 0.993],
          [0.67, 0.83],
          [0, 0.79],
        ],
        '#e84340',
      );
      band(0.43, 0.137, 0.043, cream);
      band(0.813, 0.95, 0.042, cream);
      band(0.809, 0.83, 0.02, '#ffcb4b');
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        ball(root, cream, 0.731 * Math.sin(a), 0.634, 0.731 * Math.cos(a), 0.062, 0.067, 0.061);
      }
      ball(root, '#fcb452', 0, 0.951, 0, 0.777, 0.074, 0.777);
      for (let i = 0; i < 7; i++) {
        const h = 0.179 * i - 0.5;
        line(
          root,
          '#ffe09b',
          0.046,
          Array.from({ length: 12 }, (_, j) => [
            (j - 5.5) * 0.098,
            1.019 + 0.026 * Math.sin(j * 3 + i),
            h + 0.073 * Math.cos(i + j * 1.87),
          ]),
        );
      }
      const egg = part(root, 'Egg', 0.25, 1.204, 0.22);
      egg.rotation.x = -0.54;
      egg.rotation.z = -0.38;
      ball(egg, cream, 0, 0, 0, 0.283, 0.347, 0.133);
      ball(egg, '#ff9612', 0, -0.041, 0.096, 0.181, 0.187, 0.072, 0, true);
      for (let i = 0; i < 3; i++) {
        const weed = new T.Mesh(new T.BoxGeometry(0.28, 0.536, 0.045), material('#284a48'));
        weed.position.set(-0.4 + i * 0.21, 1.223, -0.279);
        weed.rotation.z = 0.3 - i * 0.17;
        root.add(weed);
      }
      for (let i = 0; i < 9; i++) {
        const a = i * 2.41;
        ball(
          root,
          leaf,
          -0.28 + 0.213 * Math.sin(a),
          1.109 + 0.061 * Math.sin(4 * a),
          0.252 + 0.184 * Math.cos(a),
          0.073,
          0.053,
          0.093,
          a,
        );
      }
      for (let i = 0; i < 2; i++)
        line(root, '#914129', 0.032, [
          [0.06, 1, -0.144],
          [0.349, 1.405, -0.206],
          [0.539 + i * 0.168, 1.86, -0.205],
        ]);
    }
    return { root };
  }
  return { ball, part, material, line, makeToy };
}
