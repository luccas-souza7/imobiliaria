import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/*
 * Cena, céu, luz e pós-processamento.
 *
 * Céu: gradiente com faixa de horizonte e halo do sol calculados no shader.
 * O mapa de ambiente (reflexos em vidros, água e metais) é gerado a partir
 * do próprio céu, então muda junto com o dia e a noite.
 * Desktop: oclusão de ambiente (GTAO) e brilho (bloom) à noite.
 */

const SKY = {
  day: { top: new THREE.Color(0x3f86d1), horizon: new THREE.Color(0xd5e4ee), ground: new THREE.Color(0xc9d3cf), fog: new THREE.Color(0xc9d8e2), sun: new THREE.Color(0xfff3d6) },
  night: { top: new THREE.Color(0x050b16), horizon: new THREE.Color(0x1c2a44), ground: new THREE.Color(0x111827), fog: new THREE.Color(0x141c2b), sun: new THREE.Color(0x8fa6d8) },
};
const SUN_POS = new THREE.Vector3(-34, 58, 40);

function makeSkyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: SKY.day.top.clone() },
      horizon: { value: SKY.day.horizon.clone() },
      ground: { value: SKY.day.ground.clone() },
      sunColor: { value: SKY.day.sun.clone() },
      sunDir: { value: SUN_POS.clone().normalize() },
      sunAmount: { value: 1 },
    },
    vertexShader: [
      'varying vec3 vDir;',
      'void main() {',
      '  vDir = normalize(position);',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 top;',
      'uniform vec3 horizon;',
      'uniform vec3 ground;',
      'uniform vec3 sunColor;',
      'uniform vec3 sunDir;',
      'uniform float sunAmount;',
      'varying vec3 vDir;',
      'void main() {',
      '  vec3 d = normalize(vDir);',
      '  float h = d.y;',
      '  vec3 col = h > 0.0 ? mix(horizon, top, pow(clamp(h, 0.0, 1.0), 0.55)) : mix(horizon, ground, clamp(-h * 6.0, 0.0, 1.0));',
      '  float s = max(dot(d, normalize(sunDir)), 0.0);',
      '  col += sunColor * (pow(s, 900.0) * 6.0 + pow(s, 60.0) * 0.35 + pow(s, 6.0) * 0.12) * sunAmount;',
      '  gl_FragColor = vec4(col, 1.0);',
      '  #include <tonemapping_fragment>',
      '  #include <colorspace_fragment>',
      '}',
    ].join('\n'),
  });
}

