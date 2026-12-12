import * as T from 'three';
import { carrier, shuttle, paints, randomStream } from './ship';
import { arena } from './arena';
import { newDuel, moveTo, step, roll, upgrade, hold, unleash, cancel } from './duel';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { lanes, forks, gateZ, starLane, cross, newFlight } from './flight';
const clamp = T.MathUtils.clamp;
const skyBlue = 0x45caff;
const altitude = (z) => 1.05 + Math.max(0, z - 7) * 0.071;
const bgVertex = `
varying vec3 ray;
void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
const bgFragment = `
uniform sampler2D noiseMap;
uniform float season;
uniform float t;
uniform float flight;
varying vec3 ray;
float noise(vec2 p){return texture2D(noiseMap,p/256.).r;}
float cloud(vec2 p){
  return .49*noise(p)+.26*noise(p*2.03)+.15*noise(p*4.12)+.07*noise(p*8.14)+.03*noise(p*16.2);
}
void main(){
 vec3 d=normalize(ray); d=normalize(d+vec3(0.,.185-.146*flight,0.));
 float teal=step(.5,season)*(1.-step(1.5,season));
 float night=step(1.5,season);
 vec3 sun=normalize(vec3(-.15,.083,-1.));
 float a=length(sun-d);
 vec3 high=mix(vec3(.055,.16,.37),vec3(.025,.045,.19),night);
 vec3 mid=mix(vec3(.24,.51,.76),vec3(.07,.62,.67),teal);
 mid=mix(mid,vec3(.18,.08,.37),night);
 vec3 rim=mix(vec3(1.,.739,.516),vec3(.59,.98,.95),teal);
 rim=mix(rim,vec3(.92,.42,.73),night);
 vec3 color=mix(rim,mid,smoothstep(-.03,.33,d.y));
 color=mix(color,high,smoothstep(.18,.87,d.y));
 float stars=pow(noise(d.xy*490.+d.z*320.),19.);
 color+=stars*smoothstep(.16,.52,d.y)*1.5;
 color+=(1.-night)*vec3(1.,.62,.29)*(.077/(.138+a*a*4.)+1.-smoothstep(.044,.046,a));
 if(teal>.5&&d.y>0.){
   float wave=.206+.098*flight+.063*sin(5.*d.x+1.3*d.z+t*.33)+.052*sin(9.*d.x-3.*d.z-t*.24);
   float ribbon=d.y-wave;
   float rays=.46+.54*noise(vec2(d.x*102.+t*1.7,d.z*66.+t*.6));
   color+=mix(vec3(.04,.95,.63),vec3(.59,.21,.93),smoothstep(0.,.23,ribbon))*rays*
       smoothstep(-.026,.015,ribbon)*exp(-max(0.,ribbon)*8.);
 }
 vec3 n=normalize(vec3(.81-.677*flight,.064+.179*flight,-.77));
 vec3 u=normalize(cross(n,vec3(0.,1.,0.))), v=cross(u,n);
 vec2 p=vec2(dot(d,u),dot(d,v))/.126;
 p=mat2(.925,.38,-.38,.925)*p;
 float r=length(p);
 float ring=length(vec2(p.x,p.y*5.2));
 if(dot(n,d)>0.){
   color+=vec3(.22,.285,.46)*exp(-abs(r-1.)*6.);
   if(r<1.){
     float l=clamp(dot(vec3(p,sqrt(1.-r*r)),vec3(-.74,.38,.43)),0.,1.);
     vec3 surface=mix(vec3(.12,.18,.4),vec3(1.,.78,.64),pow(l,.74));
     surface+=.1*(cloud(vec2(p.x*1.5,p.y*33.))-.5);
     color=mix(color,surface+vec3(.6,.84,1.)*pow(r,16.)*.6,.83);
   }
   if(ring>1.27&&ring<2.07&&(p.y<0.||r>1.)){
     float glow=(.38+.19*sin(ring*175.)+.10*sin(ring*38.))*(ring<1.81||ring>1.84?1.:0.);
     color=mix(color,vec3(1.,.91,.84),glow);
   }
 }
 if(d.y<.03){
    vec2 q=d.xz/max(.015,.03-d.y)*1.77+vec2(100.,t*.021);
    float g=cloud(q), shade=cloud(q+.14);
    vec3 dark=mix(vec3(.21,.32,.53),vec3(.14,.105,.25),night);
    vec3 top=mix(vec3(.99,.87,.83),vec3(.55,.47,.77),night);
    vec3 sea=mix(dark,top,smoothstep(.23,.7,g));
    sea+=(g-shade)*1.8*rim;
    sea=mix(sea,rim, .77*exp(-abs(d.y)*4.));
    color=mix(color,sea,smoothstep(-.028,.03,-d.y));
 }
 gl_FragColor=vec4(color,1.);
}`;

function skyDome(rng) {
  const noise = new T.DataTexture(
    Uint8Array.from({ length: 65536 }, () => rng() * 256),
    256,
    256,
    T.RedFormat,
  );
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.magFilter = noise.minFilter = T.LinearFilter;
  noise.needsUpdate = true;
  return new T.Mesh(
    new T.BoxGeometry(1100, 1100, 1100),
    new T.ShaderMaterial({
      depthWrite: false,
      side: T.BackSide,
      uniforms: { flight: { value: 0 }, t: { value: 0 }, season: { value: 0 }, noiseMap: { value: noise } },
      vertexShader: bgVertex,
      fragmentShader: bgFragment,
    }),
  );
}
function spriteMap() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d'),
    gr = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'white');
  gr.addColorStop(0.2, '#ffffff99');
  gr.addColorStop(0.6, '#ffffff28');
  gr.addColorStop(1, '#ffffff00');
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
function pennant() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const g = canvas.getContext('2d');
  g.fillStyle = '#172635';
  g.font = '900 135px system-ui';
  g.fillText('07', 10, 139);
  g.font = '900 58px system-ui';
  g.fillText('YUAN', 210, 91);
  g.fillStyle = '#ff460e';
  g.fillRect(210, 107, 216, 26);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.Mesh(new T.PlaneGeometry(3.6, 1.34), new T.MeshBasicMaterial({ map, transparent: true }));
}

export function world(canvas, notify, cue = () => {}) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(1.8, window.devicePixelRatio || 1));
  const scene = new T.Scene(),
    rng = randomStream(1969),
    camera = new T.PerspectiveCamera(44, 1, 0.08, 1100);
  const sky = skyDome(rng);
  scene.add(sky);
  const { ship, rotors } = carrier();
  scene.add(ship);
  const key = new T.DirectionalLight(0xffddb5, 3.3);
  key.position.set(-24, 21, -14);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 76 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.039;
  scene.add(key);
  scene.add(new T.HemisphereLight(0xcdeaff, 0x89768e, 1.38));
  const rim = new T.DirectionalLight(0x83c9ff, 1.59);
  rim.position.set(12, 7, 19);
  scene.add(rim);
  const glow = spriteMap();
  function flare(obj, x, y, z, color, size, alpha = 1) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        transparent: true,
        color,
        opacity: alpha,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sprite.scale.setScalar(size);
    sprite.position.set(x, y, z);
    obj.add(sprite);
    return sprite;
  }
  const lamps = [];
  for (const s of [-1, 1]) {
    lamps.push(flare(ship, s * 4.83, 2.816, 14.21, 0xff6245, 1.16));
    for (const a of [1.205, 3.349]) {
      const z = a > 2 ? 17.09 : 17.69;
      flare(ship, s * a, -1.66, z, 0x39caff, 4.93, 0.78);
      flare(ship, s * a, -1.66, z + 0.08, 0xafffff, 1.46, 1);
    }
    for (const z of [-9.28, 9.28]) flare(ship, s * 8.45, -2.75, z, 0x0ebeff, 8, 0.57);
    const mark = pennant();
    mark.position.set(s * 3.804, 0.165, -1.923);
    mark.rotation.order = 'YXZ';
    mark.rotation.x = -Math.PI / 2;
    mark.rotation.y = (-s * Math.PI) / 2;
    if (s < 0) ship.add(mark);
    else {
      mark.position.set(4.17, 1.071, 2.771);
      mark.rotation.set(0, 0, 0);
      mark.scale.set(0.49, 0.36, 1);
      ship.add(mark);
    }
  }
  lamps.push(flare(ship, 4.17, 6.065, 0.08, 0xff3310, 1.72));
  const vapor = new T.Group();
  scene.add(vapor);
  const fogMat = new T.SpriteMaterial({ map: glow, color: 0xffe4dc, opacity: 0.34, depthWrite: false });
  for (let i = 0; i < 140; i++) {
    const p = new T.Sprite(fogMat);
    p.position.set((rng() - 0.5) * 244, -14 - rng() * 13, rng() * 388 - 88);
    p.scale.set(32 + rng() * 42, 12 + rng() * 18, 1);
    vapor.add(p);
  }
  const motes = new T.BufferGeometry(),
    pts = [];
  for (let i = 0; i < 1350; i++) {
    const z = rng() * 283;
    pts.push((rng() - 0.5) * 45, altitude(z) + (rng() - 0.5) * 14, z);
  }
  motes.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  const specks = new T.Points(
    motes,
    new T.PointsMaterial({
      color: 0xffedbb,
      size: 0.066,
      opacity: 0.74,
      transparent: true,
      depthWrite: false,
    }),
  );
  scene.add(specks);
  const pilot = new T.Group();
  scene.add(pilot);
  const skins = paints.map((p, i) => {
    const o = shuttle(i);
    o.visible = !i;
    pilot.add(o);
    return o;
  });
  const jets = [];
  const trails = [];
  for (const s of [-1, 1]) {
    const plume = flare(pilot, s * 0.37, 0.057, 1.21, skyBlue, 1.21, 0.9);
    jets.push(plume);
    const streak = new T.Mesh(
      new T.ConeGeometry(0.117, 1, 14, 1, true),
      new T.MeshBasicMaterial({
        color: skyBlue,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    streak.rotation.x = Math.PI / 2;
    streak.position.set(s * 0.37, 0.057, 1.15);
    trails.push(streak);
    pilot.add(streak);
  }
  function dress(id) {
    skins.forEach((m, i) => (m.visible = id === i));
    for (const o of [...jets, ...trails]) o.material.color.setHex(paints[id][3]);
  }
  const shards = new T.BufferGeometry();
  const coords = new Float32Array(72 * 3);
  shards.setAttribute('position', new T.BufferAttribute(coords, 3));
  const sparks = new T.Points(
    shards,
    new T.PointsMaterial({ size: 0.134, transparent: true, depthWrite: false }),
  );
  sparks.visible = false;
  scene.add(sparks);
  function explode(star) {
    sparks.position.copy(pilot.position);
    sparks.visible = true;
    sparks.material.color.setHex(star ? 0x63fbff : 0xffda57);
  }
  function particles() {
    if (!sparks.visible) return;
    const time = 0.86 - linger;
    if (time > 0.66) {
      sparks.visible = false;
      return;
    }
    sparks.material.opacity = 1 - time / 0.66;
    for (let i = 0; i < 72; i++) {
      const radius = 0.61 + time * (2 + (i % 13) * 0.56);
      coords[i * 3] = Math.sin(i * 2.4) * radius;
      coords[i * 3 + 1] = Math.cos(i * 2.4) * radius;
      coords[i * 3 + 2] = ((i % 7) - 5) * time;
    }
    shards.attributes.position.needsUpdate = true;
    sparks.frustumCulled = false;
  }
  const escorts = [shuttle(), shuttle()];
  escorts.forEach((p) => {
    scene.add(p);
    p.scale.setScalar(1.15);
    flare(p, 0, 0, 1.16, 0x86ebff, 1.62);
  });
  function hoop(star) {
    const gate = new T.Group(),
      c = star ? 0x27efff : 0xffc343;
    const metal = new T.MeshStandardMaterial({ color: 0x15294a, metalness: 0.36, roughness: 0.35 });
    const neon = new T.MeshBasicMaterial({ color: c });
    gate.add(
      new T.Mesh(new T.TorusGeometry(1.53, 0.12, 8, 56), neon),
      new T.Mesh(new T.TorusGeometry(1.72, 0.055, 6, 56), metal),
    );
    const braces = new T.InstancedMesh(new T.BoxGeometry(0.235, 0.386, 0.217), metal, 6);
    gate.add(braces);
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3,
        x = -1.67 * Math.sin(a),
        y = 1.67 * Math.cos(a);
      braces.setMatrixAt(j, new T.Matrix4().makeRotationZ(a).setPosition(x, y, 0));
      flare(gate, x, y, 0.165, c, 0.96);
    }
    if (star) {
      const path = new T.Shape();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5,
          r = i % 2 ? 0.305 : 0.691;
        path[i ? 'lineTo' : 'moveTo'](r * Math.sin(a), r * Math.cos(a));
      }
      path.closePath();
      const shape = new T.Mesh(
        new T.ExtrudeGeometry(path, {
          depth: 0.09,
          bevelSize: 0.051,
          bevelThickness: 0.039,
          bevelSegments: 1,
        }),
        new T.MeshBasicMaterial({ color: 0x064d86 }),
      );
      const face = new T.Mesh(new T.ShapeGeometry(path), neon);
      face.position.z = 0.163;
      shape.add(face);
      gate.add(shape);
      gate.scale.setScalar(0.796);
    }
    scene.add(gate);
    return gate;
  }
  const gates = lanes[0].map((_, i) => ({
    gold: hoop(false),
    blue: forks.includes(i) ? hoop(true) : null,
  }));
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.095;
  controls.enablePan = false;
  controls.maxPolarAngle = 1.91;
  controls.minDistance = 10;
  controls.maxDistance = 135;
  controls.zoomSpeed = 1.1;
  let route = 0,
    mode = 'hangar',
    speed = 0,
    clock = 0,
    x = 0,
    z = 0,
    goal = 0,
    pointer = null,
    last = 0,
    frame,
    aspect = 1,
    base = 0,
    score = newFlight(),
    view = 0,
    boost = 0,
    feedback = '',
    linger = 0,
    course = 0;
  let fight = null,
    field = null,
    drag = null,
    frozen = false;
  const keys = new Set();
  function battle() {
    if (!field) field = arena({ scene, camera, canvas, flare, pilot, trails, ship, escorts, sky, vapor });
    fight = newDuel(route);
    mode = 'duel';
    frozen = false;
    drag = null;
    keys.clear();
    course = 0;
    controls.enabled = false;
    frameModel(false);
    field.visible(true);
    sparks.visible = false;
    gates.forEach(({ gold, blue }) => {
      gold.visible = false;
      if (blue) blue.visible = false;
    });
    report();
  }
  function dodge() {
    if (mode !== 'duel' || frozen) return;
    if (roll(fight)) {
      cue(fight.perfect ? 'up' : 'roll');
      report();
    }
  }
  function pick(i) {
    if (!fight || frozen) return;
    upgrade(fight, i);
    keys.clear();
    drag = null;
    cue('up');
    report();
  }
  function duelFrame(dt) {
    const s = fight;
    const h = +!!(keys.has('d') || keys.has('ArrowRight')) - +!!(keys.has('a') || keys.has('ArrowLeft'));
    const v = +!!(keys.has('w') || keys.has('ArrowUp')) - +!!(keys.has('s') || keys.has('ArrowDown'));
    if (h || v) moveTo(s, s.goX + h * dt * 6.85, s.goY + v * dt * 5.6);
    const warning = !!s.storm;
    const hp = s.hp,
      k = s.kills,
      chain = s.chain,
      phase = s.phase;
    // Bound simulation steps on low-frame-rate phones.
    const n = Math.max(1, Math.ceil(dt * 90));
    for (let i = 0; i < n; i++) step(s, dt / n);
    if (phase !== s.phase) {
      keys.clear();
      drag = null;
    }
    if (!warning && s.storm) cue('alert');
    else if (phase !== s.phase && s.phase === 'won') cue('up');
    else if (hp > s.hp) cue('hurt');
    else if (k < s.kills) cue('break');
    else if (chain < s.chain) cue('hit');
    field.render(s, dt, clock);
    course += dt;
    if (phase !== s.phase || course >= 0.031) {
      report();
      course = 0;
    }
  }
  function report() {
    if (mode === 'duel') {
      notify({ mode, route, duel: field.hud(fight), frozen });
      return;
    }
    notify({
      mode,
      route,
      ...score,
      view,
      star: starLane(route, score.passed),
      feedback,
      goal,
      x,
      next: lanes[route][score.passed] ?? 0,
      progress: clamp((274 - z) / 267, 0, 1),
    });
  }
  let clean = false;
  function frameModel(hidden = clean) {
    clean = hidden;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (hidden || mode !== 'hangar') return camera.clearViewOffset();
    const landscape = h <= 590 && w >= 600;
    const desktop = w >= 900 && h > 590;
    const horizontal = landscape ? 0.177 : desktop ? 0.114 : 0;
    const vertical = landscape ? 0.028 : desktop ? 0.063 : h <= 590 ? 0.044 : 0.022;
    camera.setViewOffset(w, h, w * horizontal, h * vertical, w, h);
  }
  function hangar(v = 0) {
    field?.visible(false);
    fight = null;
    drag = null;
    frozen = false;
    keys.clear();
    camera.up.set(0, 1, 0);
    view = v;
    boost = 0;
    sparks.visible = false;
    trails.forEach((t) => (t.visible = false));
    pilot.visible = true;
    pilot.position.set(0, 0.392, 6);
    pilot.rotation.set(0, 0, 0);
    gates.forEach(({ gold, blue }) => {
      gold.visible = false;
      if (blue) blue.visible = false;
    });
    mode = 'hangar';

    frameModel();
    controls.enabled = true;
    const [tx, ty, tz, dx, dy, dz, wide, tall] = [
      [0, 0, 0, -0.596, 0.345, 0.807, 42, 36.8],
      [3.76, 1.62, -2.24, -1.05, 0.53, -0.76, 12.6, 11.9],
      [-8.45, 0.14, 9.28, -0.62, 0.91, 0.87, 9.8, 8.9],
      [0, 0.46, 6, -0.62, 0.45, 0.92, 4.74, 4.06],
    ][view];
    controls.target.set(tx, ty, tz);
    controls.minDistance = [14, 5, 4, 2.4][view];
    controls.maxPolarAngle = view ? 1.58 : 1.99;
    controls.autoRotate = !view && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    controls.autoRotateSpeed = 0.55;
    const distance =
      Math.max(wide, tall / Math.min(1.52, aspect)) *
      (aspect < 0.85
        ? 1
        : Math.max(1.075, (base >= 900 || canvas.clientHeight <= 590 ? 1.79 : 1.25) / aspect));
    camera.position.set(dx, dy, dz).normalize().multiplyScalar(distance).add(controls.target);
    controls.update();
    report();
  }
  controls.addEventListener('start', () => {
    controls.autoRotate = false;
  });
  function resize() {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight);
    const start = base === 0;
    aspect = w / h;
    base = w;
    camera.aspect = aspect;
    camera.fov = aspect < 0.85 ? 57 : 44;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    if (start || mode === 'hangar') hangar(view);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();
  function season(n) {
    route = n;
    sky.material.uniforms.season.value = n;
    key.color.set([0xffddb5, 0xbaffee, 0xff939d][n]);
    rim.color.set([0x83c9ff, 0xb4b2ff, 0x628bff][n]);
    fogMat.color.set([0xffe4dc, 0xc1f3ff, 0xbaaccd][n]);
    report();
  }
  function start() {
    mode = 'air';
    frameModel();
    controls.enabled = false;
    pilot.visible = true;
    goal = x = 0;
    z = 274;
    score = newFlight();
    boost = linger = 0;
    sparks.visible = false;
    trails.forEach((t) => (t.visible = true));
    speed = [10.4, 12.7, 15][route];
    feedback = '';
    course = 0;
    pointer = null;
    keys.clear();
    gates.forEach((g, i) => {
      const depth = gateZ(i);
      g.gold.position.set(lanes[route][i], altitude(depth), depth);
      g.gold.visible = i < 2;
      if (g.blue) {
        g.blue.position.set(starLane(route, i), altitude(depth), depth);
        g.blue.visible = i < 2;
      }
    });
    report();
  }
  function steer(e) {
    if (mode !== 'air' || z < 37) return;
    const r = canvas.getBoundingClientRect();
    goal = clamp((e.clientX - r.left - r.width / 2) / Math.min(0.106 * r.width, 0.157 * r.height), -4, 4);
  }
  function down(e) {
    if (mode === 'duel') {
      if (frozen || drag || !['live', 'ready'].includes(fight.phase)) return;
      canvas.setPointerCapture(e.pointerId);
      const { w, unit, vertical, cy } = field.dims();
      if (e.pointerType === 'mouse') moveTo(fight, (e.clientX - w / 2) / unit, (cy - e.clientY) / vertical);
      else moveTo(fight, fight.goX, fight.goY);
      hold(fight);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      report();
      return;
    }
    if (mode === 'air') {
      pointer = e.pointerId;
      canvas.setPointerCapture(pointer);
      steer(e);
    }
  }
  function move(e) {
    if (mode === 'duel') {
      if (frozen || e.pointerId !== drag?.id) return;
      const { w, unit, vertical, cy } = field.dims();
      if (e.pointerType === 'mouse') moveTo(fight, (e.clientX - w / 2) / unit, (cy - e.clientY) / vertical);
      else
        moveTo(
          fight,
          fight.goX + (1.24 * (e.clientX - drag.x)) / unit,
          fight.goY - (1.24 * (e.clientY - drag.y)) / vertical,
        );
      drag.x = e.clientX;
      drag.y = e.clientY;
      return;
    }
    if (pointer === e.pointerId) steer(e);
  }
  function release(e) {
    if (e.pointerId === drag?.id) {
      drag = null;
      if (fight && !frozen) {
        if (e.type === 'pointercancel') cancel(fight);
        else if (unleash(fight)) cue('surge');
        report();
      }
    }
    pointer = null;
  }
  function pause() {
    if (mode === 'duel') {
      if (!['ready', 'live'].includes(fight.phase)) return;
      keys.clear();
      drag = null;
      cancel(fight);
      frozen = !frozen;
      report();
      return;
    }
    if (mode === 'air') {
      mode = 'paused';
      keys.clear();
    } else if (mode === 'paused') mode = 'air';
    report();
  }
  function visibility() {
    if (document.hidden && (mode === 'air' || (mode === 'duel' && !frozen))) pause();
  }
  function keyDown(e) {
    if (e.key === 'Escape' && mode !== 'hangar') {
      pause();
      return;
    }
    if (mode === 'duel') {
      if (!frozen && e.code === 'KeyX' && !e.repeat) {
        hold(fight);
        return;
      }
      if (e.code === 'Space' && fight.phase === 'live' && !frozen) {
        e.preventDefault();
        if (!e.repeat) dodge();
        return;
      }
      if (
        !frozen &&
        ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'a', 's', 'w', 'd'].includes(e.key)
      ) {
        e.preventDefault();
        keys.add(e.key);
      }
      return;
    }
    if (['ArrowRight', 'ArrowLeft', 'a', 'd'].includes(e.key)) {
      keys.add(e.key);
      e.preventDefault();
    }
  }
  const keyUp = (e) => {
    keys.delete(e.key);
    if (e.code === 'KeyX' && fight && !frozen && !drag && unleash(fight)) cue('surge');
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  document.addEventListener('visibilitychange', visibility);
  function fly(dt) {
    if (keys.has('ArrowRight') || keys.has('d')) goal = Math.min(4, goal + dt * 5.6);
    if (keys.has('ArrowLeft') || keys.has('a')) goal = Math.max(-4, goal - dt * 5.6);
    if (z < 37) goal = 0;
    const oldX = x,
      oldZ = z;
    const vx = (goal - x) * (1 - Math.exp(-dt * 8));
    x += vx;
    z = Math.max(6, z - dt * speed * (boost > 0 ? 1.22 : 1) * clamp((z - 4) / 24, 0.18, 1));
    const y = altitude(z) - 0.658 * (1 - clamp((z - 6) / 13, 0, 1));
    pilot.position.set(x, y, z);
    pilot.rotation.z = T.MathUtils.damp(pilot.rotation.z, clamp((x - goal) * 0.39, -0.7, 0.7), 7, dt);
    pilot.rotation.x = z > 14 ? -0.064 : 0;
    boost = Math.max(0, boost - dt);
    if (score.passed < gates.length && z <= gateZ(score.passed)) {
      // Evaluate the lateral position on the ring plane, even on a slow frame.
      const fraction = (oldZ - gateZ(score.passed)) / (oldZ - z);
      score = cross(score, route, T.MathUtils.lerp(oldX, x, fraction));
      if (score.bonus) {
        explode(score.star);
        if (score.star) boost = 1.11;
        feedback = (score.star ? '星环加速' : score.center ? '正中圆心' : '穿越成功') + '  +' + score.bonus;
      } else feedback = '错过航标';
      linger = 0.86;
    }
    gates.forEach(({ gold, blue }, i) => {
      const active = i >= score.passed && i <= score.passed + 1;
      gold.visible = active;
      if (blue) {
        blue.visible = active;
        blue.rotation.z = 0.19 * Math.sin(clock * 2.51);
      }
      if (active) gold.rotation.z += dt * 0.47;
    });
    for (const t of trails) {
      t.visible = z > 29;
      t.scale.y = (boost ? 2.62 : 0.91) + 0.12 * Math.sin(clock * 43);
      t.position.z = 1.161 + t.scale.y * 0.5;
    }
    particles();
    if ((linger -= dt) < 0) feedback = '';
    const follow = clamp((36 - z) / 30, 0, 1);
    const dist = T.MathUtils.lerp(Math.max(6.5, 6.18 / Math.min(aspect, 1)), 5.5, follow * follow);
    camera.position.set(x * 0.74 - follow * 3.3, y + dist * 0.228 + follow * 1.38, z + dist);
    camera.lookAt(x * 0.83, y + 1.08 - follow * 1.67, z - 6.5 + follow * 7.1);
    if (z === 6) {
      mode = 'done';
      feedback = '';
    }
    course += dt;
    if (course > 0.049 || mode === 'done') {
      report();
      course = 0;
    }
  }
  function loop(ms) {
    frame = requestAnimationFrame(loop);
    const dt = Math.min(0.066, Math.max(0, (ms - last) / 1000));
    last = ms;
    if (mode === 'paused' || frozen || document.hidden) return;
    clock += dt;
    rotors.forEach((r, i) => (r.rotation.y += (i % 2 ? 1 : -1) * dt * 1.82));
    lamps.forEach(
      (l, i) => (l.material.opacity = 0.35 + 0.65 * Math.pow(Math.abs(Math.sin(clock * 2 + i)), 12)),
    );
    escorts.forEach((e, i) => {
      e.position.set(
        (i ? 1 : -1) * (15 + Math.sin(clock * 0.38 + i)),
        1 + Math.sin(clock * 0.65 + i),
        5 + Math.sin(clock * 0.246 + i) * 8,
      );
      e.rotation.z = Math.sin(clock * 0.88 + i) * 0.12;
    });
    specks.visible = mode === 'air';
    if (mode === 'hangar') controls.update(dt);
    if (mode === 'air') fly(dt);
    if (mode === 'duel') duelFrame(dt);
    for (const p of vapor.children) {
      p.position.z += dt * (fight ? 21 : 1.5);
      if (p.position.z > 302) p.position.z -= 390;
    }
    sky.material.uniforms.flight.value = mode === 'hangar' ? 0 : 1;
    sky.position.copy(camera.position);
    sky.material.uniforms.t.value = clock;
    renderer.render(scene, camera);
  }
  frame = requestAnimationFrame(loop);
  function dispose() {
    cancelAnimationFrame(frame);
    controls.dispose();
    ro.disconnect();
    window.removeEventListener('keydown', keyDown);
    window.removeEventListener('keyup', keyUp);
    document.removeEventListener('visibilitychange', visibility);
    canvas.removeEventListener('pointerdown', down);
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointerup', release);
    canvas.removeEventListener('pointercancel', release);
    const geos = new Set(),
      mats = new Set();
    scene.traverse((o) => {
      if (o.geometry) geos.add(o.geometry);
      if (o.material) mats.add(o.material);
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => {
      m.map?.dispose();
      m.dispose();
    });
    sky.material.uniforms.noiseMap.value.dispose();
    key.shadow.dispose();
    renderer.dispose();
  }
  return { hangar, start, season, pause, dress, frameModel, dispose, battle, dodge, pick };
}
