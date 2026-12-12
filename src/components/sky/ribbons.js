import * as T from 'three';

// Billboard strips are tapered along their length. Store a fixed history, reusing the GPU buffers.
function ribbon(parent, color, points) {
  const geo = new T.BufferGeometry(),
    coords = new T.BufferAttribute(new Float32Array(points * 6), 3);
  const uv = [],
    index = [];
  for (let i = 0; i < points; i++) {
    uv.push(-1, i / (points - 1), 1, i / (points - 1));
    if (i > 0) {
      const j = 2 * i;
      index.push(j - 2, j - 1, j, j - 1, j + 1, j);
    }
  }
  geo.setIndex(index);
  geo.setAttribute('position', coords);
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  const material = new T.ShaderMaterial({
    uniforms: { tint: { value: new T.Color(color) }, alpha: { value: 1 } },
    vertexShader: `varying vec2 tex; void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 tex; uniform vec3 tint; uniform float alpha;
    void main(){
      float w=abs(tex.x);
      float hot=pow(1.-w,7.);
      gl_FragColor=vec4(tint+hot*vec3(.95,1.,1.),alpha*(1.-tex.y*tex.y)*(hot+.48*pow(1.-w,2.)));
    }`,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const mesh = new T.Mesh(geo, material);
  mesh.frustumCulled = false;
  parent.add(mesh);
  return {
    show(amount) {
      mesh.visible = amount > 0;
      material.uniforms.alpha.value = amount;
      coords.needsUpdate = true;
    },
    node(i, x, y, z, dx, dy) {
      coords.setXYZ(2 * i, x + dx, y + dy, z);
      coords.setXYZ(2 * i + 1, x - dx, y - dy, z);
    },
  };
}
export function ribbons(parent) {
  const frame = new T.Group();
  parent.add(frame);
  const wings = [-1, 1].map((sign) => ({
    sign,
    trail: ribbon(frame, 0x1ccfff, 22),
    pos: Array.from({ length: 22 }, () => new T.Vector3()),
  }));
  const paths = Array.from({ length: 4 }, () => ribbon(frame, 0xffad35, 26));
  const tracer = Array.from({ length: 6 }, () => ribbon(frame, 0x20f4ff, 6));
  let prev = -1;
  return (s, camera, pilot, dt, aim, jet, span, unit, player) => {
    frame.position.copy(camera.position);
    frame.quaternion.copy(camera.quaternion);
    const a = 1 - Math.exp(-dt * 40);
    pilot.updateMatrixWorld();
    for (const { sign, trail, pos } of wings) {
      pos[0]
        .set(sign * 0.37, 0.057, 1.14)
        .applyMatrix4(pilot.matrixWorld)
        .applyMatrix4(camera.matrixWorldInverse);
      for (let j = pos.length - 1; j >= 1; j--) {
        if (s.time <= 0 || prev > s.time) pos[j].copy(pos[0]);
        else pos[j].lerp(pos[j - 1], a);
      }
      for (let j = 0; j < pos.length; j++) {
        const f = j / (pos.length - 1),
          p = pos[j];
        trail.node(
          j,
          p.x + sign * f * f * 0.045,
          p.y - f * f * 0.49,
          p.z + f * 2.74,
          unit * span * (s.roll || s.surge ? 4.1 : 2.44) * (1 - f * 0.8),
          0.0,
        );
      }
      trail.show(s.hp > 0 ? 0.87 : 0);
    }
    prev = s.time;
    const halfHeight = Math.tan((camera.fov * Math.PI) / 360) / span;
    const arc = (line, p1, p2, length, radius, swing, opacity) => {
      const dx = p2[0] - p1[0],
        dy = p2[1] - p1[1],
        dist = Math.hypot(dx, dy) || 1;
      for (let j = 0; j < length; j++) {
        const t = j / (length - 1),
          z = 5.3;
        const bulge = 4 * t * (1 - t) * swing;
        const x = p1[0] + dx * t + (dy / dist) * bulge;
        const y = p1[1] + dy * t - (dx / dist) * bulge;
        const w = span * z * radius * (1.3 - 0.88 * t);
        line.node(
          j,
          (x - camera.aspect * halfHeight) * span * z,
          (halfHeight - y) * span * z,
          -z,
          (dy / dist) * w,
          (dx / dist) * w,
        );
      }
      line.show(opacity);
    };
    paths.forEach((line, i) => {
      const end = s.volley[i];
      if (!end || s.surge <= 0) {
        line.show(0);
        return;
      }
      const dest = aim(end.x, end.y);
      arc(
        line,
        dest,
        player,
        26,
        unit * 0.244,
        (i % 2 ? 1 : -1) * unit * (0.79 + 0.34 * i),
        Math.min(1, s.surge * 3.1),
      );
    });
    tracer.forEach((line, i) => {
      const shot = s.shots[i];
      if (!shot) {
        line.show(0);
        return;
      }
      const from = jet(shot.x, shot.y),
        f = s.foes[shot.who],
        to = aim(f.x, f.y);
      from[0] += (shot.id % 2 ? 1 : -1) * unit * 0.74;
      const get = (t) => [from[0] + t * (to[0] - from[0]), from[1] + t * (to[1] - from[1])];
      arc(line, get(shot.t), get(Math.max(0, shot.t - 0.41)), 6, unit * 0.105, 0, 0.96);
    });
  };
}
