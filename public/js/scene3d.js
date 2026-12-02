// 3D-вид комнаты на чистом WebGL: обзор снаружи и прогулка по комнате от первого лица.
import { furnitureBoxes, roomBoxes } from './furniture3d.js';
import { rectOf, findPlace } from './geometry.js';

// ---------- матрицы 4×4 (по столбцам, как в WebGL) ----------

function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2);
  const nf = 1 / (near - far);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => {
  const len = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / len, a[1] / len, a[2] / len];
};

function lookAt(eye, center, up) {
  const z = norm(sub(eye, center));
  const x = norm(cross(up, z));
  const y = cross(z, x);
  return [
    x[0], y[0], z[0], 0,
    x[1], y[1], z[1], 0,
    x[2], y[2], z[2], 0,
    -dot(x, eye), -dot(y, eye), -dot(z, eye), 1,
  ];
}

function multiply(a, b) {
  const out = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      out[c * 4 + r] = s;
    }
  }
  return out;
}

// ---------- шейдеры ----------

const VERT = `
attribute vec3 aPos;
attribute vec3 aNormal;
attribute vec3 aColor;
uniform mat4 uViewProj;
varying vec3 vNormal;
varying vec3 vColor;
varying vec3 vWorld;
void main() {
  vNormal = aNormal;
  vColor = aColor;
  vWorld = aPos;
  gl_Position = uViewProj * vec4(aPos, 1.0);
}`;

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vNormal;
varying vec3 vColor;
varying vec3 vWorld;
uniform vec3 uRoom;
void main() {
  vec3 n = normalize(vNormal);
  vec3 l1 = normalize(vec3(0.45, 1.0, 0.3));
  vec3 l2 = normalize(vec3(-0.5, 0.4, -0.7));
  float light = 0.56 + 0.12 * n.y + 0.3 * max(dot(n, l1), 0.0) + 0.15 * max(dot(n, l2), 0.0);
  vec3 c = vColor * max(light, 0.66);
  // сетка на полу: тонкие линии каждые 50 см
  if (n.y > 0.9 && abs(vWorld.y) < 0.5 && vWorld.x > 0.0 && vWorld.z > 0.0 && vWorld.x < uRoom.x && vWorld.z < uRoom.z) {
    vec2 g = abs(fract(vWorld.xz / 50.0 + 0.5) - 0.5) * 50.0;
    float line = 1.0 - smoothstep(0.4, 1.2, min(g.x, g.y));
    c = mix(c, c * 0.82, line);
  }
  gl_FragColor = vec4(c, 1.0);
}`;

function compile(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
  return sh;
}

// 6 граней × 2 треугольника; на вершину: позиция, нормаль, цвет
function pushBox(out, b) {
  const { x0, y0, z0, x1, y1, z1 } = b;
  const [r, g, bl] = b.color;
  const quad = (p0, p1, p2, p3, n) => {
    for (const p of [p0, p1, p2, p0, p2, p3]) out.push(p[0], p[1], p[2], n[0], n[1], n[2], r, g, bl);
  };
  quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
  quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
  quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]);
  quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
  quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
  quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
}

// ---------- сцена ----------

const PLAYER_R = 25;      // радиус «человека», см
const WALK_SPEED = 140;   // см/с
const RUN_SPEED = 320;
const MOUSE_SENS = 0.0025;
const WALK_FOV = (70 * Math.PI) / 180;
const ORBIT_FOV = (50 * Math.PI) / 180;

// Уровень глаз по росту: глаза примерно на 6–7 % ниже макушки.
export function eyeLevel(height, roomHeight) {
  return Math.max(20, Math.min(Math.round(height * 0.935), roomHeight - 8));
}

// Начальный наклон взгляда: смотрим на точку на высоте ~90 см (уровень стола)
// у дальней стены. Чем выше человек и ближе стена, тем сильнее взгляд вниз.
export function gazePitch(eye, distance) {
  return Math.max(-0.45, Math.min(0, -Math.atan2(eye - 90, Math.max(distance, 50))));
}

// Пересечение луча с коробкой (метод плит). Возвращает расстояние или null.
function rayBox(o, d, b) {
  let tmin = 0;
  let tmax = Infinity;
  for (const [oi, di, lo, hi] of [[o[0], d[0], b.x0, b.x1], [o[1], d[1], b.y0, b.y1], [o[2], d[2], b.z0, b.z1]]) {
    if (Math.abs(di) < 1e-9) {
      if (oi < lo || oi > hi) return null;
    } else {
      let t1 = (lo - oi) / di;
      let t2 = (hi - oi) / di;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }
  }
  return tmin;
}

export function createScene3D({
  root, canvas, prompt, help, crosshair, buttons, heightInput, t,
  getData, onSelect, onRotate, onClose, notify,
}) {
  const gl = canvas.getContext('webgl', { antialias: true });
  if (!gl) return null;

  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  const loc = {
    pos: gl.getAttribLocation(prog, 'aPos'),
    normal: gl.getAttribLocation(prog, 'aNormal'),
    color: gl.getAttribLocation(prog, 'aColor'),
    viewProj: gl.getUniformLocation(prog, 'uViewProj'),
    room: gl.getUniformLocation(prog, 'uRoom'),
  };
  const buffer = gl.createBuffer();

  let data = null;      // { room, items, badIds, selectedId, viewerHeight }
  let room = null;
  let obstacles = [];   // прямоугольники мебели на полу (для столкновений)
  let ranges = {};      // name → { first, count }
  let mode = 'overview';
  let running = false;
  let lastTime = 0;
  let cam = null;       // базис камеры последнего кадра — для выбора предмета лучом
  const keys = new Set();
  const orbit = { yaw: 0.65, pitch: 0.8, dist: 800 };
  const walker = { x: 0, z: 0, eye: 160, yaw: 0, pitch: 0, ghost: false };
  let dragLook = null;  // перетаскивание мышью (обзор или запасной вариант без захвата курсора)

  function load() {
    data = getData();
    room = { ...data.room };
    obstacles = data.items.map(rectOf);
    const out = [];
    const add = (name, boxes) => {
      const first = out.length / 9;
      boxes.forEach((b) => pushBox(out, b));
      ranges[name] = { first, count: out.length / 9 - first };
    };
    ranges = {};
    const rb = roomBoxes(room);
    const furniture = data.items.flatMap((it) => furnitureBoxes(it, {
      bad: data.badIds.has(it.id),
      selected: it.id === data.selectedId,
    }));
    add('static', [...rb.floor, ...furniture]);
    for (const side of Object.keys(rb.walls)) add(`wall-${side}`, rb.walls[side]);
    add('ceiling', rb.ceiling);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
    walker.eye = eyeLevel(data.viewerHeight, room.height);
    buttons.rotate.disabled = data.selectedId === null || data.selectedId === undefined;
  }

  // ---------- столкновения при ходьбе ----------

  function hitsFurniture(x, z) {
    return obstacles.some((r) => {
      const cx = Math.max(r.x, Math.min(x, r.x + r.w));
      const cz = Math.max(r.y, Math.min(z, r.y + r.l));
      return Math.hypot(x - cx, z - cz) < PLAYER_R;
    });
  }

  function canStand(x, z) {
    if (x < PLAYER_R || z < PLAYER_R || x > room.width - PLAYER_R || z > room.length - PLAYER_R) return false;
    return walker.ghost || !hitsFurniture(x, z);
  }

  function step(dt) {
    let fwd = 0;
    let side = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) fwd += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) fwd -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) side += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) side -= 1;
    if (!fwd && !side) return;
    const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? RUN_SPEED : WALK_SPEED) * dt;
    const len = Math.hypot(fwd, side);
    const sy = Math.sin(walker.yaw);
    const cy = Math.cos(walker.yaw);
    // вперёд = (sin yaw, cos yaw), вправо = (−cos yaw, sin yaw)
    const dx = ((fwd * sy - side * cy) / len) * speed;
    const dz = ((fwd * cy + side * sy) / len) * speed;
    // по осям отдельно — так можно скользить вдоль стены
    if (canStand(walker.x + dx, walker.z)) walker.x += dx;
    if (canStand(walker.x, walker.z + dz)) walker.z += dz;
    if (walker.ghost && !hitsFurniture(walker.x, walker.z)) walker.ghost = false;
  }

  // ---------- кадр ----------

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    return canvas.width / Math.max(1, canvas.height);
  }

  function draw() {
    const aspect = resize();
    const W = room.width;
    const L = room.length;
    const H = room.height;
    let eye;
    let target;
    let fov;
    if (mode === 'walk') {
      eye = [walker.x, walker.eye, walker.z];
      const cp = Math.cos(walker.pitch);
      target = [eye[0] + cp * Math.sin(walker.yaw), eye[1] + Math.sin(walker.pitch), eye[2] + cp * Math.cos(walker.yaw)];
      fov = WALK_FOV;
    } else {
      target = [W / 2, H * 0.25, L / 2];
      const cp = Math.cos(orbit.pitch);
      eye = [
        target[0] + orbit.dist * cp * Math.sin(orbit.yaw),
        target[1] + orbit.dist * Math.sin(orbit.pitch),
        target[2] + orbit.dist * cp * Math.cos(orbit.yaw),
      ];
      fov = ORBIT_FOV;
    }
    const view = lookAt(eye, target, [0, 1, 0]);
    const proj = perspective(fov, aspect, mode === 'walk' ? 5 : 10, mode === 'walk' ? 20000 : orbit.dist * 4 + 20000);
    const f = norm(sub(target, eye));
    const r = norm(cross(f, [0, 1, 0]));
    cam = { eye, f, r, u: cross(r, f), tan: Math.tan(fov / 2), aspect };

    gl.clearColor(0.87, 0.9, 0.94, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(prog);
    gl.uniformMatrix4fv(loc.viewProj, false, new Float32Array(multiply(proj, view)));
    gl.uniform3f(loc.room, W, H, L);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const stride = 9 * 4;
    gl.enableVertexAttribArray(loc.pos);
    gl.vertexAttribPointer(loc.pos, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(loc.normal);
    gl.vertexAttribPointer(loc.normal, 3, gl.FLOAT, false, stride, 12);
    gl.enableVertexAttribArray(loc.color);
    gl.vertexAttribPointer(loc.color, 3, gl.FLOAT, false, stride, 24);

    const drawRange = (name) => {
      const rg = ranges[name];
      if (rg && rg.count) gl.drawArrays(gl.TRIANGLES, rg.first, rg.count);
    };
    drawRange('static');
    // в обзоре прячем стены, которые стоят между камерой и комнатой, и потолок
    const outside = {
      left: eye[0] < 0, right: eye[0] > W, top: eye[2] < 0, bottom: eye[2] > L,
    };
    for (const side of ['left', 'right', 'top', 'bottom']) {
      if (mode === 'walk' || !outside[side]) drawRange(`wall-${side}`);
    }
    if (mode === 'walk') drawRange('ceiling');
  }

  function frame(time) {
    if (!running) return;
    const dt = Math.min(0.05, (time - (lastTime || time)) / 1000);
    lastTime = time;
    if (mode === 'walk') step(dt);
    draw();
    requestAnimationFrame(frame);
  }

  // ---------- выбор предмета лучом ----------

  // ndcX, ndcY — координаты на экране от −1 до 1 (0, 0 — центр, прицел)
  function pick(ndcX, ndcY) {
    if (!cam) return null;
    const { eye, f, r, u } = cam;
    const sx = ndcX * cam.tan * cam.aspect;
    const sy = ndcY * cam.tan;
    const d = norm([f[0] + r[0] * sx + u[0] * sy, f[1] + r[1] * sx + u[1] * sy, f[2] + r[2] * sx + u[2] * sy]);
    let best = null;
    let bestT = Infinity;
    for (const it of data.items) {
      const rc = rectOf(it);
      const hit = rayBox(eye, d, { x0: rc.x, x1: rc.x + rc.w, y0: 0, y1: it.h, z0: rc.y, z1: rc.y + rc.l });
      if (hit !== null && hit < bestT) {
        bestT = hit;
        best = it.id;
      }
    }
    return best;
  }

  function pickAtPointer(evt) {
    const b = canvas.getBoundingClientRect();
    return pick(((evt.clientX - b.left) / b.width) * 2 - 1, 1 - ((evt.clientY - b.top) / b.height) * 2);
  }

  function rotateTarget() {
    // в прогулке с захваченной мышью крутим то, на что смотрит прицел
    const aimed = mode === 'walk' && (locked() || lockFailed) ? pick(0, 0) : null;
    const id = aimed ?? data.selectedId;
    if (id === null || id === undefined) {
      notify('info', t('pickFirst'));
      return;
    }
    onRotate(id);
  }

  // ---------- режимы и интерфейс ----------

  const locked = () => document.pointerLockElement === canvas;
  // Захват курсора; если браузер его не даёт — смотрим перетаскиванием мыши.
  let lockFailed = !canvas.requestPointerLock;
  function lockPointer() {
    if (lockFailed || locked()) return;
    try {
      const p = canvas.requestPointerLock();
      if (p && p.catch) p.catch(() => { lockFailed = true; updateUi(); });
    } catch {
      lockFailed = true;
    }
  }
  document.addEventListener('pointerlockerror', () => {
    lockFailed = true;
    updateUi();
  });

  function updateUi() {
    buttons.overview.classList.toggle('active', mode === 'overview');
    buttons.walk.classList.toggle('active', mode === 'walk');
    help.textContent = mode === 'walk' ? t('help3dWalk') : t('help3dOverview');
    prompt.hidden = !(mode === 'walk' && !locked() && !lockFailed);
    crosshair.hidden = mode !== 'walk';
  }

  function tallWarning() {
    if (data.viewerHeight > room.height) {
      notify('error', t('tooTall', { h: data.viewerHeight, room: room.height }));
    }
  }

  function setMode(next) {
    mode = next;
    if (mode === 'walk') {
      // встаём в свободное место, ближайшее к центру комнаты
      const spot = { id: '__player', w: 60, l: 60, h: 0, rot: 0, x: Math.round(room.width / 2 - 30), y: Math.round(room.length / 2 - 30) };
      const place = findPlace(spot, room, obstacles.map((rc, i) => ({ id: i, w: rc.w, l: rc.l, h: 0, x: rc.x, y: rc.y, rot: 0 })));
      walker.x = place ? place.x + 30 : room.width / 2;
      walker.z = place ? place.y + 30 : room.length / 2;
      walker.x = Math.min(Math.max(walker.x, PLAYER_R), room.width - PLAYER_R);
      walker.z = Math.min(Math.max(walker.z, PLAYER_R), room.length - PLAYER_R);
      walker.ghost = hitsFurniture(walker.x, walker.z); // места нет — проходим сквозь мебель, пока не выйдем
      walker.eye = eyeLevel(data.viewerHeight, room.height);
      // смотрим в сторону дальней от нас части комнаты
      const farZ = walker.z < room.length / 2 ? room.length : 0;
      walker.yaw = Math.atan2(room.width / 2 - walker.x, farZ - walker.z);
      walker.gazeDist = Math.hypot(room.width / 2 - walker.x, farZ - walker.z);
      walker.pitch = gazePitch(walker.eye, walker.gazeDist);
      tallWarning();
      lockPointer();
    } else if (locked()) {
      document.exitPointerLock();
    }
    keys.clear();
    updateUi();
  }

  canvas.addEventListener('pointerdown', (evt) => {
    if (mode === 'walk' && locked()) {
      onSelect(pick(0, 0));
      return;
    }
    if (mode === 'walk' && !lockFailed) {
      lockPointer();
      return;
    }
    dragLook = { x: evt.clientX, y: evt.clientY, id: evt.pointerId, moved: 0 };
    try { canvas.setPointerCapture(evt.pointerId); } catch { /* перетаскивание работает и без захвата */ }
    updateUi();
  });

  canvas.addEventListener('pointermove', (evt) => {
    if (mode === 'walk' && locked()) {
      walker.yaw -= evt.movementX * MOUSE_SENS;
      walker.pitch = Math.max(-1.4, Math.min(1.4, walker.pitch - evt.movementY * MOUSE_SENS));
      return;
    }
    if (!dragLook || evt.pointerId !== dragLook.id) return;
    const dx = evt.clientX - dragLook.x;
    const dy = evt.clientY - dragLook.y;
    dragLook.x = evt.clientX;
    dragLook.y = evt.clientY;
    dragLook.moved += Math.abs(dx) + Math.abs(dy);
    if (mode === 'walk') {
      walker.yaw -= dx * MOUSE_SENS * 1.5;
      walker.pitch = Math.max(-1.4, Math.min(1.4, walker.pitch - dy * MOUSE_SENS * 1.5));
    } else {
      orbit.yaw -= dx * 0.008;
      orbit.pitch = Math.max(0.12, Math.min(1.45, orbit.pitch + dy * 0.006));
    }
  });

  const endDrag = (evt) => {
    // короткий клик без перетаскивания — выбор предмета
    if (dragLook && evt.type === 'pointerup' && dragLook.moved < 5) onSelect(pickAtPointer(evt));
    dragLook = null;
    updateUi();
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  canvas.addEventListener('wheel', (evt) => {
    evt.preventDefault();
    if (mode !== 'overview') return;
    const size = Math.max(room.width, room.length, room.height);
    orbit.dist = Math.max(size * 0.4, Math.min(size * 5, orbit.dist * Math.exp(evt.deltaY * 0.001)));
  }, { passive: false });

  document.addEventListener('pointerlockchange', updateUi);

  function onKeyDown(evt) {
    if (!running) return;
    if (evt.target === heightInput) {
      if (evt.code === 'Escape' || evt.code === 'Enter') heightInput.blur();
      return;
    }
    if (evt.code === 'Escape') {
      if (!locked()) close();
      return;
    }
    if (evt.code === 'KeyR' && !evt.repeat) {
      rotateTarget();
      return;
    }
    if (mode === 'walk' && /^(Key[WASD]|Arrow|Shift)/.test(evt.code)) {
      keys.add(evt.code);
      evt.preventDefault();
    }
  }
  const onKeyUp = (evt) => keys.delete(evt.code);
  const onBlur = () => keys.clear();

  buttons.overview.addEventListener('click', () => setMode('overview'));
  buttons.walk.addEventListener('click', () => setMode('walk'));
  buttons.rotate.addEventListener('click', () => rotateTarget());
  buttons.close.addEventListener('click', () => close());

  function open() {
    load();
    mode = 'overview';
    root.hidden = false;
    // на узком экране отходим дальше, чтобы комната поместилась по ширине
    const size = Math.max(room.width, room.length, room.height);
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    orbit.dist = (size * 1.9) / Math.min(1, Math.max(0.4, aspect));
    orbit.yaw = 0.65;
    orbit.pitch = 0.8;
    document.body.classList.add('view3d-open');
    // растягиваем сцену на весь экран (если браузер разрешит), иначе — на всё окно
    if (root.requestFullscreen && !document.fullscreenElement) root.requestFullscreen().catch(() => {});
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    running = true;
    lastTime = 0;
    updateUi();
    requestAnimationFrame(frame);
  }

  // Данные изменились (поворот, выбор, рост) — пересобираем сцену.
  function refresh() {
    if (!running) return;
    const oldHeight = data.viewerHeight;
    load();
    if (data.viewerHeight !== oldHeight && mode === 'walk') {
      // взгляд на ту же точку, что и при входе, но с новой высоты глаз
      walker.pitch = gazePitch(walker.eye, walker.gazeDist ?? 300);
      tallWarning();
    }
    // если после поворота мебель оказалась на месте человека — даём выйти
    if (mode === 'walk' && hitsFurniture(walker.x, walker.z)) walker.ghost = true;
  }

  function close() {
    if (!running) return;
    running = false;
    keys.clear();
    if (locked()) document.exitPointerLock();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    root.hidden = true;
    document.body.classList.remove('view3d-open');
    onClose?.();
  }

  return { open, close, refresh, isOpen: () => running, refreshTexts: updateUi };
}
