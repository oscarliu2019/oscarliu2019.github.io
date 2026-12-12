import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toyKit } from './toys';
import { seats } from './round';

const pink = '#ff566f',
  lemon = '#ffcb4f',
  milk = '#fff3d7',
  aqua = '#47c7be';

export function makeStage(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-2.47, 2.47, 2.66, -2.66, 0.1, 60);
  camera.position.set(0, 4.36, 14);
  camera.lookAt(0, 2.34, 0);
  const { ball, part, line, material, makeToy } = toyKit();
  function box(parent, c, x, y, z, w, h, d, r = 0.065) {
    const obj = new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), material(c, true));
    parent.add(obj);
    obj.position.set(x, y, z);
    return obj;
  }
  function lamp(x, y, z, color, power) {
    const light = new T.DirectionalLight(color, power);
    light.position.set(x, y, z);
    scene.add(light);
  }
  scene.add(new T.HemisphereLight('#fffaff', '#ffdfd8', 1.87));
  lamp(-4, 7, 4, '#fff5e9', 2.03);
  lamp(4, 4, -5, '#fff7fb', 2.4);
  lamp(5, 1, 3, '#d1f7ff', 0.61);

  const dust = part(scene, 'Candy');
  // Soft contact shadows prevent small details from disappearing on phone GPUs.
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 96;
  const ctx = shadowCanvas.getContext('2d'),
    gradient = ctx.createRadialGradient(48, 48, 1, 48, 48, 48);
  gradient.addColorStop(0, 'rgba(96,27,31,.52)');
  gradient.addColorStop(0.55, 'rgba(109,40,53,.25)');
  gradient.addColorStop(1, 'rgba(109,40,53,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 96, 96);
  const map = new T.CanvasTexture(shadowCanvas);
  function shadow(x, y, z, w, h) {
    const o = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    );
    o.rotation.x = -Math.PI / 2;
    o.position.set(x, y, z);
    scene.add(o);
    return o;
  }
  function star(parent, x, y, z, r, color) {
    const shape = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 + Math.PI / 2,
        k = i % 2 ? 0.57 : 1;
      shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k);
    }
    shape.closePath();
    const obj = new T.Mesh(
      new T.ExtrudeGeometry(shape, {
        depth: 0.19,
        bevelSize: 0.115,
        bevelThickness: 0.12,
        bevelSegments: 4,
      }),
      material(color, true),
    );
    obj.position.set(x, y, z);
    obj.scale.setScalar(r);
    parent.add(obj);
    return obj;
  }
  function heart(parent, x, y, z, r, color) {
    const shape = new T.Shape();
    shape.moveTo(0, -0.84);
    shape.bezierCurveTo(-0.35, -0.56, -1, -0.19, -1, 0.35);
    shape.bezierCurveTo(-1, 0.99, -0.35, 1.07, 0, 0.61);
    shape.bezierCurveTo(0.35, 1.07, 1, 0.99, 1, 0.35);
    shape.bezierCurveTo(1, -0.19, 0.35, -0.56, 0, -0.84);
    const obj = new T.Mesh(
      new T.ExtrudeGeometry(shape, {
        depth: 0.17,
        bevelSize: 0.12,
        bevelThickness: 0.17,
        bevelSegments: 4,
      }),
      material(color, true),
    );
    obj.position.set(x, y, z);
    obj.scale.setScalar(r);
    parent.add(obj);
    return obj;
  }
  // Scalloped clouds, garland, enamel rail and a bed of gumballs.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      ball(
        scene,
        '#fff9ee',
        s * (1.85 + (i - 2) * 0.345),
        2.63 + (s < 0 ? 0.05 : -0.4),
        -1.59,
        0.46,
        0.275 + 0.341 * Math.sin(i * 0.78),
        0.238,
      );
    line(scene, '#ffffff', 0.013, [
      [s * 1.72, 5, -1.1],
      [s * 1.72, 4.32, -1.1],
      [s * 1.72, 3.8, -1.1],
    ]);
    star(scene, s * 1.72, 3.69, -1.1, 0.231, lemon).rotation.z = s * 0.19;
    heart(scene, s * 2.16, 3.29, -1.1, 0.129, '#ff899e').rotation.z = -s * 0.23;
    box(scene, milk, s * 2.453, 2.2, -0.24, 0.14, 5.73, 0.19);
  }
  for (let i = 0; i < 19; i++) {
    const a = i * 135.42;
    ball(
      scene,
      '#fff9dd',
      2.26 * Math.sin(a),
      1.4 + ((i * 17) % 29) * 0.105,
      -1.96,
      0.016 + (i % 3) * 0.011,
    );
  }
  box(scene, '#40939f', 0, 4.863, -0.12, 5.2, 0.143, 0.19);
  box(scene, milk, 0, 4.875, 0.008, 5.2, 0.046, 0.025);
  box(scene, '#ff999c', 0, -0.32, 0, 5.15, 0.58, 3.25, 0.17);
  box(scene, '#ffddac', 0, -0.054, 0, 5.12, 0.1, 3.16);
  const confetti = [lemon, '#ff9395', milk, aqua, '#e4b0ff'];
  for (let i = 0; i < 24; i++) {
    const r = 0.184 + Math.sin(i * 6.87) * 0.036;
    ball(
      dust,
      confetti[i % 5],
      ((i % 12) - 5.5) * 0.443,
      i < 12 ? 0.23 : 0.464,
      -0.78 - (i < 12 ? 0 : 0.41),
      r * 1.31,
      r * 1.32,
      r,
      0,
      true,
    );
  }
  for (let i = 0; i < 16; i++) {
    const r = 0.145 + 0.051 * Math.sin(i * 4.5);
    ball(
      dust,
      confetti[(i * 3) % 5],
      (i - 7.5) * 0.332,
      -0.002,
      1.1 + Math.sin(i) * 0.06,
      r * 1.18,
      r,
      r,
      0,
      true,
    );
  }
  for (const x of [-2.18, 0, 2.18]) star(dust, x, 0.171, 0.63, 0.2, lemon).rotation.z = x * 0.15 + 0.12;
  // Group tiny decorations by their shared material. Animated parts stay independent.
  function batch(root) {
    const groups = new Map();
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (!o.isMesh) return;
      for (let a = o.parent; a !== root; a = a.parent)
        if (a.name === 'Eye' || a.name === 'Festival crown') return;
      const list = groups.get(o.material) || [];
      list.push(o);
      groups.set(o.material, list);
    });
    for (const [mat, parts] of groups) {
      if (parts.length < 3) continue;
      const positions = [],
        normals = [],
        indices = [],
        v = new T.Vector3();
      for (const o of parts) {
        const { position, normal } = o.geometry.attributes;
        const offset = positions.length / 3,
          index = o.geometry.index;
        const transform = new T.Matrix3().getNormalMatrix(o.matrixWorld);
        for (let i = 0; i < position.count; i++) {
          v.fromBufferAttribute(position, i)
            .applyMatrix4(o.matrixWorld)
            .toArray(positions, positions.length);
          v.fromBufferAttribute(normal, i).applyNormalMatrix(transform).toArray(normals, normals.length);
        }
        for (let i = 0; i < (index ? index.count : position.count); i++)
          indices.push(offset + (index ? index.getX(i) : i));
        o.removeFromParent();
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
      g.setIndex(indices);
      root.add(new T.Mesh(g, mat));
    }
  }
  const toys = seats.map((x, i) => {
    const obj = makeToy(!i);
    batch(obj.root);
    scene.add(obj.root);
    obj.shade = shadow(x, 0.002, 0, 2.03, 1.65);
    obj.badge = heart(scene, x, 1.72, 0.28, 0.18, pink);
    return obj;
  });
  const crane = part(scene, 'Crane');
  const bar = box(crane, '#536080', 0, 0, 0, 0.104, 1, 0.104, 0.03);
  const carriage = box(crane, aqua, 0, 4.85, 0, 0.69, 0.247, 0.41, 0.1);
  for (const x of [-0.21, 0.21]) ball(carriage, milk, x, 0, 0.197, 0.042);
  const hand = part(crane, 'Grab');
  for (const s of [-1, 1]) {
    const wheel = ball(carriage, '#38586d', s * 0.243, 0.01, 0.192, 0.088, 0.087, 0.026);
    ball(wheel, lemon, 0, 0, 1, 0.47, 0.47, 0.36);
    box(hand, '#ffd3bc', s * 0.282, 0.058, 0.237, 0.098, 0.058, 0.058, 0.026);
    ball(hand, '#723443', s * 0.289, 0.077, 0.265, 0.035);
  }
  const arms = [-1, 1].map((s) => {
    const arm = part(hand, 'Pincer', s * 0.211, -0.105, 0);
    const pts = [
      [0, 0, 0],
      [s * 0.546, -0.376, 0],
      [s * 0.642, -0.704, 0],
      [s * 0.517, -1.002, 0],
    ];
    ball(arm, '#517585', s * 0.586, -0.459, 0.042, 0.137, 0.131, 0.142);
    ball(arm, milk, s * 0.586, -0.459, 0.172, 0.082, 0.082, 0.028);
    ball(arm, lemon, s * 0.586, -0.459, 0.197, 0.044, 0.044, 0.019);
    line(arm, '#607789', 0.092, pts);
    line(
      arm,
      '#e5f4f7',
      0.056,
      pts.map(([x, y, z]) => [x, y, z + 0.052]),
    );
    ball(arm, '#3faeab', s * 0.513, -1.001, 0, 0.105, 0.142, 0.149, -s * 0.46, true);
    return arm;
  });
  box(hand, pink, 0, 0, 0, 0.897, 0.453, 0.5, 0.187);
  box(hand, '#ffd69a', 0, -0.171, 0.015, 0.826, 0.099, 0.499, 0.043);
  ball(hand, milk, 0, 0.029, 0.247, 0.177, 0.177, 0.064);
  heart(hand, 0, 0.025, 0.318, 0.099, pink);
  const guide = part(crane, 'Sight');
  for (let i = 0; i < 8; i++) ball(guide, '#fffff1', 0, -i * 0.148, 0.83, 0.031);
  const tip = box(guide, milk, 0, 0.154, 0.82, 0.142, 0.142, 0.042, 0.02);
  tip.rotation.z = Math.PI / 4;
  const charms = [-1, 0, 1].map((s) =>
    heart(
      scene,
      s * 0.54,
      3.03 - Math.abs(s) * 0.18,
      0.12,
      s === 0 ? 0.252 : 0.143,
      s === 0 ? pink : '#ff90a2',
    ),
  );
  const burst = Array.from({ length: 32 }, (_, i) =>
    box(scene, confetti[i % 5], 0, 0, 0, 0.061, 0.137, 0.038, 0.017),
  );

  let size = 0;
  function render(state, photo = false) {
    const { x, drop, closed, caught, carried, win, turn, flash, clock, active } = state;
    if (photo) {
      // Render the keepsake at print size even on a small, low-DPI screen.
      size = 0;
      renderer.setSize(1080 / renderer.getPixelRatio(), 1163 / renderer.getPixelRatio(), false);
    } else if (size !== canvas.clientWidth) {
      size = canvas.clientWidth;
      renderer.setSize(Math.max(1, size), Math.max(1, Math.round((size * 5.32) / 4.94)), false);
    }
    crane.visible = !win;
    crane.position.x = x;
    hand.position.y = 4.255 - drop * 2.166;
    bar.scale.y = 4.86 - hand.position.y;
    bar.position.y = 4.86 - bar.scale.y / 2;
    arms.forEach((obj, i) => (obj.rotation.z = (i ? 1 : -1) * (0.222 - closed * 0.377)));
    guide.visible = active;
    guide.position.y = 3.07;
    tip.material = material(state.aligned ? '#00967b' : milk, true);
    toys.forEach(({ root, shade, badge, crown, eyes }, i) => {
      crown.visible = state.crowns[i];
      const lid = photo ? 1 : 1 - 0.95 * Math.pow(Math.max(0, Math.cos(clock * 1.96 + i * 2.17)), 94);
      for (const eye of eyes) eye.scale.y = lid;
      const held = carried === i,
        won = caught[i] && !win;
      const s = i ? 1 : -1,
        scale = win ? 1.198 : won ? 0.685 : 1;
      root.scale.setScalar(scale);
      root.position.set(held ? x : win ? s * 1.043 : seats[i], held ? (1 - drop) * 2.166 : 0.011, 0);
      root.rotation.y = win ? turn - s * 0.147 : -s * 0.137 + 0.074 * Math.sin(clock * 1.45 + i * 4);
      root.rotation.z = held ? 0.084 * Math.sin(clock * 9) : 0;
      root.rotation.x = win ? 0.206 : 0.087;
      shade.position.x = root.position.x;
      shade.material.opacity = held ? 0.3 + 0.7 * drop : 1;
      badge.visible = won;
      badge.position.y = 1.74 + 0.06 * Math.sin(clock * 3);
    });
    charms.forEach((o, i) => {
      o.visible = win;
      o.position.y = 3.17 - Math.abs(1 - i) * 0.19 + 0.074 * Math.sin(clock * 3 + i);
      o.rotation.z = (1 - i) * 0.22;
    });
    burst.forEach((o, i) => {
      const t = flash - (i % 5) * 0.07;
      o.visible = !photo && t > 0 && t < 1.65;
      if (!o.visible) return;
      o.position.set(Math.sin(i * 2.4) * t * 3.24, 2.6 + t * (3.5 + (i % 6) * 0.71) - t * t * 5, 1.19);
      o.rotation.set(t * 7, i + t * 3, t * 6 + i * 3);
    });
    renderer.render(scene, camera);
  }
  function dispose() {
    const geos = new Set(),
      mats = new Set();
    scene.traverse((o) => {
      if (o.isMesh) {
        geos.add(o.geometry);
        mats.add(o.material);
      }
    });
    geos.forEach((o) => o.dispose());
    mats.forEach((o) => o.dispose());
    map.dispose();
    renderer.dispose();
  }
  return { render, dispose };
}
