/* PIXELFORGE — THE FORGE (Three.js hero)
   The PixelForge "P" is assembled from machined slabs (stem, top,
   right, foot) around an emissive core. Raw fragments gather, the
   structure forms, and the identity ignites. */

import * as THREE from 'three';

const canvas = document.getElementById('forge');
const hero = document.querySelector('.hero');
if (canvas) init();

let _revealed = false;
function revealNow() {
  if (_revealed) return;
  _revealed = true;
  hero && hero.classList.add('loaded');
  hero && hero.querySelectorAll('[data-aos-init]').forEach(el => el.classList.add('show'));
}
// safety net: never trap the copy behind the intro
setTimeout(revealNow, 4500);

function init() {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rendererCtor = THREE.WebGLRenderer;

  let renderer;
  try {
    renderer = new rendererCtor({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    console.warn('WebGL unavailable — running without the forge visualization.', e);
    revealNow();
    return;
  }

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0B090F, 30, 70);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
  camera.position.set(0, 2.6, 30);
  camera.lookAt(0, 0, 0);

  /* ---- materials ---- */
  const slabMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d1726,
    metalness: 0.72,
    roughness: 0.34,
    clearcoat: 0.4,
    clearcoatRoughness: 0.4,
  });
  const coreMat = new THREE.MeshPhysicalMaterial({
    color: 0xD95745,
    emissive: 0xD95745,
    emissiveIntensity: 1.6,
    metalness: 0.1,
    roughness: 0.3,
  });

  /* ---- the forge: P constructed from slabs ---- */
  const forge = new THREE.Group();

  const defs = [
    { box: [1.5, 12, 0.8], pos: [-2.2, 0, 0], mat: slabMat, tag: 'stem' },
    { box: [7, 3, 0.8], pos: [1.0, 4.6, 0], mat: slabMat, tag: 'top' },
    { box: [2.2, 5.5, 0.8], pos: [3.4, 0.4, 0], mat: slabMat, tag: 'right' },
    { box: [3.4, 1.4, 0.9], pos: [-1.7, -6, 0], mat: slabMat, tag: 'foot' },
  ];
  const pieces = [];
  defs.forEach((d, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...d.box), d.mat);
    m.position.set(...d.pos);
    m.userData = { tag: d.tag, index: i, home: new THREE.Vector3(...d.pos) };
    forge.add(m);
    pieces.push(m);
  });

  // emissive core — the fire inside the counter
  const core = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), coreMat);
  core.position.set(0.35, 0.6, 0);
  core.scale.setScalar(0.001);
  forge.add(core);

  scene.add(forge);

  /* ---- embers ---- */
  const emberCount = 260;
  const emberGeo = new THREE.BufferGeometry();
  const emberPos = new Float32Array(emberCount * 3);
  const emberSpeed = new Float32Array(emberCount);
  const emberSeed = new Float32Array(emberCount);
  for (let i = 0; i < emberCount; i++) {
    scatterEmber(i);
  }
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = new THREE.PointsMaterial({
    color: 0xD95745, size: 0.06, transparent: true, opacity: 0.0,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const embers = new THREE.Points(emberGeo, emberMat);
  scene.add(embers);

  function scatterEmber(i) {
    const a = Math.random() * Math.PI * 2;
    const r = 4 + Math.random() * 16;
    emberPos[i * 3] = Math.cos(a) * r;
    emberPos[i * 3 + 1] = (Math.random() - 0.5) * 12;
    emberPos[i * 3 + 2] = Math.sin(a) * r - 6;
    emberSpeed[i] = 0.5 + Math.random() * 1.4;
    emberSeed[i] = Math.random() * Math.PI * 2;
  }

  /* ---- lights ---- */
  scene.add(new THREE.AmbientLight(0x25202e, 0.6));
  const key = new THREE.DirectionalLight(0xE4B9A6, 1.6);
  key.position.set(6, 8, 8);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x68D7B5, 0.9);
  fill.position.set(-8, -2, 6);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xD95745, 1.1);
  rim.position.set(-4, 6, -8);
  scene.add(rim);
  const coreLight = new THREE.PointLight(0xD95745, 0, 14, 2);
  coreLight.position.set(0.35, 0.6, 2);
  scene.add(coreLight);

  /* ---- scattered start positions ---- */
  pieces.forEach(p => {
    p.userData.start = new THREE.Vector3(
      (Math.random() - 0.5) * 22,
      (Math.random() - 0.5) * 22,
      6 + Math.random() * 16
    );
    p.userData.startRot = new THREE.Euler(
      (Math.random() - 0.5) * 3,
      (Math.random() - 0.5) * 3,
      (Math.random() - 0.5) * 3
    );
    p.position.copy(p.userData.start);
    p.rotation.copy(p.userData.startRot);
  });

  /* ---- intro timeline state ---- */
  const intro = {
    start: null,
    dur: reduceMotion ? 0.1 : 3.2,
    done: false,
  };
  const pieceTiming = [
    { delay: 0.15, dur: 2.0 },
    { delay: 0.45, dur: 1.9 },
    { delay: 0.75, dur: 1.8 },
    { delay: 1.0, dur: 1.7 },
  ];

  /* ---- pointer ---- */
  let targetTilt = { x: 0, y: 0 };
  let tilt = { x: 0, y: 0 };
  if (window.matchMedia('(hover:hover)').matches && !reduceMotion) {
    window.addEventListener('mousemove', e => {
      targetTilt.y = (e.clientX / innerWidth - 0.5) * 0.5;
      targetTilt.x = (e.clientY / innerHeight - 0.5) * 0.3;
    });
  }

  /* ---- scroll-cam ---- */
  const scrollNorm = () => {
    const h = Math.max(document.documentElement.scrollHeight - innerHeight, 1);
    return Math.min(window.scrollY / h, 1);
  };

  /* ---- core shine ---- */
  const corePulse = (t) => coreMat.emissiveIntensity = 1.4 + Math.sin(t * 2.2) * 0.5;

  /* ---- resize ---- */
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  function resize() {
    const w = canvas.clientWidth || innerWidth;
    const h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    renderer.setPixelRatio(dpr);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  /* ---- main loop ---- */
  const clock = new THREE.Clock();
  let elapsed = 0;
  let loadedFired = false;

  function easeOutElastic(t) {
    const c4 = (2 * Math.PI) / 3;
    return t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
  }
  const easeOutCubic = t => 1 - Math.pow(1 - t, 3);

  function tick() {
    requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;

    if (!intro.start) {
      intro.start = elapsed;
      if (reduceMotion) { intro.done = true; }
    }

    const t = intro.done ? 1 : Math.min((elapsed - intro.start) / intro.dur, 1);

    // assemble pieces
    pieces.forEach((p, i) => {
      const tm = pieceTiming[i];
      const local = Math.min((t - tm.delay) / tm.dur, 1);
      if (local <= 0) return;
      const e = easeOutElastic(local);
      p.position.lerpVectors(p.userData.start, p.userData.home, e);
      p.rotation.x = p.userData.startRot.x * (1 - e);
      p.rotation.y = p.userData.startRot.y * (1 - e);
      p.rotation.z = p.userData.startRot.z * (1 - e);
    });

    // core ignites near the end
    const coreIn = Math.min((t - 1.55) / 0.6, 1);
    if (coreIn > 0) {
      const s = easeOutBack(coreIn);
      core.scale.setScalar(Math.max(0.001, s));
      coreLight.intensity = 12 * coreIn;
    }
    corePulse(elapsed);

    // embers
    const emberVis = reduceMotion ? 0.25 : Math.min(t * 1.4, 1) * 0.55;
    emberMat.opacity = emberVis;
    const posAttr = emberGeo.attributes.position;
    for (let i = 0; i < emberCount; i++) {
      emberPos[i * 3 + 1] += emberSpeed[i] * dt * (0.4 + emberSeed[i]);
      emberPos[i * 3] += Math.sin(elapsed * 0.6 + emberSeed[i] * 3) * dt * 0.3;
      if (emberPos[i * 3 + 1] > 7) scatterEmber(i);
    }
    posAttr.needsUpdate = true;

    // camera drives in
    const camEase = easeOutCubic(t);
    camera.position.z = 26 - camEase * 3;
    camera.position.y = 2.6 - camEase * 0.8;

    // scroll + pointer offset
    const s = reduceMotion ? 0 : scrollNorm();
    tilt.x += (targetTilt.x - tilt.x) * 0.05;
    tilt.y += (targetTilt.y - tilt.y) * 0.05;
    forge.rotation.y = tilt.y + s * 0.6;
    forge.rotation.x = tilt.x - s * 0.25;
    camera.position.y = 1.8 - camEase * 0.8 + s * -2.5;

    renderer.render(scene, camera);

    // fire the reveal once assembled
    if (!loadedFired && t >= 1) {
      loadedFired = true;
      revealNow();
    }
  }

  function easeOutBack(x) {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  // if reduced motion, reveal text immediately
  if (reduceMotion) {
    requestAnimationFrame(() => revealNow());
  }

  tick();
}