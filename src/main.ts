import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Tween, Group as TweenGroup, Easing } from '@tweenjs/tween.js';

function createBase(canvasId: string) {
  const canvas  = document.getElementById(canvasId) as HTMLCanvasElement;
  const section = canvas.closest('.page') as HTMLElement;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(section.clientWidth, section.clientHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.6;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(40, section.clientWidth / section.clientHeight, 0.1, 100);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;

  scene.add(new THREE.AmbientLight(0xffffff, 0.5));

  const key = new THREE.SpotLight(0xfff5e0, 80);
  key.position.set(4, 9, 5);
  key.angle = 0.26; key.penumbra = 0.85;
  key.castShadow = true;
  key.shadow.bias = -0.001;
  key.shadow.mapSize.setScalar(2048);
  scene.add(key, key.target);

  const fill = new THREE.DirectionalLight(0x6080ff, 0.7);
  fill.position.set(-5, 3, -2);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xffffff, 0.6);
  rim.position.set(0, 7, -6);
  scene.add(rim);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(5, 64),
    new THREE.ShadowMaterial({ opacity: 0.28 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  window.addEventListener('resize', () => {
    camera.aspect = section.clientWidth / section.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(section.clientWidth, section.clientHeight);
  });

  return { renderer, scene, camera, controls, canvas };
}

function setupFlakon() {
  const { renderer, scene, camera, controls, canvas } = createBase('canvas-flakon');
  camera.position.set(0, 1.6, 5.8);
  controls.target.set(0, 1.3, 0);
  controls.minDistance = 2.5;
  controls.maxDistance = 11;
  controls.minPolarAngle = 0.15;
  controls.maxPolarAngle = Math.PI * 0.82;
  controls.update();

  const group = new THREE.Group();
  scene.add(group);

  const bodyPoints = [
    [0.00, 0.00], [0.50, 0.00], [0.56, 0.05], [0.56, 0.08],
    [0.54, 0.55], [0.51, 0.92], [0.46, 1.14], [0.36, 1.32],
    [0.26, 1.43], [0.24, 1.52], [0.22, 1.60],
  ].map(([x, y]) => new THREE.Vector2(x, y));

  const bodyGeo = new THREE.LatheGeometry(bodyPoints, 80);
  bodyGeo.computeVertexNormals();

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#c8a0ff'), metalness: 0.0, roughness: 0.04,
    transmission: 0.62, thickness: 1.4, ior: 1.52,
    transparent: true, opacity: 0.92, envMapIntensity: 2.2,
  });
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = true;
  group.add(bodyMesh);

  const metalMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#c9a84c'), metalness: 1.0, roughness: 0.07, envMapIntensity: 2.8,
  });

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.022, 16, 64), metalMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.60;
  group.add(collar);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.245, 0.42, 48), metalMat);
  cap.position.y = 1.60 + 0.21;
  cap.castShadow = true;
  group.add(cap);

  const capDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2),
    metalMat
  );
  capDome.position.y = 1.60 + 0.42;
  group.add(capDome);

  const baseMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#c9a84c'), metalness: 0.9, roughness: 0.2, envMapIntensity: 1.5,
  });
  const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.50, 0.05, 64), baseMat);
  baseDisc.position.y = -0.025;
  baseDisc.castShadow = true;
  group.add(baseDisc);

  const glowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c8a0ff'), emissive: new THREE.Color('#c8a0ff'),
    emissiveIntensity: 0.45, transparent: true, opacity: 0.32,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 16, 64), glowMat);
  glowRing.rotation.x = Math.PI / 2;
  glowRing.position.y = 0.015;
  group.add(glowRing);

  const tweens = new TweenGroup();

  function tweenColor(mat: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial, hex: string) {
    const from = mat.color.clone();
    const to = new THREE.Color(hex);
    const p = { r: from.r, g: from.g, b: from.b };
    new Tween(p, tweens).to({ r: to.r, g: to.g, b: to.b }, 500)
      .easing(Easing.Cubic.InOut)
      .onUpdate(() => mat.color.setRGB(p.r, p.g, p.b))
      .start();
  }

  function tweenCamera(x: number, y: number, z: number) {
    const p = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    new Tween(p, tweens).to({ x, y, z }, 1000)
      .easing(Easing.Cubic.InOut)
      .onUpdate(() => camera.position.set(p.x, p.y, p.z))
      .start();
  }

  const BODY_COLORS = [
    { name: 'Améthyste', hex: '#c8a0ff' },
    { name: 'Rose',      hex: '#ffb0c8' },
    { name: 'Azur',      hex: '#78b8f0' },
    { name: 'Jade',      hex: '#80cac0' },
    { name: 'Ivoire',    hex: '#f5f0e6' },
    { name: 'Onyx',      hex: '#1e1e1e' },
  ];
  const METAL_COLORS = [
    { name: 'Or',          hex: '#c9a84c' },
    { name: 'Argent',      hex: '#b8b8c0' },
    { name: 'Or Rose',     hex: '#c07870' },
    { name: 'Noir Chrome', hex: '#2a2a32' },
  ];
  const GLASS_PRESETS = [
    { label: 'Coloré',  transmission: 0.62, roughness: 0.04, opacity: 0.92 },
    { label: 'Cristal', transmission: 0.90, roughness: 0.02, opacity: 0.82 },
    { label: 'Givré',   transmission: 0.12, roughness: 0.48, opacity: 0.95 },
  ];

  function buildSwatches(id: string, colors: {name:string;hex:string}[], initHex: string, onPick: (hex:string)=>void) {
    const el = document.getElementById(id)!;
    colors.forEach(c => {
      const btn = document.createElement('button');
      btn.className = 'color-btn' + (c.hex === initHex ? ' active' : '');
      btn.style.background = c.hex;
      btn.title = c.name;
      btn.addEventListener('click', () => {
        el.querySelectorAll('.color-btn').forEach(s => s.classList.remove('active'));
        btn.classList.add('active');
        onPick(c.hex);
      });
      el.appendChild(btn);
    });
  }

  buildSwatches('body-colors', BODY_COLORS, '#c8a0ff', hex => {
    tweenColor(bodyMat, hex);
    glowMat.color.set(hex);
    glowMat.emissive.set(hex);
  });

  buildSwatches('metal-colors', METAL_COLORS, '#c9a84c', hex => {
    tweenColor(metalMat, hex);
    tweenColor(baseMat, hex);
  });

  const glassEl = document.getElementById('glass-types')!;
  GLASS_PRESETS.forEach((g, i) => {
    const btn = document.createElement('button');
    btn.className = 'glass-btn' + (i === 0 ? ' active' : '');
    btn.textContent = g.label;
    btn.addEventListener('click', () => {
      glassEl.querySelectorAll('.glass-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      bodyMat.transmission = g.transmission;
      bodyMat.roughness    = g.roughness;
      bodyMat.opacity      = g.opacity;
      bodyMat.needsUpdate  = true;
    });
    glassEl.appendChild(btn);
  });

  const VIEWS: Record<string, [number,number,number]> = {
    hero: [0,   1.6, 5.8],
    side: [5.4, 1.6, 0.0],
    top:  [0,   7.0, 0.5],
  };
  document.querySelectorAll<HTMLElement>('#flakon-controls button[data-view]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [x, y, z] = VIEWS[btn.dataset.view!];
      tweenCamera(x, y, z);
    });
  });

  let autoRotate = true, time = 0;
  canvas.addEventListener('pointerdown', () => { autoRotate = false; });
  canvas.addEventListener('pointerup',   () => { setTimeout(() => { autoRotate = true; }, 2200); });

  (function animate() {
    requestAnimationFrame(animate);
    time += 0.007;
    if (autoRotate) group.rotation.y += 0.0038;
    group.position.y = Math.sin(time * 0.85) * 0.042;
    glowMat.emissiveIntensity = 0.32 + Math.sin(time * 1.9) * 0.14;
    tweens.update();
    controls.update();
    renderer.render(scene, camera);
  })();
}

