import * as T from 'three';

// Each wing is a folded surface swept back from a raised leading edge.
export function falcon(leader, flare) {
  const root = new T.Group(),
    body = new T.Group();
  root.add(body);
  const ember = leader ? 0xffab40 : 0xf03e48,
    tip = leader ? 0xfff6bf : 0xffada2,
    ink = 0x111127,
    pearl = 0xe4ecff,
    blue = 0x384782,
    mauve = 0x823563;
  const armor = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.32,
    metalness: 0.19,
    side: T.DoubleSide,
  });
  const glow = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  function panel(parent, shape) {
    const vs = [[], []],
      cs = [[], []];
    const triangle = (a, b, c, col, lit = false) => {
      const i = +lit,
        C = new T.Color(col);
      vs[i].push(...a, ...b, ...c);
      for (let k = 0; k < 3; k++) cs[i].push(C.r, C.g, C.b);
    };
    const face = (pts, col, lit) => {
      for (let i = 2; i < pts.length; i++) triangle(pts[0], pts[i - 1], pts[i], col, lit);
    };
    const strip = (a, b, w, col, lit = true) =>
      face([a, b, [b[0], b[1] - w, b[2]], [a[0], a[1] - w, a[2]]], col, lit);
    shape(face, strip);
    for (let i = 0; i < 2; i++) {
      if (!vs[i].length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(vs[i], 3));
      g.setAttribute('color', new T.Float32BufferAttribute(cs[i], 3));
      g.computeVertexNormals();
      parent.add(new T.Mesh(g, i ? glow : armor));
    }
  }
  const wings = [];
  const flares = [];
  for (const side of [-1, 1]) {
    const fuselage = new T.Group();
    fuselage.scale.x = side;
    body.add(fuselage);
    panel(fuselage, (face, strip) => {
      const nose = [0, -0.32, 1.56],
        beak = [0, -0.035, 1.14],
        top = [0, 0.52, -0.47],
        tail = [0, 0.12, -1.1],
        cheek = [0.41, 0.08, 0.27],
        chin = [0.27, -0.23, 0.39],
        ridge = [0.225, 0.33, 0.15];
      face([nose, chin, cheek, beak], ink);
      face([nose, beak, cheek], blue);
      face([beak, cheek, ridge], pearl);
      face([ridge, top, beak], 0x4269a8);
      face([top, ridge, cheek, tail], mauve);
      face([tail, cheek, chin], ink);
      face(
        [
          [0, 0.05, 1.14],
          [0.126, 0.265, 0.43],
          [0, 0.408, 0.03],
        ],
        0x92daff,
        true,
      );
      face(
        [
          [0, -0.263, 1.59],
          [0.199, -0.015, 0.987],
          [0, -0.091, 1.31],
        ],
        ember,
        true,
      );
      face(
        [
          [0.13, 0.005, 1.048],
          [0.64, 0.105, 0.625],
          [0.412, -0.22, 0.673],
          [0.258, -0.271, 0.709],
        ],
        ink,
      );
      strip([0.127, -0.011, 1.074], [0.583, 0.089, 0.706], 0.064, 0xff244e);
      strip([0.146, -0.014, 1.091], [0.411, 0.052, 0.852], 0.03, 0xffefe6);
      face(
        [
          [0.21, 0.15, -0.17],
          [0.47, 0.935, -1.16],
          [0.351, 0.18, -1.11],
        ],
        ember,
      );
      face(
        [
          [0.21, 0.15, -0.17],
          [0.306, 0.67, -0.7],
          [0.47, 0.935, -1.16],
        ],
        ink,
      );
      strip([0.315, 0.621, -0.627], [0.477, 0.949, -1.12], 0.05, tip);
      if (leader) {
        face(
          [
            [0.117, 0.211, 0.63],
            [0.279, 1.046, -0.92],
            [0.042, 0.505, -0.19],
          ],
          ember,
        );
        strip([0.149, 0.247, 0.643], [0.285, 0.985, -0.804], 0.064, tip);
      }
    });
    const w = new T.Group();
    body.add(w);
    w.position.x = side * 0.24;
    w.scale.x = side;
    wings.push(w);
    panel(w, (face, strip) => {
      const p = [0, 0.115, 0.651],
        q = [0.54, 0.28, 0.359],
        base = [0.482, -0.317, 0.22],
        end = [1.942, 0.528, -1.07],
        core = [0.96, 0.019, -0.321],
        elbow = [0.762, -0.134, -0.361];
      face([p, base, elbow, q], ink);
      face([q, elbow, core, end], blue);
      face([p, q, end], pearl);
      face([p, [0.524, 0.19, 0.531], q], ember);
      face([q, [0.891, 0.3, 0.033], end], ember);
      face([[0.771, 0.163, 0.164], end, [1.06, -0.056, -0.29]], ink);
      face(
        [
          [0.57, 0.117, 0.449],
          [1.986, 0.558, -1.063],
          [1.211, 0.148, -0.344],
        ],
        ember,
      );
      strip([0.617, 0.124, 0.457], [1.953, 0.537, -0.946], 0.047, tip);
      face([base, [0.116, -0.19, 0.662], [0.56, -0.047, 0.579], [0.751, -0.23, 0.259]], blue);
      face(
        [
          [0.1, 0.051, 0.737],
          [0.56, 0.205, 0.55],
          [0.65, -0.111, 0.599],
          [0.23, -0.242, 0.769],
        ],
        ink,
      );
      strip([0.221, -0.032, 0.771], [0.584, 0.076, 0.637], 0.079, 0xff174f);
      strip([0.237, -0.038, 0.79], [0.544, 0.053, 0.67], 0.032, 0xfff1db);
      for (let j = 0; j < 4; j++) {
        const x = 0.74 + j * 0.118,
          y = 0.013 + j * 0.046;
        face(
          [
            [x, y, 0.346 - j * 0.099],
            [x + 0.072, y + 0.009, 0.329 - j * 0.099],
            [x + 0.02, y - 0.107, 0.35 - j * 0.099],
          ],
          tip,
          true,
        );
      }
      // Lower fins articulate with the turns, widening into a fan on the final wave.
      for (let i = 0; i < (leader ? 4 : 1); i++) {
        const a = 0.15 + i * 0.346,
          len = (leader ? 2.54 : 1.46) - 0.194 * i;
        const end = [len * Math.cos(a), -0.06 - len * Math.sin(a), -1.34 + i * 0.165];
        const root = [0.292 - i * 0.061, 0.091 - i * 0.113, 0.074];
        const joint = [0.97 - i * 0.111, -0.35 - i * 0.194, -0.21 + i * 0.11];
        face([root, joint, end], i % 2 ? blue : ink);
        face([root, end, [joint[0], joint[1] + 0.213, joint[2] - 0.17]], i % 2 ? pearl : ember);
        strip([joint[0], joint[1], joint[2] + 0.072], end, 0.064, i % 2 ? 0xf53067 : tip);
      }
      if (leader) {
        face(
          [
            [0.26, 0.15, 0.41],
            [1.89, 1.677, -1.704],
            [1.291, 0.356, -0.31],
          ],
          ink,
        );
        face(
          [
            [0.41, 0.245, 0.41],
            [1.89, 1.677, -1.703],
            [1.08, 0.481, -0.124],
          ],
          ember,
        );
        strip([0.83, 0.614, 0.006], [1.927, 1.714, -1.639], 0.052, tip);
      }
    });
    flares.push(flare(body, side * 0.653, 0.005, 0.979, 0xff1144, 0.786, 0.95));
    flare(w, 1.921, 0.524, -0.922, 0xff5143, 0.46, 0.94);
  }
  const wake = new T.Group();
  body.add(wake);
  for (const s of [-1, 1]) {
    const mesh = new T.Mesh(
      new T.ConeGeometry(0.119, 2.9, 9, 1, true),
      new T.MeshBasicMaterial({
        color: 0xff3754,
        transparent: true,
        opacity: 0.7,
        side: T.DoubleSide,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(s * 0.641, 0.07, -1.39);
    wake.add(mesh);
  }
  return {
    root,
    animate(f, t) {
      const angry = leader && f.hp <= f.max * 0.5;
      body.rotation.set(
        0.278 + 0.086 * Math.sin(t * 2.3 + f.id),
        f.bank * 0.931 + 0.175 * Math.sin(t * 1.81 + f.id),
        f.bank * 1.08 + 0.071 * Math.cos(t * 2.134 + f.id),
      );
      for (let i = 0; i < 2; i++) {
        wings[i].rotation.z =
          (i ? 1 : -1) * (0.09 * Math.cos(t * 3.7 + f.id) + (angry ? 0.31 : 0.044) + f.wind * 0.267);
        flares[i].scale.setScalar(0.75 + f.wind * 1.39);
      }
      armor.emissive.setHex(f.lit > 0 ? 0xc75029 : angry ? 0x661728 : 0x11061b);
      wake.scale.z = 1 + 0.143 * Math.sin(44 * t);
    },
  };
}
