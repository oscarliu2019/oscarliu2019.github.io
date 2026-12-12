import * as T from 'three';

// All parts share unit geometries within one cabinet. Keep the named groups
// separate so the same figures can also be posed in Blender.
export function toyKit() {
  const geometry = new T.SphereGeometry(1, 32, 22);
  const detail = new T.SphereGeometry(1, 12, 8);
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
    const obj = new T.Mesh(Math.max(a, b, c) < 0.12 ? detail : geometry, material(color, glossy));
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

        ball(root, i % 2 ? '#ff7480' : red, x * 0.742, 0.558, z * 0.742, 0.059, 0.073, 0.059);
      }
      // Piped cream twists as it narrows. Keep each dollop in a single shared mesh.
      const icing = new T.SphereGeometry(1, 28, 14);
      const pos = icing.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i),
          y = pos.getY(i),
          z = pos.getZ(i);
        const r = (0.89 - 0.29 * y) * (1 + 0.16 * Math.sin(7 * Math.atan2(z, x) + 3 * y));
        pos.setXYZ(i, x * r + 0.19 * y * y, y, z * r);
      }
      icing.computeVertexNormals();
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        const swirl = new T.Mesh(icing, material(cream));
        swirl.position.set(0.603 * Math.sin(a), 1.132, 0.603 * Math.cos(a));
        swirl.scale.set(0.188, i % 2 ? 0.199 : 0.239, 0.192);
        swirl.rotation.y = a;
        root.add(swirl);
        const drop = ball(
          root,
          cream,
          Math.sin(a) * 0.733,
          1.016,
          Math.cos(a) * 0.733,
          0.084,
          i % 2 ? 0.112 : 0.162,
          0.048,
        );
        drop.rotation.y = a;
        for (let j = 0; j < 3; j++) {
          const u = a + 0.141 * j;
          const sprinkle = ball(
            root,
            ['#ff647a', '#fffbcc', '#ffb13b'][j],
            Math.sin(u) * 0.753,
            0.311 + 0.059 * Math.sin(13 * u),
            Math.cos(u) * 0.753,
            0.017,
            0.044,
            0.014,
            0.81 * Math.sin(i + j),
          );
          sprinkle.rotation.y = u;
        }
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
        for (let j = 0; j < 18; j++) {
          const h = 0.16 * Math.floor(j / 6) - 0.18,
            a = j * 2.394;
          const radius = 0.256 * Math.sqrt(1 - (h / 0.321) ** 2);
          ball(berry, '#ffdfa1', radius * Math.sin(a), h, radius * Math.cos(a), 0.012, 0.019, 0.012);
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
        if (Math.cos(a) > 0.55) continue;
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
      // Scalloped fish cake and a raspberry spiral.
      const naruto = part(root, 'Swirl', -0.406, 1.203, 0.221);
      naruto.rotation.set(-0.67, 0.22, 0.29);
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        ball(naruto, cream, 0.164 * Math.sin(a), 0.164 * Math.cos(a), 0, 0.064, 0.064, 0.042);
      }
      ball(naruto, cream, 0, 0, 0, 0.178, 0.178, 0.052);
      line(
        naruto,
        '#ff5176',
        0.018,
        Array.from({ length: 24 }, (_, j) => [
          0.006 * j * Math.cos(0.46 * j),
          0.006 * j * Math.sin(0.46 * j),
          0.049,
        ]),
      );
      for (let i = 0; i < 3; i++) {
        const a = i * 2.32;
        const curl = new T.Mesh(new T.TorusGeometry(0.072, 0.022, 8, 18), material('#78bd4c'));
        curl.rotation.set(1.05, 0.2 * i, 0.05);
        curl.position.set(0.491 + 0.088 * Math.sin(a), 1.132 + i * 0.038, -0.189 + 0.091 * Math.cos(a));
        root.add(curl);
      }
      for (let i = 0; i < 2; i++) {
        const x = 0.539 + i * 0.168;
        for (let j = 0; j < 3; j++) {
          const t = 0.82 + 0.064 * j;
          ball(
            root,
            j === 1 ? red : '#ffd879',
            0.349 + (x - 0.349) * t,
            1.405 + 0.455 * t,
            -0.205,
            0.041,
            0.019,
            0.04,
            -0.394 - i * 0.31,
          );
        }
      }
    }
    // Small, animated chocolate and sugar faces follow the curves of the plate.
    const eyes = [];
    const dark = cake ? '#532630' : '#461932',
      height = cake ? 0.782 : 0.589;
    for (const s of [-1, 1]) {
      const eye = part(root, 'Eye', s * 0.228, height, cake ? 0.716 : 0.721);
      eye.rotation.y = 0.31 * s;
      eye.rotation.x = cake ? 0 : 0.37;
      ball(eye, dark, 0, 0, 0.012, 0.067, 0.082, 0.035, 0, true);
      ball(eye, '#fffbf2', -0.018, 0.029, 0.044, 0.022, 0.024, 0.009);
      ball(eye, '#ffca86', 0.018, -0.029, 0.045, 0.011, 0.01, 0.006);
      eyes.push(eye);
      const cheek = ball(
        root,
        cake ? '#ff7985' : '#ffa692',
        s * 0.381,
        height - 0.062,
        cake ? 0.646 : 0.627,
        0.091,
        0.045,
        0.023,
        0.06 * s,
      );
      cheek.rotation.y = s * 0.559;
      cheek.rotation.x = cake ? 0 : 0.37;
    }
    const lip = cake ? 0.754 : 0.756;
    line(root, dark, 0.018, [
      [-0.084, height, lip],
      [0, height - 0.051, cake ? lip + 0.002 : lip - 0.018],
      [0.084, height, lip],
    ]);
    const crown = part(root, 'Festival crown', cake ? -0.418 : -0.295, cake ? 1.71 : 1.515, 0.064);
    crown.rotation.z = 0.27;
    const brass = material('#ffc324', true);
    const base = new T.Mesh(new T.CylinderGeometry(0.183, 0.139, 0.129, 24), brass);
    crown.add(base);
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7,
        x = Math.sin(a),
        z = Math.cos(a);
      const point = new T.Mesh(new T.ConeGeometry(0.089, 0.198, 6), brass);
      point.position.set(0.17 * x, 0.104, 0.17 * z);
      crown.add(point);
      ball(crown, cream, 0.17 * x, 0.209, 0.17 * z, 0.032);
    }
    ball(crown, '#ec2859', 0, 0.012, 0.165, 0.048, 0.061, 0.032, 0, true);
    crown.visible = false;
    return { root, eyes, crown };
  }
  return { ball, part, material, line, makeToy };
}