export function createScene(container, { mobile }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(SKY.day.fog.clone(), 260, 1300);

  const skyMat = makeSkyMaterial();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1800, 48, 24), skyMat);
  sky.frustumCulled = false;
  scene.add(sky);

  // Estrelas (só à noite)
  const starGeo = new THREE.BufferGeometry();
  const starPos = [];
  for (let i = 0; i < 1400; i++) {
    const u = Math.random() * 2 - 1;
    const t = Math.random() * Math.PI * 2;
    const y = Math.abs(u) * 0.95 + 0.05;
    const rxy = Math.sqrt(1 - y * y);
    starPos.push(Math.cos(t) * rxy * 1600, y * 1600, Math.sin(t) * rxy * 1600);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  scene.add(stars);

  // Mapa de ambiente gerado a partir do céu
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat);
  envScene.add(envSky);
  const groundDisc = new THREE.Mesh(new THREE.CircleGeometry(48, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x6d7a55 }));
  groundDisc.position.y = -2;
  envScene.add(groundDisc);
  let envRT = null;
  function updateEnvironment() {
    if (envRT) envRT.dispose();
    envRT = pmrem.fromScene(envScene, 0.02);
    scene.environment = envRT.texture;
  }
  updateEnvironment();
  scene.environmentIntensity = 0.7;

  const hemi = new THREE.HemisphereLight(0xdce9f6, 0x8a8068, 1.05);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff1dc, 2.8);
  sun.position.copy(SUN_POS).add(new THREE.Vector3(8, 0, 2));
  sun.target.position.set(8, 0, 2);
  sun.castShadow = true;
  const smap = mobile ? 2048 : 4096;
  sun.shadow.mapSize.set(smap, smap);
  const sc = sun.shadow.camera;
  sc.left = -62; sc.right = 62; sc.top = 62; sc.bottom = -62; sc.near = 10; sc.far = 190;
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 4000);
  camera.position.set(26, 24, 30);

  /* ---------- Pós-processamento ---------- */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  let gtao = null;
  if (!mobile) {
    gtao = new GTAOPass(scene, camera, 1, 1);
    gtao.output = GTAOPass.OUTPUT.Default;
    gtao.blendIntensity = 0.85;
    gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.4, thickness: 1.5, scale: 1, samples: 12 });
    gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    composer.addPass(gtao);
  }
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.0, 0.5, 0.82);
  bloom.enabled = false;
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  function resize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();

  function render() {
    composer.render();
  }

  /** Alterna dia (0) ↔ noite (1) com interpolação. */
  let envK = -1;
  function setNight(k, house) {
    const u = skyMat.uniforms;
    u.top.value.copy(SKY.day.top).lerp(SKY.night.top, k);
    u.horizon.value.copy(SKY.day.horizon).lerp(SKY.night.horizon, k);
    u.ground.value.copy(SKY.day.ground).lerp(SKY.night.ground, k);
    u.sunColor.value.copy(SKY.day.sun).lerp(SKY.night.sun, k);
    u.sunAmount.value = 1 - k * 0.85;
    stars.material.opacity = Math.max(0, k * 1.2 - 0.2);
    scene.fog.color.copy(SKY.day.fog).lerp(SKY.night.fog, k);
    sun.intensity = THREE.MathUtils.lerp(2.8, 0.22, k);
    sun.color.setHex(k > 0.5 ? 0x9fb4e0 : 0xfff1dc);
    hemi.intensity = THREE.MathUtils.lerp(1.05, 0.14, k);
    scene.environmentIntensity = THREE.MathUtils.lerp(0.7, 0.12, k);
    renderer.toneMappingExposure = THREE.MathUtils.lerp(1.0, 1.2, k);
    bloom.enabled = k > 0.05;
    bloom.strength = 0.85 * k;
    if (gtao) gtao.blendIntensity = THREE.MathUtils.lerp(0.85, 0.4, k);
    // regenera os reflexos em poucos passos para não pesar durante a transição
    const step = Math.round(k * 4) / 4;
    if (step !== envK) { envK = step; updateEnvironment(); }
    if (house) {
      house.nightLights.visible = k > 0.02;
      house.nightLights.children.forEach((l) => {
        if (l.userData.base === undefined) l.userData.base = l === house.poolLight ? 6 : l.intensity;
        l.intensity = l.userData.base * k;
      });
      house.poolLight.intensity = 6 * k;
      house.glassMat.emissive.setHex(0xffb860);
      house.glassMat.emissiveIntensity = 0.55 * k;
      house.glassMat.opacity = 0.22 + 0.25 * k;
      house.waterMat.emissive.setHex(k > 0.5 ? 0x1a8fd0 : 0x0a3d52);
      house.waterMat.emissiveIntensity = 0.25 + 0.9 * k;
      house.bollardMat.emissiveIntensity = 2.5 * k;
      house.lampMat.emissiveIntensity = 1.6 * k;
      if (house.streetLampMat) house.streetLampMat.emissiveIntensity = 3 * k;
      if (house.cloudMat) {
        house.cloudMat.emissiveIntensity = THREE.MathUtils.lerp(0.35, 0.02, k);
        house.cloudMat.opacity = THREE.MathUtils.lerp(0.96, 0.3, k);
      }
      if (house.neighborGlass) {
        house.neighborGlass.emissive.setHex(0xffb35c);
        house.neighborGlass.emissiveIntensity = 0.9 * k;
      }
    }
  }

  /** Reduz a qualidade se o aparelho não acompanhar (chamado pelo laço). */
  let degraded = 0;
  function degrade() {
    degraded++;
    if (degraded === 1 && gtao) { gtao.enabled = false; return 'sem oclusão de ambiente'; }
    if (degraded <= 2) {
      renderer.setPixelRatio(1);
      resize();
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      return 'resolução 1x';
    }
    return null;
  }

  return { renderer, scene, camera, sun, hemi, resize, setNight, render, composer, degrade };
}
