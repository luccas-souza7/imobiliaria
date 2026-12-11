import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { roomsInfo, pointInPolygon, fmt } from '../plan/house.js';
import { createScene } from './scene.js';
import { createMaterials } from './materials.js';
import { buildHouse, furnitureColliders, shapeFromPoly } from './buildHouse.js';
import { buildFurniture, buildLandscape } from './furniture.js';
import { WalkController } from './walk.js';
import { buildSurroundings } from './surroundings.js';

const HOUSE_CENTER = new THREE.Vector3(8, 0, 2.5);
const ORBIT_DIR = new THREE.Vector3(0.62, 0.62, 0.8).normalize();
const TOUR_ORDER = ['varanda', 'hall', 'jantar', 'estar', 'cozinha', 'gourmet', 'jardim', 'circulacao', 'suite',
  'closet', 'banho-suite', 'quarto2', 'banho-social', 'quarto3', 'lavabo', 'lavanderia', 'garagem'];
const KIND_ORDER = ['Social', 'Íntimo', 'Serviço', 'Externo'];
const TOUR_STEP_MS = 6500;

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const roomById = new Map(roomsInfo.map((r) => [r.id, r]));

export async function createViewer(el) {
  const mobile = matchMedia('(max-width: 860px), (pointer: coarse)').matches;
  const $ = (s) => el.querySelector(s);
  const canvasHost = $('#viewer-canvas');
  const loading = $('#viewer-loading');
  const hintEl = $('#viewer-hint');
  const card = $('#room-card');
  const tourBar = $('#tour-bar');
  const labelsHost = $('#viewer-labels');
  const plan2dHost = $('#viewer-plan2d');
  const joystick = $('#walk-joystick');

  // Deixa o loader aparecer antes do trabalho pesado
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));

  const { renderer, scene, camera, resize, setNight, render: renderFrame, composer, degrade } = createScene(canvasHost, { mobile });
  const M = createMaterials(renderer);
  const house = buildHouse(M);
  house.glassMat = M.glass;
  house.waterMat = M.water;
  house.lampMat = M.lampShade;
  scene.add(house.root);
  const furn = buildFurniture(M);
  scene.add(furn);
  scene.add(buildLandscape(M));
  const sunLight = scene.children.find((o) => o.isDirectionalLight);
  const env = buildSurroundings(M, sunLight.position.clone().sub(sunLight.target.position));
  scene.add(env.group);
  house.cloudMat = M.cloud;
  house.neighborGlass = M.neighborGlass;
  house.streetLampMat = env.lampMat;
  scene.add(house.nightLights);
  house.nightLights.visible = false;
  house.roof.visible = false;

  const furnColliders = furnitureColliders();
  const pickables = [...house.floors, house.water, ...house.root.getObjectByName('entorno').children.filter((o) => o.isMesh && o.geometry.type === 'ShapeGeometry')];

  /* ---------------- Controles ---------------- */
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 4;
  controls.maxDistance = 160;
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.target.copy(HOUSE_CENTER);
  controls.screenSpacePanning = true;
  controls.zoomToCursor = true;

  const walk = new WalkController(camera, renderer.domElement, [...house.colliders, ...furnColliders], {
    joystick,
    onLockChange: (locked) => {
      el.classList.toggle('is-locked', locked);
      if (state.mode === 'walk') hint(locked ? 'W A S D para andar · Shift corre · Esc solta o mouse' : 'Clique na cena para olhar com o mouse', 3500);
    },
  });
  walk.noLock = mobile;

  /* ---------------- Estado ---------------- */
  const state = {
    mode: 'orbit', selected: null, hover: null, night: 0, nightTarget: 0, furniture: true, roof: false,
    plan2d: false, tour: null, tween: null, walkRoom: null,
  };

  /* ---------------- Destaque de cômodo ---------------- */
  const hl = new THREE.Group();
  scene.add(hl);
  const hlCache = new Map();
  function roomHighlight(id) {
    if (!hlCache.has(id)) {
      const r = roomById.get(id);
      const g = new THREE.Group();
      const fill = new THREE.Mesh(shapeFromPoly(r.poly), M.highlight);
      fill.position.y = r.id === 'jardim' ? 0.1 : 0.07;
      fill.renderOrder = 2;
      const hov = new THREE.Mesh(fill.geometry, M.hover);
      hov.position.y = fill.position.y;
      hov.renderOrder = 2;
      const pts = r.poly.map(([x, z]) => new THREE.Vector3(x, fill.position.y + 0.01, z));
      const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), M.outline);
      g.add(fill, line);
      hlCache.set(id, { sel: g, hov });
    }
    return hlCache.get(id);
  }
  function refreshHighlight() {
    hl.clear();
    if (state.mode === 'walk') return;
    if (state.hover && state.hover !== state.selected) hl.add(roomHighlight(state.hover).hov);
    if (state.selected) hl.add(roomHighlight(state.selected).sel);
  }

  /* ---------------- Rótulos ---------------- */
  const labels = roomsInfo.map((r) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'room-tag';
    b.dataset.room = r.id;
    b.innerHTML = `${r.name}${mobile ? '' : `<small>${fmt(r.area, r.area >= 100 ? 0 : 1)} m²</small>`}`;
    b.addEventListener('click', () => selectRoom(r.id));
    labelsHost.appendChild(b);
    const y = r.id === 'jardim' ? 0.4 : 1.1;
    return { el: b, pos: new THREE.Vector3(r.labelAt[0], y, r.labelAt[1]), id: r.id };
  });
  const tmp = new THREE.Vector3();
  // prioridade: selecionado primeiro, depois os cômodos maiores
  const byPriority = [...labels].sort((a, b) => roomById.get(b.id).area - roomById.get(a.id).area);
  const placed = [];
  function updateLabels() {
    if (state.mode === 'walk' || state.plan2d) return;
    const w = canvasHost.clientWidth;
    const h = canvasHost.clientHeight;
    const dist = camera.position.distanceTo(controls.target);
    const far = dist > (mobile ? 55 : 70);
    placed.length = 0;
    const order = state.selected ? [labels.find((l) => l.id === state.selected), ...byPriority.filter((l) => l.id !== state.selected)] : byPriority;
    for (const l of order) {
      tmp.copy(l.pos);
      if (state.roof) tmp.y = 3.4;
      tmp.project(camera);
      const sx = ((tmp.x + 1) / 2) * w;
      const sy = ((1 - tmp.y) / 2) * h;
      if (!l.size) l.size = [l.el.offsetWidth || 90, l.el.offsetHeight || 26];
      const [lw, lh] = l.size;
      const rect = [sx - lw / 2 - 3, sy - lh / 2 - 2, sx + lw / 2 + 3, sy + lh / 2 + 2];
      const inView = tmp.z < 1 && rect[0] > 4 && rect[2] < w - 4 && rect[1] > 4 && rect[3] < h - 4;
      const overlaps = placed.some((p) => rect[0] < p[2] && rect[2] > p[0] && rect[1] < p[3] && rect[3] > p[1]);
      const hide = !inView || (l.id !== state.selected && (far || overlaps));
      l.el.style.opacity = hide ? '0' : '1';
      l.el.style.pointerEvents = hide ? 'none' : '';
      if (!hide) {
        placed.push(rect);
        l.el.style.transform = `translate(-50%, -50%) translate(${sx}px, ${sy}px)`;
      }
    }
  }

  /* ---------------- Lista de cômodos ---------------- */
  const list = $('#room-list-items');
  list.innerHTML = KIND_ORDER.map((kind) => {
    const items = roomsInfo.filter((r) => r.kind === kind);
    if (!items.length) return '';
    return `<li class="group-title">${kind === 'Externo' ? 'Áreas externas' : kind === 'Íntimo' ? 'Área íntima' : kind === 'Serviço' ? 'Serviço' : 'Área social'}</li>`
      + items.map((r) => `<li><button type="button" data-room="${r.id}">${r.name}<span>${fmt(r.area, r.area >= 100 ? 0 : 1)} m²</span></button></li>`).join('');
  }).join('');
  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-room]');
    if (b) selectRoom(b.dataset.room);
  });
  const listToggle = el.querySelector('[data-room-list-toggle]');
  const roomListEl = $('#room-list');
  if (mobile) listToggle.setAttribute('aria-expanded', 'false');
  listToggle.addEventListener('click', () => {
    const open = listToggle.getAttribute('aria-expanded') !== 'true';
    listToggle.setAttribute('aria-expanded', String(open));
    roomListEl.classList.toggle('is-open', open);
    list.hidden = !open;
  });
  if (mobile) list.hidden = true;

  /* ---------------- Cartão ---------------- */
  function showCard(r) {
    if (!r) { card.hidden = true; return; }
    card.querySelector('[data-room-kicker]').textContent = r.kind === 'Externo' ? 'Área externa' : `Área ${r.kind.toLowerCase()}`;
    card.querySelector('[data-room-name]').textContent = r.name;
    card.querySelector('[data-room-area]').textContent = fmt(r.area);
    card.querySelector('[data-room-dims]').textContent = r.dims ? `${fmt(r.dims[0])} × ${fmt(r.dims[1])} m` : '';
    card.querySelector('[data-room-desc]').textContent = r.desc;
    card.querySelector('[data-room-tags]').innerHTML = (r.tags || []).map((t) => `<li>${t}</li>`).join('');
    card.querySelector('[data-room-schedule]').dataset.roomName = r.name;
    card.hidden = false;
  }
  card.querySelector('[data-room-close]').addEventListener('click', () => selectRoom(null));
  card.querySelector('[data-room-walk]').addEventListener('click', () => {
    const id = state.selected;
    stopTour();
    setMode('walk', { room: id });
  });

  /* ---------------- Dicas ---------------- */
  let hintTimer = 0;
  function hint(text, ms = 3200) {
    hintEl.textContent = text;
    hintEl.classList.add('is-visible');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => hintEl.classList.remove('is-visible'), ms);
  }

  /* ---------------- Câmera ---------------- */
  function flyTo({ pos, target, fov = camera.fov }, dur = 1.3) {
    state.tween = {
      t: 0, dur,
      p0: camera.position.clone(), p1: pos.clone(),
      t0: controls.target.clone(), t1: target.clone(),
      f0: camera.fov, f1: fov,
    };
    controls.enabled = false;
  }

  function fitDistance(w, d, fov) {
    const aspect = camera.aspect || 1.6;
    const vf = THREE.MathUtils.degToRad(fov);
    const hf = 2 * Math.atan(Math.tan(vf / 2) * aspect);
    return Math.max(d / 2 / Math.tan(vf / 2), w / 2 / Math.tan(hf / 2));
  }

  function roomView(r) {
    const { x0, z0, x1, z1 } = r.bounds;
    const [cx, cz] = r.center;
    const size = Math.max(x1 - x0, z1 - z0);
    if (state.mode === 'top') {
      const fov = 30;
      const dist = fitDistance((x1 - x0) + 4, (z1 - z0) + 4, fov) + 3;
      return { pos: new THREE.Vector3(cx, dist, cz + 0.01), target: new THREE.Vector3(cx, 0, cz), fov };
    }
    const dist = THREE.MathUtils.clamp(size * 1.35 + 4.5, 7, 34);
    const az = THREE.MathUtils.degToRad(r.id === 'jardim' || r.id === 'gourmet' ? 200 : 28);
    const el2 = THREE.MathUtils.degToRad(r.outdoor ? 42 : 56);
    const target = new THREE.Vector3(cx, 0.4, cz);
    const pos = new THREE.Vector3(
      cx + Math.sin(az) * Math.cos(el2) * dist,
      Math.sin(el2) * dist,
      cz + Math.cos(az) * Math.cos(el2) * dist,
    );
    return { pos, target, fov: 40 };
  }

  function orbitView() {
    const dist = fitDistance(23, 20, 40) * 1.02;
    return { pos: HOUSE_CENTER.clone().addScaledVector(ORBIT_DIR, Math.max(22, dist)), target: HOUSE_CENTER.clone(), fov: 40 };
  }

  function topView() {
    const fov = 30;
    const dist = fitDistance(19, 21, fov);
    return { pos: new THREE.Vector3(8, dist + 2, 5.01), target: new THREE.Vector3(8, 0, 5), fov };
  }

  /* ---------------- Seleção ---------------- */
  function selectRoom(id, { fly = true } = {}) {
    state.selected = id;
    const r = id ? roomById.get(id) : null;
    labels.forEach((l) => l.el.classList.toggle('is-active', l.id === id));
    list.querySelectorAll('[data-room]').forEach((b) => b.classList.toggle('is-active', b.dataset.room === id));
    plan2d?.setActive(id);
    showCard(r);
    refreshHighlight();
    if (!r) return;
    if (state.mode === 'walk') {
      walkTo(r);
      return;
    }
    if (fly && !state.plan2d) flyTo(roomView(r), 1.4);
  }

  function walkTo(r) {
    const [cx, cz] = r.center;
    // olha para o centro da casa a partir do cômodo (ou para a piscina, se externo)
    const look = r.id === 'jardim' ? [11.5, -3] : r.outdoor ? [11, 4] : [cx + 0.01, cz - 3];
    const yaw = Math.atan2(-(look[0] - cx), -(look[1] - cz));
    walk.place(cx, cz, yaw);
  }

  /* ---------------- Modos ---------------- */
  const modeBtns = el.querySelectorAll('[data-mode-btn]');
  function setMode(mode, { room = null, silent = false } = {}) {
    const prev = state.mode;
    state.mode = mode;
    el.dataset.mode = mode;
    modeBtns.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.modeBtn === mode)));
    if (state.plan2d) togglePlan2d(false);

    if (mode === 'walk') {
      stopTour();
      state.tween = null;
      controls.enabled = false;
      house.roof.visible = true;
      walk.enable(true);
      camera.fov = 68;
      camera.updateProjectionMatrix();
      if (room) walkTo(roomById.get(room));
      else walk.place(13, 14.6, 0, -0.04); // calçada em frente à porta
      joystick.hidden = !mobile;
      card.hidden = true;
      refreshHighlight();
      if (!silent) hint(mobile ? 'Use o joystick para andar e arraste para olhar' : 'Clique na cena para olhar · W A S D para andar', 4200);
      return;
    }

    walk.enable(false);
    joystick.hidden = true;
    house.roof.visible = state.roof;
    controls.enableRotate = mode === 'orbit';
    controls.mouseButtons.LEFT = mode === 'top' ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
    controls.touches.ONE = mode === 'top' ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
    controls.maxPolarAngle = mode === 'top' ? 0.001 : Math.PI * 0.47;
    controls.minPolarAngle = 0;
    if (prev === 'walk') {
      // sai do passeio: recoloca o alvo à frente da câmera
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      controls.target.copy(camera.position).addScaledVector(dir, 4);
    }
    if (mode === 'top') {
      house.roof.visible = false;
      flyTo(state.selected ? roomView(roomById.get(state.selected)) : topView(), 1.3);
      if (!silent) hint('Arraste para mover · roda ou pinça para aproximar');
    } else {
      flyTo(state.selected ? roomView(roomById.get(state.selected)) : orbitView(), 1.4);
    }
    refreshHighlight();
    if (state.selected) showCard(roomById.get(state.selected));
  }
  modeBtns.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.modeBtn)));

  /* ---------------- Ferramentas ---------------- */
  const tool = (name) => el.querySelector(`[data-action="${name}"]`);
  tool('daynight').addEventListener('click', () => {
    state.nightTarget = state.nightTarget ? 0 : 1;
    const b = tool('daynight');
    b.setAttribute('aria-pressed', String(!!state.nightTarget));
    b.querySelector('span').textContent = state.nightTarget ? 'Dia' : 'Noite';
  });
  tool('furniture').addEventListener('click', () => {
    state.furniture = !state.furniture;
    furn.visible = state.furniture;
    walk.colliders = state.furniture ? [...house.colliders, ...furnColliders] : house.colliders;
    tool('furniture').setAttribute('aria-pressed', String(state.furniture));
  });
  tool('roof').addEventListener('click', () => {
    state.roof = !state.roof;
    if (state.mode !== 'walk') house.roof.visible = state.roof && state.mode !== 'top';
    if (state.mode === 'top' && state.roof) setMode('orbit', { silent: true });
    tool('roof').setAttribute('aria-pressed', String(state.roof));
  });
  tool('fullscreen').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.().catch(() => {});
  });

  let plan2d = null;
  function togglePlan2d(on = !state.plan2d) {
    state.plan2d = on;
    tool('plan2d').setAttribute('aria-pressed', String(on));
    if (on) {
      stopTour();
      if (state.mode === 'walk') setMode('orbit', { silent: true });
      if (!plan2d) {
        import('./plan2dOverlay.js').then(({ mountPlan2d }) => {
          plan2d = mountPlan2d(plan2dHost, { onRoom: (id) => selectRoom(id, { fly: false }) });
          plan2d.setActive(state.selected);
        });
      }
      plan2dHost.hidden = false;
      hint('Planta baixa 2D · clique em um cômodo');
    } else {
      plan2dHost.hidden = true;
    }
  }
  tool('plan2d').addEventListener('click', () => togglePlan2d());

  /* ---------------- Tour ---------------- */
  const tourIdx = tourBar.querySelector('[data-tour-index]');
  tourBar.querySelector('[data-tour-total]').textContent = String(TOUR_ORDER.length).padStart(2, '0');
  const pauseBtn = tourBar.querySelector('[data-tour="pause"]');
  function tourGo(i) {
    if (!state.tour) return;
    state.tour.i = (i + TOUR_ORDER.length) % TOUR_ORDER.length;
    state.tour.elapsed = 0;
    tourIdx.textContent = String(state.tour.i + 1).padStart(2, '0');
    selectRoom(TOUR_ORDER[state.tour.i]);
  }
  function startTour() {
    if (state.plan2d) togglePlan2d(false);
    if (state.mode !== 'orbit') setMode('orbit', { silent: true });
    state.tour = { i: 0, elapsed: 0, playing: true };
    tourBar.hidden = false;
    tool('tour').setAttribute('aria-pressed', 'true');
    pauseBtn.textContent = '❚❚';
    pauseBtn.setAttribute('aria-label', 'Pausar tour');
    tourGo(0);
  }
  function stopTour() {
    if (!state.tour) return;
    state.tour = null;
    tourBar.hidden = true;
    tool('tour').setAttribute('aria-pressed', 'false');
  }
  tool('tour').addEventListener('click', () => (state.tour ? stopTour() : startTour()));
  tourBar.addEventListener('click', (e) => {
    const a = e.target.closest('[data-tour]')?.dataset.tour;
    if (!a || !state.tour) return;
    if (a === 'next') tourGo(state.tour.i + 1);
    if (a === 'prev') tourGo(state.tour.i - 1);
    if (a === 'stop') stopTour();
    if (a === 'pause') {
      state.tour.playing = !state.tour.playing;
      pauseBtn.textContent = state.tour.playing ? '❚❚' : '▶';
      pauseBtn.setAttribute('aria-label', state.tour.playing ? 'Pausar tour' : 'Continuar tour');
    }
  });
  window.addEventListener('keydown', (e) => {
    if (!state.tour) return;
    if (e.key === 'ArrowRight') { tourGo(state.tour.i + 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { tourGo(state.tour.i - 1); e.preventDefault(); }
    if (e.key === 'Escape') stopTour();
  });

  /* ---------------- Hover e clique na cena ---------------- */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let down = null;
  let pendingHover = null;
  function roomAt(clientX, clientY) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    if (!hit) return null;
    const { x, z } = hit.point;
    const room = roomsInfo.find((rm) => rm.id !== 'jardim' && pointInPolygon(x, z, rm.poly))
      || (pointInPolygon(x, z, roomById.get('jardim').poly) ? roomById.get('jardim') : null);
    return room?.id || null;
  }
  renderer.domElement.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY, t: performance.now() };
    if (state.tween && state.mode !== 'walk') { state.tween = null; controls.enabled = true; }
    if (state.tour && state.mode !== 'walk') state.tour.elapsed = -4000; // dá um respiro ao usuário
  });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!down || state.mode === 'walk') return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    if (moved < 6 && performance.now() - down.t < 600) {
      const id = roomAt(e.clientX, e.clientY);
      if (state.tour) stopTour();
      selectRoom(id);
    }
    down = null;
  });
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (state.mode === 'walk' || e.pointerType !== 'mouse' || e.buttons) return;
    pendingHover = [e.clientX, e.clientY];
  });
  renderer.domElement.addEventListener('pointerleave', () => {
    state.hover = null;
    el.classList.remove('is-hovering-room');
    refreshHighlight();
  });

  /* ---------------- Laço de renderização ---------------- */
  const clock = new THREE.Clock();
  let running = false;
  let walkCheck = 0;
  let viewOffset = 0;
  let viewOffsetY = 0;
  // qualidade adaptativa: média móvel do tempo de quadro
  let slowTime = 0;
  let perfWarm = 0;
  function tick() {
    const raw = clock.getDelta();
    const dt = Math.min(raw, 0.05);
    perfWarm += raw;
    if (raw > 0.25) perfWarm = 0; // pausa (aba em segundo plano): não conta
    if (perfWarm > 3 && !document.hidden) {
      slowTime = raw > 1 / 28 ? slowTime + raw : Math.max(0, slowTime - raw * 0.5);
      if (slowTime > 2.5) { slowTime = 0; perfWarm = 0; const what = degrade(); if (what) console.info('[3D] qualidade reduzida:', what); }
    }

    if (pendingHover) {
      const id = roomAt(...pendingHover);
      pendingHover = null;
      if (id !== state.hover) {
        state.hover = id;
        el.classList.toggle('is-hovering-room', !!id);
        refreshHighlight();
      }
    }

    if (state.tween) {
      const tw = state.tween;
      tw.t += dt / tw.dur;
      const k = ease(Math.min(1, tw.t));
      camera.position.lerpVectors(tw.p0, tw.p1, k);
      controls.target.lerpVectors(tw.t0, tw.t1, k);
      camera.fov = THREE.MathUtils.lerp(tw.f0, tw.f1, k);
      camera.updateProjectionMatrix();
      camera.lookAt(controls.target);
      if (tw.t >= 1) {
        state.tween = null;
        controls.enabled = state.mode !== 'walk';
      }
    } else if (state.mode !== 'walk') {
      controls.update();
    }

    if (state.mode === 'walk') {
      walk.update(dt);
      walkCheck += dt;
      if (walkCheck > 0.3) {
        walkCheck = 0;
        const { x, z } = camera.position;
        const r = roomsInfo.find((rm) => rm.id !== 'jardim' && pointInPolygon(x, z, rm.poly))
          || (pointInPolygon(x, z, roomById.get('jardim').poly) ? roomById.get('jardim') : null);
        if (r && r.id !== state.walkRoom) {
          state.walkRoom = r.id;
          hint(`${r.name} · ${fmt(r.area)} m²`, 2600);
        }
      }
    }

    if (state.tour && state.tour.playing && !state.tween) {
      state.tour.elapsed += dt * 1000;
      if (state.tour.elapsed > TOUR_STEP_MS) tourGo(state.tour.i + 1);
    }

    if (Math.abs(state.night - state.nightTarget) > 0.001) {
      state.night += Math.sign(state.nightTarget - state.night) * Math.min(Math.abs(state.nightTarget - state.night), dt / 1.2);
      setNight(state.night, house);
    }

    env.update(dt);
    M.textures.water.offset.x += dt * 0.02;
    M.textures.water.offset.y += dt * 0.013;

    // desloca a imagem quando o cartão cobre parte do visor:
    // para a esquerda no desktop (cartão à direita) e para cima no celular (cartão embaixo)
    const w = canvasHost.clientWidth;
    const h = canvasHost.clientHeight;
    const cardOn = !card.hidden && state.mode !== 'walk' && !state.plan2d;
    const wantX = cardOn && !mobile ? (card.offsetWidth + 32) / 2 : 0;
    const wantY = cardOn && mobile ? Math.min(h * 0.32, card.offsetHeight * 0.55) : 0;
    viewOffset += (wantX - viewOffset) * Math.min(1, dt * 6);
    viewOffsetY += (wantY - viewOffsetY) * Math.min(1, dt * 6);
    if (Math.abs(viewOffset) > 0.5 || Math.abs(viewOffsetY) > 0.5) camera.setViewOffset(w, h, viewOffset, viewOffsetY, w, h);
    else if (camera.view?.enabled) camera.clearViewOffset();

    updateLabels();
    renderFrame();
  }

  function setRunning(on) {
    if (on === running) return;
    running = on;
    if (on) clock.getDelta();
    renderer.setAnimationLoop(on ? tick : null);
  }
  const vis = new IntersectionObserver((entries) => setRunning(entries[0].isIntersecting && !document.hidden), { threshold: 0.01 });
  vis.observe(el);
  document.addEventListener('visibilitychange', () => setRunning(!document.hidden && el.getBoundingClientRect().bottom > 0));

  const ro = new ResizeObserver(() => resize());
  ro.observe(canvasHost);

  /* ---------------- Abertura ---------------- */
  setNight(0, house);
  camera.position.set(-10, 45, 60);
  controls.target.copy(HOUSE_CENTER);
  camera.lookAt(HOUSE_CENTER);
  renderer.compile(scene, camera);
  setRunning(true);
  loading.classList.add('is-done');
  flyTo(orbitView(), 2.4);
  setTimeout(() => hint(mobile ? 'Toque em um cômodo para ver os detalhes' : 'Arraste para girar · clique em um cômodo'), 1800);

  // API para capturas da galeria e testes
  const api = {
    selectRoom, setMode, startTour, stopTour,
    setNight: (on) => { state.nightTarget = on ? 1 : 0; state.night = state.nightTarget; setNight(state.night, house); },
    setView: (pos, target, fov = 40) => {
      state.tween = null;
      camera.position.set(...pos);
      controls.target.set(...target);
      camera.fov = fov;
      camera.updateProjectionMatrix();
      camera.lookAt(controls.target);
    },
    setRoof: (on) => { house.roof.visible = on; },
    setLabels: (on) => el.classList.toggle('labels-off', !on),
    capture: (w = 1600, h = 1000, quality = 0.86) => {
      const prev = renderer.getPixelRatio();
      const size = renderer.getSize(new THREE.Vector2());
      camera.clearViewOffset();
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
      composer.setPixelRatio(1);
      composer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderFrame();
      const url = renderer.domElement.toDataURL('image/jpeg', quality);
      renderer.setPixelRatio(prev);
      renderer.setSize(size.x, size.y, false);
      resize();
      return url;
    },
    state,
    camera,
    controls,
    renderer,
  };
  window.__casa = api;
  return api;
}
