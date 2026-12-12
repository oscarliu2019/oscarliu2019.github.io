import * as T from 'three';
import { randomStream } from './ship';

// The skyline, water and reflections use the same horizon, even when the camera banks.
const common = `
uniform float time;
uniform float route;

float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float value(vec2 p){
  vec2 f=fract(p); f=f*f*(3.-2.*f); vec2 i=floor(p);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
vec3 haze(){
  if(route>1.5)return vec3(.78,.28,.58);
  if(route>.5)return vec3(.21,.79,.84);
  return vec3(1.,.54,.35);
}`;
const skyFS =
  common +
  `
varying vec3 ray;
void main(){
 vec3 d=normalize(ray);
 vec2 uv=d.xy/max(.32,-d.z);
 float day=1.-step(.5,route),polar=step(.5,route)-step(1.5,route);
 vec3 edge=haze();
 vec3 zen=mix(vec3(.033,.053,.16),vec3(.016,.08,.19),polar);
 vec3 mid=mix(vec3(.28,.16,.47),vec3(.12,.34,.59),day);
 mid=mix(mid,vec3(.028,.25,.41),polar);
 float y=max(uv.y,0.);
 vec3 col=mix(zen,mid,exp(-4.5*y));
 col=mix(col,mix(edge,vec3(.97,.24,.44),.35*day),exp(-11.*y));
 col+=edge*.29*exp(-y*32.);
 vec2 q=vec2(uv.x*3.+time*.019,uv.y*22.);
 float n=value(q)*.55+.26*value(2.05*q)+.14*value(q*4.41)+.05*value(q*8.08);
 col+=vec3(.48,.18,.33)*smoothstep(.54,.73,n)*exp(-6.*y);
 col+=vec3(.08,.12,.21)*smoothstep(.54,.78,value(uv*3.)*.4+n*.6);
 vec2 star=uv*225.;
 float point=1.-smoothstep(.0,.28,length(fract(star)-.5));
 col+=step(.965,hash(floor(star)))*point*smoothstep(.04,.27,y)*(.72+.27*sin(time*1.35+star.x));
 vec2 p=uv-vec2(-.131,.097);
 float dist=length(p);
 vec3 sun=mix(vec3(1.,.389,.12),vec3(.16,.88,.96),polar);
 col+=sun*(.64*exp(-10.*dist)+.32*exp(-39.*abs(p.y)-4.*abs(p.x)));
 col=mix(col,mix(sun,vec3(1.,.99,.863),smoothstep(-.079,.016,p.y)),1.-smoothstep(.063,.064,dist));
 // A slender moon above the city.
 vec2 m=uv-vec2(.132,.218);
 float r=length(m);
 col+=vec3(.23,.52,.8)*.5*exp(-abs(r-.093)*36.);
 if(r<.093){
   vec3 normal=normalize(vec3(m,sqrt(.093*.093-r*r)));
   float light=clamp(dot(normal,normalize(vec3(-1.,-.15,-.35))),0.,1.);
   vec3 surface=mix(zen,vec3(.74,.85,1.),light*.91)+.08*n;
   col=mix(col,surface+vec3(.24,.41,.65)*pow(r/.093,16.),.8);
 }
 if(polar>.5){
   float band=.14+.043*sin(uv.x*9.+time*.22)+.018*sin(uv.x*22.+time*.29);
   float line=y-band;
   col+=mix(vec3(.03,.95,.63),vec3(.47,.23,.76),smoothstep(0.,.14,line))*smoothstep(-.02,.01,line)*exp(-max(0.,line)*10.)*(.47+.48*value(vec2(uv.x*94.,time*.28)));
 }
 // Distant layers recede into the glow behind the moving towers.
 for(int j=0;j<3;j++){
   float k=float(j);
   float a=uv.x*(51.+13.*k)+.16*time;
   float h=hash(vec2(floor(a),k+77.))*.048+.022*value(vec2(a*.15,k))-.011*k;
   if(uv.y<h)col=mix(col,mix(mid,zen,.43+.22*k),.39+.085*k);
 }
 if(uv.y<-.009){
   vec2 water=vec2(uv.x,-1.)*12./max(-uv.y,.01);
   water.y-=time*19.;
   float glint=value(water*vec2(.64,2.6));
   float refl=exp(-abs(uv.x+.131)*13.)*(.28+.72*glint);
   vec3 sea=mix(vec3(.017,.062,.166),mid,exp(uv.y*11.));
   sea+=sun*refl*exp(uv.y*3.8);
   float shine=value(vec2(water.x*1.34+.93*glint,water.y*.031));
   sea+=mix(vec3(.08,.41,.69),vec3(.99,.22,.29),smoothstep(-.15,.15,uv.x))*pow(shine,4.)*(.21+.65*glint);
   sea+=vec3(.12,.41,.71)*pow(glint,6.)*.45;
   col=mix(col,sea,smoothstep(.009,.055,-uv.y));
 }
 col+=.016*(hash(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(col,1.);
}`;
const facades =
  common +
  `
varying vec2 panel;
varying float depth;
varying vec3 data;
varying vec3 face;
void main(){
 float key=data.z;
 float side=abs(face.x);
 vec3 tint=mix(vec3(.15,.66,.96),vec3(1.,.254,.437),step(.66,fract(key*.217)));
 vec3 wall=mix(vec3(.033,.062,.143),vec3(.096,.152,.28),side*.68+panel.y*.3);
 vec2 units=vec2(max(3.,floor(data.x*1.32)),max(5.,floor(data.y*1.39)));
 vec2 tile=panel*units;
 vec2 cell=fract(tile);
 float id=hash(floor(tile)+key);
 float lit=step(.59,id)*step(.16,cell.x)*step(.19,cell.y)*(1.-step(.61,cell.y));
 lit*=1.-step(.85,cell.x);
 vec3 bulbs=mix(tint,vec3(1.,.692,.359),step(.885,id));
 float edge=min(panel.x,1.-panel.x);
 wall+=mix(tint,vec3(.213,.264,.45),.8)*.27*step(.976,panel.y);
 wall+=bulbs*lit*(.17+.38*id)*smoothstep(.0,.21,panel.y);
 wall*=.68+.32*smoothstep(.0,.035,edge);
 if(face.y>.5)wall=vec3(.084,.134,.222);
 if(data.y<.33)wall=tint*1.19;
 if(data.x<.23)wall=tint*.89;
 float distant=1.-exp(-depth*.006);
 wall=mix(wall,mix(vec3(.21,.239,.498),haze(),.47),distant*distant);
 wall+=.11*vec3(.18,.57,.92)*exp(-panel.y*3.);
 gl_FragColor=vec4(wall,1.);
}`;