function setupRing() {
  const { renderer, scene, camera, controls } = createBase('canvas-ring');
  camera.position.set(0, 0.9, 3.0);
  controls.target.set(0, 0.2, 0);
  controls.minDistance = 1.5;
  controls.maxDistance = 7;
  controls.update();

  const group = new THREE.Group();
  scene.add(group);

  const bandMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#c9a84c'), metalness: 1.0, roughness: 0.06, envMapIntensity: 3.0,
  });
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.055, 24, 100), bandMat);
  group.add(band);

  const mountMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#c9a84c'), metalness: 1.0, roughness: 0.05, envMapIntensity: 2.5,
  });
  const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.10, 0.12, 32), mountMat);
  mount.position.y = 0.45;
  group.add(mount);

  const gemMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e8f0ff'), metalness: 0.0, roughness: 0.0,
    transmission: 0.95, thickness: 0.3, ior: 2.42,
    transparent: true, opacity: 0.92, envMapIntensity: 4.0,
  });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), gemMat);
  gem.position.y = 0.57;
  gem.rotation.y = Math.PI / 4;
  group.add(gem);

  const prongMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#c9a84c'), metalness: 1.0, roughness: 0.08, envMapIntensity: 2.0,
  });
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8), prongMat);
    prong.position.set(Math.cos(angle) * 0.14, 0.51, Math.sin(angle) * 0.14);
    prong.rotation.z =  Math.cos(angle) * 0.16;
    prong.rotation.x = -Math.sin(angle) * 0.16;
    group.add(prong);
  }

  const glowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#a0c8ff'), emissive: new THREE.Color('#a0c8ff'),
    emissiveIntensity: 0.6, transparent: true, opacity: 0.22,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 32), glowMat);
  glow.position.y = 0.57;
  group.add(glow);

  const tweens = new TweenGroup();

  function tweenColor(mat: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial, hex: string) {
    const from = mat.color.clone();
    const to = new THREE.Color(hex);
    const p = { r: from.r, g: from.g, b: from.b };
    new Tween(p, tweens).to({ r: to.r, g: to.g, b: to.b }, 500)
      .easing(Easing.Cubic.InOut)
      .onUpdate(() => mat.color.setRGB(p.r, p.g, p.b))
      .start();
  }

  function tweenCamera(x: number, y: number, z: number) {
    const p = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    new Tween(p, tweens).to({ x, y, z }, 1000)
      .easing(Easing.Cubic.InOut)
      .onUpdate(() => camera.position.set(p.x, p.y, p.z))
      .start();
  }

  const BAND_COLORS = [
    { name: 'Or',          hex: '#c9a84c' },
    { name: 'Argent',      hex: '#b8b8c0' },
    { name: 'Or Rose',     hex: '#c07870' },
    { name: 'Noir Chrome', hex: '#2a2a32' },
  ];
  const GEM_COLORS = [
    { name: 'Diamant', hex: '#e8f0ff', glowHex: '#a0c8ff' },
    { name: 'Rubin',   hex: '#ff4060', glowHex: '#ff2040' },
    { name: 'Smaragd', hex: '#40c080', glowHex: '#20a060' },
    { name: 'Saphir',  hex: '#4080ff', glowHex: '#2060ff' },
  ];

  function buildSwatches(id: string, colors: {name:string;hex:string}[], initHex: string, onPick: (c:{name:string;hex:string})=>void) {
    const el = document.getElementById(id)!;
    colors.forEach(c => {
      const btn = document.createElement('button');
      btn.className = 'color-btn' + (c.hex === initHex ? ' active' : '');
      btn.style.background = c.hex;
      btn.title = c.name;
      btn.addEventListener('click', () => {
        el.querySelectorAll('.color-btn').forEach(s => s.classList.remove('active'));
        btn.classList.add('active');
        onPick(c);
      });
      el.appendChild(btn);
    });
  }

  buildSwatches('ring-band', BAND_COLORS, '#c9a84c', c => {
    tweenColor(bandMat, c.hex);
    tweenColor(mountMat, c.hex);
    tweenColor(prongMat, c.hex);
  });

  buildSwatches('ring-gem', GEM_COLORS, '#e8f0ff', c => {
    tweenColor(gemMat, c.hex);
    glowMat.color.set((c as any).glowHex);
    glowMat.emissive.set((c as any).glowHex);
  });

  const VIEWS: Record<string, [number,number,number]> = {
    front: [0,   0.9, 3.0],
    top:   [0,   3.5, 0.5],
    side:  [3.0, 0.9, 0.0],
  };
  document.querySelectorAll<HTMLElement>('#ring-controls button[data-ring-view]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [x, y, z] = VIEWS[btn.dataset.ringView!];
      tweenCamera(x, y, z);
    });
  });

  let time = 0;

  (function animate() {
    requestAnimationFrame(animate);
    time += 0.007;
    group.position.y = Math.sin(time * 0.9) * 0.03;
    glowMat.emissiveIntensity = 0.5 + Math.sin(time * 2.1) * 0.2;
    gem.rotation.y += 0.006;
    tweens.update();
    controls.update();
    renderer.render(scene, camera);
  })();
}

setupFlakon();
setupRing();
