import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const SKY = {
  day: { top: new THREE.Color(0x5f9fdc), bottom: new THREE.Color(0xdfe9ef), fog: new THREE.Color(0xd9e3e6) },
  night: { top: new THREE.Color(0x0b1424), bottom: new THREE.Color(0x2a3850), fog: new THREE.Color(0x1a2333) },
};

export function createScene(container, { mobile }) {
  const renderer = new THREE.WebGLRenderer({ antialias: !mobile || devicePixelRatio < 2, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(SKY.day.fog.clone(), 110, 420);

  // Céu em gradiente
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { top: { value: SKY.day.top.clone() }, bottom: { value: SKY.day.bottom.clone() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: [
      'uniform vec3 top;',
      'uniform vec3 bottom;',
      'varying vec3 vP;',
      'void main() {',
      '  float h = clamp(vP.y * 1.4 + 0.15, 0.0, 1.0);',
      '  gl_FragColor = vec4(mix(bottom, top, pow(h, 0.8)), 1.0);',
      '  #include <colorspace_fragment>',
      '}',
    ].join(String.fromCharCode(10)),
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(520, 32, 16), skyMat);
  scene.add(sky);

  // Ambiente para reflexos suaves
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.55;

  const hemi = new THREE.HemisphereLight(0xe4eef8, 0x8f8571, 1.25);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
  sun.position.set(-14, 26, 16);
  sun.target.position.set(8, 0, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  const sc = sun.shadow.camera;
  sc.left = -22; sc.right = 22; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 80;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.08, 1200);
  camera.position.set(26, 24, 30);

  function resize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();

  /** Alterna dia (0) ↔ noite (1) com interpolação. */
  function setNight(k, house) {
    skyMat.uniforms.top.value.copy(SKY.day.top).lerp(SKY.night.top, k);
    skyMat.uniforms.bottom.value.copy(SKY.day.bottom).lerp(SKY.night.bottom, k);
    scene.fog.color.copy(SKY.day.fog).lerp(SKY.night.fog, k);
    sun.intensity = THREE.MathUtils.lerp(2.6, 0.25, k);
    sun.color.setHex(k > 0.5 ? 0x9fb4e0 : 0xfff1dc);
    hemi.intensity = THREE.MathUtils.lerp(1.25, 0.16, k);
    scene.environmentIntensity = THREE.MathUtils.lerp(0.55, 0.08, k);
    renderer.toneMappingExposure = THREE.MathUtils.lerp(1.0, 1.25, k);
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
      if (house.cloudMat) {
        house.cloudMat.emissiveIntensity = THREE.MathUtils.lerp(0.35, 0.02, k);
        house.cloudMat.opacity = THREE.MathUtils.lerp(0.96, 0.35, k);
      }
      if (house.neighborGlass) {
        house.neighborGlass.emissive.setHex(0xffb35c);
        house.neighborGlass.emissiveIntensity = 0.9 * k;
      }
      if (house.sunSprite) house.sunSprite.material.opacity = 1 - k;
    }
  }

  return { renderer, scene, camera, sun, hemi, resize, setNight };
}