export function nightCity(parent) {
  const rng = randomStream(2027);
  const uniforms = { time: { value: 0 }, route: { value: 0 } };
  const dome = new T.Mesh(
    new T.BoxGeometry(950, 950, 950),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
   varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: skyFS,
    }),
  );
  dome.renderOrder = -3;
  parent.add(dome);
  const parts = [];
  function block(x, y, z, w, h, d, key) {
    parts.push([x, y, z, w, h, d, key]);
  }
  // Buildings are recycled in a 345-unit strip. A single draw covers every facade.
  for (const sign of [-1, 1]) {
    for (let row = 0; row < 4; row++) {
      const n = [27, 23, 18, 14][row];
      for (let j = 0; j < n; j++) {
        const z = ((j + rng() * 0.28) * 345) / n;
        const x = sign * (14.8 + row * 14 + rng() * 4.5);
        const w = 4.2 + rng() * 4.2 + row * 1.74,
          d = 5 + rng() * 4;
        const h = row === 0 ? 4 + rng() * 6.1 : row * 4 + 6 + rng() * 18;
        const key = rng() * 454;
        block(x, h * 0.5 - 2, z, w, h + 4, d, key);
        block(x, h - 0.41, z, w + 0.12, 0.155, d + 0.13, key);
        block(x, h + 0.56, z, w * 0.73, 1.12, d * 0.68, key);
        if (j % 5 === 0 && row > 0) {
          const H = 2.7 + rng() * 8.2;
          block(x, h + H / 2, z, 0.38 * w, H, d * 0.34, key);
          block(x, h + H + 0.2, z, w * 0.485, 0.22, d * 0.471, key);
          block(x, h + H + 3, z, 0.12, 6, 0.12, key);
          block(x, h + H + 6, z, 0.39, 0.31, 0.39, key);
        }
        if (j % 3 === 0) {
          block(x, h + 2.47, z, 0.121, 2.97, 0.12, key);
          block(x, h + 4, z, 0.26, 0.22, 0.26, key + 3);
        }
        if (j % 2) {
          block(x - sign * w * 0.5, h * 0.62, z + d * 0.36, 0.143, h * 0.69, 0.236, key);
          block(x - sign * w * 0.5, h * 0.64, z + d * 0.24, 0.07, h * 0.58, 0.144, key);
        }
      }
    }
  }
  const geo = new T.BoxGeometry();
  geo.setAttribute(
    'tower',
    new T.InstancedBufferAttribute(new Float32Array(parts.flatMap((p) => [p[3], p[4], p[6]])), 3),
  );
  const city = new T.InstancedMesh(
    geo,
    new T.ShaderMaterial({
      uniforms,
      fragmentShader: facades,
      vertexShader: `attribute vec3 tower;uniform float time;
 varying float depth;varying vec3 data;varying vec3 face;varying vec2 panel;
 void main(){
 vec4 p=instanceMatrix*vec4(position,1.);
 p.z+=mod(instanceMatrix[3].z+time*19.,345.)-instanceMatrix[3].z-235.;
 vec4 v=modelViewMatrix*p;depth=-v.z;data=tower;panel=uv;face=normal;
 gl_Position=projectionMatrix*v;}`,
    }),
    parts.length,
  );
  parts.forEach(([x, y, z, w, h, d], i) =>
    city.setMatrixAt(i, new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z)),
  );
  city.frustumCulled = false;
  parent.add(city);
  // Luminous guide rails and their reflections lead down the canyon.
  const lane = new T.Mesh(
    new T.PlaneGeometry(22, 348),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 pt;void main(){pt=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
 varying vec2 pt;uniform float time;
 void main(){
 float z=pt.y+time*19.;
 float x=abs(pt.x);
 float line=abs(x-8.8);
 float dash=step(.38,fract(z*.092));
 float edge=exp(-line*2.2)*.49+step(line,.097)+dash*(step(abs(x-8.42),.079)+step(abs(x-7.74),.041));
 float glow=exp(-abs(x-8.5)*.83)*.078;
 vec3 c=mix(vec3(.09,.74,1.),vec3(.96,.42,.13),step(0.,pt.x));
 gl_FragColor=vec4(c,clamp(edge+glow,0.,1.)*(1.-smoothstep(-73.,158.,pt.y)));}`,
    }),
  );
  lane.rotation.x = -Math.PI / 2;
  lane.position.set(0, 1, -48);
  parent.add(lane);
  return (camera, dt, s) => {
    dome.position.copy(camera.position);
    uniforms.time.value += dt * (s.phase === 'ready' ? 0.35 : s.roll ? 2.42 : s.surge ? 1.85 : 1);
    uniforms.route.value = (s.level + s.round) % 3;
  };
}
