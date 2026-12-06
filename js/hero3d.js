// Cool Ideas Climate Control: 3D glass snowflake scene (Three.js)
// Usage: <canvas class="scene" data-mode="home|page"> inside a positioned hero element.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const canvas = document.querySelector('canvas.scene');
if (canvas) init(canvas);

function init(canvas){
  const hero = canvas.parentElement;
  const mode = canvas.dataset.mode || 'home';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { canvas.remove(); return; }

  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 11);

  scene.add(new THREE.AmbientLight(0xdff3ff, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 6, 6); scene.add(key);
  const rim = new THREE.PointLight(0x19b6ef, 30, 20); rim.position.set(-4, -2, 3); scene.add(rim);

  // ---------- crystalline snowflake ----------
  const prism = (r, len, sides = 6) => new THREE.CylinderGeometry(r, r, len, sides, 1).toNonIndexed();
  const gem = size => { const g = new THREE.OctahedronGeometry(size, 0); g.scale(0.8, 1.25, 0.8); return g; };
  const place = (g, { x = 0, y = 0, rz = 0 }) => {
    const m = new THREE.Matrix4().makeRotationZ(rz); m.setPosition(x, y, 0); return g.applyMatrix4(m);
  };
  function buildArm(){
    const parts = [], L = 2.15;
    parts.push(place(prism(0.085, L), { y: L / 2 + 0.25 }));
    parts.push(place(gem(0.2), { y: L + 0.3 }));
    [[0.95, 0.75], [1.5, 0.55], [1.95, 0.32]].forEach(([d, len]) => {
      [-1, 1].forEach(s => {
        const a = s * Math.PI / 3;
        parts.push(place(prism(0.06, len), { x: -Math.sin(a) * len / 2, y: d + Math.cos(a) * len / 2, rz: a }));
        parts.push(place(gem(0.09), { x: -Math.sin(a) * len, y: d + Math.cos(a) * len, rz: a }));
      });
    });
    parts.push(place(gem(0.14), { y: 0.62 }));
    return mergeGeometries(parts);
  }
  const arm = buildArm();
  const flakeParts = [];
  for (let i = 0; i < 6; i++) flakeParts.push(arm.clone().applyMatrix4(new THREE.Matrix4().makeRotationZ(i * Math.PI / 3)));
  const core = new THREE.CylinderGeometry(0.48, 0.48, 0.22, 6, 1).toNonIndexed();
  core.rotateX(Math.PI / 2);
  flakeParts.push(core);
  const flakeGeo = mergeGeometries(flakeParts);
  flakeGeo.computeVertexNormals();

  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xb9e6ff, metalness: 0, roughness: 0.06, transmission: 1, thickness: 0.9, ior: 1.31,
    iridescence: 0.55, iridescenceIOR: 1.25, clearcoat: 1, clearcoatRoughness: 0.05,
    attenuationColor: new THREE.Color(0x1592d0), attenuationDistance: 0.7,
    envMapIntensity: 1.4, specularIntensity: 1,
  });
  const flake = new THREE.Mesh(flakeGeo, glass);
  const glow = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.28, 1),
    new THREE.MeshStandardMaterial({ color: 0x9fe4ff, emissive: 0x19b6ef, emissiveIntensity: 1.6, roughness: 0.3 })
  );
  const flakeGroup = new THREE.Group();
  flakeGroup.add(flake, glow);
  scene.add(flakeGroup);

  // orbiting ice cubes
  const cubeGeo = new RoundedBoxGeometry(0.5, 0.5, 0.5, 4, 0.09);
  const iceMat = glass.clone(); iceMat.iridescence = 0.3; iceMat.thickness = 0.9;
  const cubes = [
    { r: 3.6, s: 0.9, sp: 0.22, ph: 0.4, y: 1.2 },
    { r: 3.1, s: 0.6, sp: -0.3, ph: 2.4, y: -1.5 },
    { r: 4.2, s: 0.45, sp: 0.18, ph: 4.2, y: 0.2 },
    { r: 2.8, s: 0.38, sp: -0.26, ph: 5.4, y: 2.0 },
  ].map(c => { const m = new THREE.Mesh(cubeGeo, iceMat); m.userData = c; scene.add(m); return m; });

  // frost particles drifting like airflow
  const N = innerWidth < 700 ? 600 : (mode === 'home' ? 1600 : 1000);
  const pos = new Float32Array(N * 3), seeds = new Float32Array(N);
  for (let i = 0; i < N; i++){
    pos[i*3] = (Math.random() - 0.5) * 22;
    pos[i*3+1] = (Math.random() - 0.5) * 12;
    pos[i*3+2] = (Math.random() - 0.5) * 8 - 1;
    seeds[i] = Math.random();
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pGeo.setAttribute('seed', new THREE.BufferAttribute(seeds, 1));
  const pMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uPR: { value: renderer.getPixelRatio() }, uMouse: { value: new THREE.Vector2() } },
    vertexShader: `
      uniform float uTime; uniform float uPR; uniform vec2 uMouse;
      attribute float seed; varying float vA;
      void main(){
        vec3 p = position;
        float t = uTime * (0.15 + seed * 0.25);
        p.x = mod(position.x + t * 1.6 + 11.0, 22.0) - 11.0;
        p.y += sin(t * 2.0 + seed * 6.28 + p.x * 0.35) * 0.45;
        p.z += cos(t * 1.4 + seed * 6.28) * 0.3;
        vec2 d = p.xy - uMouse * vec2(6.0, 3.5);
        float push = exp(-dot(d, d) * 0.35) * 0.9;
        p.xy += normalize(d + 0.0001) * push;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = mix(2.0, 6.5, seed * seed) * uPR * (9.0 / -mv.z);
        vA = (0.35 + seed * 0.65) * smoothstep(11.0, 8.0, abs(p.x));
      }`,
    fragmentShader: `
      varying float vA;
      void main(){
        float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
        gl_FragColor = vec4(mix(vec3(0.04,0.62,0.85), vec3(1.0), a*0.6), a * vA * 0.75);
      }`
  });
  scene.add(new THREE.Points(pGeo, pMat));

  // ---------- layout ----------
  const FLAKE = 5.4;
  let baseX = 0, baseY = 0, baseS = 1, mobile = false;
  function layout(){
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const vH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    const vW = vH * camera.aspect;
    mobile = w < 900;
    if (mode === 'home'){
      if (mobile){
        const regionPx = 0.42 * innerHeight;
        baseS = Math.min(0.9 * vW, (regionPx / h) * vH * 1.05) / FLAKE;
        baseY = -vH / 2 + (regionPx / 2 / h) * vH;
        baseX = 0;
      } else {
        baseS = Math.min(0.62 * vH, 0.42 * vW) / FLAKE;
        baseY = 0.05;
        baseX = vW / 2 - (FLAKE * baseS) / 2 - vW * 0.06;
      }
    } else {
      if (mobile){
        baseS = (0.75 * vW) / FLAKE;
        baseX = vW / 2 - (FLAKE * baseS) * 0.3;
        baseY = vH / 2 - (FLAKE * baseS) * 0.45;
      } else {
        baseS = Math.min(0.7 * vH, 0.34 * vW) / FLAKE;
        baseX = vW / 2 - (FLAKE * baseS) / 2 - vW * 0.07;
        baseY = -0.1;
      }
    }
    flakeGroup.scale.setScalar(baseS);
    flakeGroup.position.set(baseX, baseY, 0);
  }
  new ResizeObserver(layout).observe(hero);
  layout();

  // ---------- interaction ----------
  const mouse = new THREE.Vector2(), target = new THREE.Vector2();
  addEventListener('pointermove', e => {
    target.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  }, { passive: true });

  const tempEl = document.getElementById('tempVal');
  let scrollP = 0;
  addEventListener('scroll', () => {
    scrollP = Math.min(1, scrollY / hero.clientHeight);
    if (tempEl){
      const t = Math.round(22 - scrollP * 4);
      if (tempEl.textContent !== String(t)) tempEl.textContent = t;
    }
  }, { passive: true });

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(); }).observe(hero);

  const clock = new THREE.Clock();
  let raf = 0;
  function frame(){
    const t = clock.getElapsedTime();
    mouse.lerp(target, 0.05);

    flakeGroup.rotation.z = t * 0.12 + scrollP * 1.2;
    flakeGroup.rotation.y = Math.sin(t * 0.4) * 0.35 + mouse.x * 0.45;
    flakeGroup.rotation.x = Math.cos(t * 0.33) * 0.2 - mouse.y * 0.35;
    const drift = mobile ? 0.4 : 1.5;
    flakeGroup.position.y += (baseY + Math.sin(t * 0.8) * 0.12 * baseS - scrollP * drift - flakeGroup.position.y) * 0.08;
    glow.material.emissiveIntensity = 1.3 + Math.sin(t * 2.2) * 0.35;

    cubes.forEach(c => {
      const u = c.userData, a = u.ph + t * u.sp, k = baseS;
      c.scale.setScalar(u.s * k);
      c.position.set(baseX + Math.cos(a) * u.r * k, flakeGroup.position.y + (u.y + Math.sin(t * 0.7 + u.ph) * 0.3) * k, Math.sin(a) * u.r * 0.6 * k);
      c.rotation.x = t * 0.4 + u.ph; c.rotation.y = t * 0.3;
    });

    pMat.uniforms.uTime.value = t;
    pMat.uniforms.uMouse.value.copy(mouse);
    camera.position.x = mouse.x * 0.4;
    camera.position.y = mouse.y * 0.25;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }
  function loop(){
    cancelAnimationFrame(raf);
    if (reduce){ frame(); return; }
    const tick = () => { if (!visible) return; frame(); raf = requestAnimationFrame(tick); };
    tick();
  }
  loop();
}
