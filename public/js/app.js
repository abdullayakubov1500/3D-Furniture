// Состояние приложения, формы, кнопки и сообщения.
import { t, getLang, setLang, applyStatic } from './i18n.js';
import {
  checkItem, findPlace, shortage, rotated, footprint, fitWindow, windowAt,
} from './geometry.js';
import { createPlanner } from './planner.js';
import { createScene3D } from './scene3d.js';

const state = {
  room: { width: 400, length: 350, height: 270 },
  items: [],
  catalog: [],
  selectedId: null,
  nextId: 1,
  flashId: null,     // предмет, который кратко подсвечивается красным
  lastValid: null,   // последняя допустимая позиция при перетаскивании
  message: null,     // { type, render() } — пересобирается при смене языка
  viewerHeight: loadViewerHeight(), // рост посетителя для 3D-прогулки, см
  // окно: стена на плане, отступ от угла, ширина, высота, высота подоконника (см)
  window: { side: 'bottom', offset: 140, width: 120, height: 140, sill: 85 },
};

let scene3d; // 3D-вид создаётся при первом открытии (null — WebGL недоступен)

const HEIGHT_MIN = 100;
const HEIGHT_MAX = 230;

function loadViewerHeight() {
  try {
    const v = Number(localStorage.getItem('planner-viewer-height'));
    if (Number.isInteger(v) && v >= 100 && v <= 230) return v;
  } catch { /* хранилище недоступно */ }
  return 170;
}

const $ = (sel) => document.querySelector(sel);
const roomForm = $('#room-form');
const addForm = $('#add-form');
const catalogSelect = $('#catalog-select');
const messageEl = $('#message');

// ---------- помощники ----------

const nameOf = (item) => item.name[getLang()] ?? item.name.ru;
const byId = (id) => state.items.find((it) => it.id === id);
const selected = () => byId(state.selectedId);
const onFloor = (problems) => problems.filter((p) => p.type !== 'height');

function describe(problems) {
  return problems.map((p) => {
    if (p.type === 'wall') return t(`wall_${p.side}`, { cm: p.cm });
    if (p.type === 'height') return t('tooHigh', { cm: p.cm });
    const other = byId(p.id);
    return t('overlap', { name: other ? nameOf(other) : '?' });
  }).join('; ');
}

function shortageText(item, s) {
  const parts = [];
  if (s.byWidth > 0) parts.push(t('byWidth', { cm: s.byWidth }));
  if (s.byLength > 0) parts.push(t('byLength', { cm: s.byLength }));
  if (s.byHeight > 0) parts.push(t('byHeight', { cm: s.byHeight }));
  return t('noPlace', { name: nameOf(item), parts: parts.join(', ') });
}

function say(type, render) {
  state.message = { type, render };
  messageEl.className = `message ${type}`;
  messageEl.textContent = render();
  if (scene3d?.isOpen()) toast(type, messageEl.textContent);
}

// Всплывающее сообщение поверх 3D-вида
let toastTimer;
function toast(type, text) {
  const el = $('#v3-toast');
  el.className = `v3-toast ${type}`;
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, type === 'error' ? 6000 : 3500);
}

// Рост посетителя: два поля (в панели и в 3D) показывают одно значение
function setViewerHeight(input) {
  const raw = input.value.trim();
  const v = Number(raw);
  if (raw === '' || !Number.isInteger(v) || v < HEIGHT_MIN || v > HEIGHT_MAX) {
    input.classList.add('invalid');
    return;
  }
  input.classList.remove('invalid');
  if (v === state.viewerHeight) return;
  state.viewerHeight = v;
  for (const el of [$('#viewer-height'), $('#v3-height')]) {
    if (el !== input) el.value = v;
    el.classList.remove('invalid');
  }
  try { localStorage.setItem('planner-viewer-height', String(v)); } catch { /* не критично */ }
  scene3d?.refresh();
}

function flash(id) {
  state.flashId = id;
  render();
  setTimeout(() => {
    if (state.flashId === id) {
      state.flashId = null;
      render();
    }
  }, 700);
}

// Чтение целого числа из поля с проверкой диапазона
function readInt(input, labelKey) {
  const min = Number(input.min);
  const max = Number(input.max);
  const raw = input.value.trim();
  const value = Number(raw);
  if (raw === '' || !Number.isInteger(value) || value < min || value > max) {
    input.classList.add('invalid');
    input.focus();
    const field = t(labelKey).replace(/,.*$/, '');
    say('error', () => t('badNumber', { field, min, max }));
    return null;
  }
  input.classList.remove('invalid');
  return value;
}

// ---------- отрисовка ----------

function badIds() {
  const ids = new Set();
  for (const it of state.items) {
    if (checkItem(it, state.room, state.items).length) ids.add(it.id);
  }
  if (state.flashId !== null) ids.add(state.flashId);
  return ids;
}

const planner = createPlanner($('#plan'), {
  getView: () => ({
    room: state.room,
    items: state.items,
    selectedId: state.selectedId,
    badIds: badIds(),
    window: state.window,
    cm: t('cm'),
    labelOf: (it) => {
      const f = footprint(it);
      return [nameOf(it), `${f.w}×${f.l}`];
    },
  }),
  onSelect: (id) => {
    state.selectedId = id;
    render();
  },
  onWindowDrag: (p) => {
    state.window = windowAt(p, state.window, state.room);
    renderWindowForm();
    say('info', () => windowText());
    render();
  },
  onDragStart: (id) => {
    const it = byId(id);
    state.lastValid = onFloor(checkItem(it, state.room, state.items)).length ? null : { x: it.x, y: it.y };
  },
  onDragMove: (id, x, y) => {
    const it = byId(id);
    if (it.x === x && it.y === y) return;
    it.x = x;
    it.y = y;
    const problems = checkItem(it, state.room, state.items);
    if (!onFloor(problems).length) state.lastValid = { x, y };
    if (problems.length) {
      say('error', () => t('problems', { name: nameOf(it), reasons: describe(problems) }));
    } else {
      say('info', () => `${nameOf(it)}. ${t('position', { x: it.x, y: it.y })}`);
    }
    render();
  },
  onDragEnd: (id) => {
    const it = byId(id);
    const problems = onFloor(checkItem(it, state.room, state.items));
    if (problems.length && state.lastValid) {
      const reasons = describe(problems);
      it.x = state.lastValid.x;
      it.y = state.lastValid.y;
      say('error', () => t('dropReverted', { name: nameOf(it), reasons }));
    }
    state.lastValid = null;
    render();
  },
});

function renderSelected() {
  const it = selected();
  const info = $('#selected-info');
  for (const el of document.querySelectorAll('#selected-card button')) el.disabled = !it;
  if (!it) {
    info.textContent = t('noSelection');
    return;
  }
  const rot = it.rot ? `, ${t('rotatedTo', { rot: it.rot })}` : '';
  info.textContent = `${nameOf(it)} — ${t('dims', { w: it.w, l: it.l, h: it.h })}${rot}. ${t('position', { x: it.x, y: it.y })}`;
}

function renderList() {
  const list = $('#item-list');
  list.replaceChildren();
  if (!state.items.length) {
    const li = document.createElement('li');
    li.className = 'muted';
    li.textContent = t('empty');
    list.append(li);
    return;
  }
  for (const it of state.items) {
    const problems = checkItem(it, state.room, state.items);
    const li = document.createElement('li');
    li.classList.toggle('selected', it.id === state.selectedId);
    li.classList.toggle('bad', problems.length > 0);
    li.textContent = nameOf(it);
    const small = document.createElement('small');
    small.textContent = problems.length ? describe(problems) : t('dims', { w: it.w, l: it.l, h: it.h });
    li.append(small);
    li.addEventListener('click', () => {
      state.selectedId = it.id;
      render();
    });
    list.append(li);
  }
}

function renderCatalog() {
  const current = catalogSelect.value;
  catalogSelect.replaceChildren(...state.catalog.map((c) => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = `${c.name[getLang()] ?? c.name.ru} (${c.w}×${c.l}×${c.h})`;
    return opt;
  }));
  if (current) catalogSelect.value = current;
}

function render() {
  planner.draw();
  renderSelected();
  renderList();
  if (scene3d?.isOpen()) scene3d.refresh();
}

function renderLang() {
  applyStatic();
  document.querySelectorAll('[data-lang]').forEach((b) => b.classList.toggle('active', b.dataset.lang === getLang()));
  renderCatalog();
  if (state.message) messageEl.textContent = state.message.render();
  scene3d?.refreshTexts();
  render();
}

// ---------- действия ----------

function applyRoom(evt) {
  evt.preventDefault();
  // namedItem: у elements есть своё свойство length (число полей)
  const field = (name) => roomForm.elements.namedItem(name);
  const width = readInt(field('width'), 'width');
  if (width === null) return;
  const length = readInt(field('length'), 'length');
  if (length === null) return;
  const height = readInt(field('height'), 'height');
  if (height === null) return;
  state.room = { width, length, height };
  state.window = fitWindow(state.window, state.room);
  renderWindowForm();
  const bad = state.items.filter((it) => checkItem(it, state.room, state.items).length);
  if (bad.length) {
    say('error', () => t('roomHasErrors', { list: bad.map(nameOf).join(', ') }));
  } else {
    say('ok', () => t('roomUpdated'));
  }
  render();
}

function fillAddForm() {
  const c = state.catalog.find((x) => x.id === catalogSelect.value);
  if (!c) return;
  const f = addForm.elements;
  f.w.value = c.w;
  f.l.value = c.l;
  f.h.value = c.h;
  for (const k of ['w', 'l', 'h']) f[k].classList.remove('invalid');
}

function addItem(evt) {
  evt.preventDefault();
  const c = state.catalog.find((x) => x.id === catalogSelect.value);
  if (!c) return;
  const f = addForm.elements;
  const w = readInt(f.w, 'width');
  if (w === null) return;
  const l = readInt(f.l, 'length');
  if (l === null) return;
  const h = readInt(f.h, 'height');
  if (h === null) return;

  const item = { id: state.nextId, catalogId: c.id, name: c.name, w, l, h, x: 0, y: 0, rot: 0 };
  const place = findPlace(item, state.room, state.items);
  if (!place) {
    const s = shortage(item, state.room, state.items);
    say('error', () => shortageText(item, s));
    return;
  }
  Object.assign(item, place);
  state.nextId += 1;
  state.items.push(item);
  state.selectedId = item.id;
  say('ok', () => t('added', { name: nameOf(item) }));
  render();
}

// Поворот на by = 90, 180 или 270° по часовой стрелке; общий для плана и 3D-вида.
// Возвращает true при успехе.
function rotateItem(it, by = 90) {
  const next = rotated(it, state.room, by);
  const problems = onFloor(checkItem(next, state.room, state.items));
  if (problems.length) {
    // подсказка: развернуть на 180° можно всегда, если предмет сейчас стоит правильно
    const canFlip = by !== 180 && !onFloor(checkItem(rotated(it, state.room, 180), state.room, state.items)).length;
    say('error', () => t('rotateBlocked', { name: nameOf(it), by, reasons: describe(problems) })
      + (canFlip ? ` ${t('tryFlip')}` : ''));
    flash(it.id);
    return false;
  }
  Object.assign(it, { x: next.x, y: next.y, rot: next.rot });
  const all = checkItem(it, state.room, state.items);
  if (all.length) say('error', () => t('problems', { name: nameOf(it), reasons: describe(all) }));
  else say('info', () => `${nameOf(it)}: ${t('rotatedBy', { by, rot: it.rot })}. ${t('position', { x: it.x, y: it.y })}`);
  render();
  return true;
}

function rotateSelected(by = 90) {
  const it = selected();
  if (it) rotateItem(it, by);
}

function findForSelected() {
  const it = selected();
  if (!it) return;
  const place = findPlace(it, state.room, state.items);
  if (!place) {
    const s = shortage(it, state.room, state.items);
    say('error', () => shortageText(it, s));
    flash(it.id);
    return;
  }
  if (place.x === it.x && place.y === it.y && place.rot === it.rot) {
    say('ok', () => t('alreadyOk', { name: nameOf(it) }));
    return;
  }
  const turned = place.rot !== it.rot;
  Object.assign(it, place);
  say('ok', () => t('placed', {
    name: nameOf(it), x: it.x, y: it.y, rotated: turned ? t('placedRotated') : '',
  }));
  render();
}

function deleteSelected() {
  const it = selected();
  if (!it) return;
  state.items = state.items.filter((x) => x !== it);
  state.selectedId = null;
  say('info', () => t('deleted', { name: nameOf(it) }));
  render();
}

function moveSelected(dx, dy) {
  const it = selected();
  if (!it) return;
  const wasBad = onFloor(checkItem(it, state.room, state.items)).length > 0;
  const next = { ...it, x: it.x + dx, y: it.y + dy };
  const problems = onFloor(checkItem(next, state.room, state.items));
  if (problems.length && !wasBad) {
    say('error', () => t('moveBlocked', { name: nameOf(it), reasons: describe(problems) }));
    flash(it.id);
    return;
  }
  it.x = next.x;
  it.y = next.y;
  const all = checkItem(it, state.room, state.items);
  if (all.length) say('error', () => t('problems', { name: nameOf(it), reasons: describe(all) }));
  else say('info', () => `${nameOf(it)}. ${t('position', { x: it.x, y: it.y })}`);
  render();
}

// ---------- окно ----------

const windowForm = $('#window-form');
const WINDOW_FIELDS = ['offset', 'width', 'height', 'sill'];

function windowText() {
  const w = state.window;
  return t('windowAt', { wall: t(`wallName_${w.side}`), offset: w.offset, width: w.width, height: w.height, sill: w.sill });
}

function renderWindowForm() {
  const el = windowForm.elements;
  el.namedItem('side').value = state.window.side;
  for (const k of WINDOW_FIELDS) {
    const input = el.namedItem(k);
    if (document.activeElement !== input) input.value = state.window[k];
  }
}

// Поля окна применяются сразу; значения подгоняются под комнату
function onWindowInput(evt) {
  const el = windowForm.elements;
  const next = { side: el.namedItem('side').value };
  for (const k of WINDOW_FIELDS) {
    const input = el.namedItem(k);
    const v = Number(input.value);
    if (input.value.trim() === '' || !Number.isInteger(v) || v < 0) {
      input.classList.add('invalid');
      return;
    }
    input.classList.remove('invalid');
    next[k] = v;
  }
  state.window = fitWindow(next, state.room);
  if (evt.type === 'change') renderWindowForm();
  say('info', () => windowText());
  render();
}

function open3d() {
  if (scene3d === undefined) {
    try {
      scene3d = createScene3D({
        root: $('#view3d'),
        canvas: $('#canvas3d'),
        prompt: $('#v3-prompt'),
        help: $('#v3-help'),
        crosshair: $('#v3-cross'),
        heightInput: $('#v3-height'),
        buttons: {
          overview: $('#v3-overview'),
          walk: $('#v3-walk'),
          rotate: [...document.querySelectorAll('#view3d [data-rot]')],
          day: $('#v3-day'),
          lamp: $('#v3-lamp'),
          close: $('#v3-close'),
        },
        t,
        getData: () => ({
          room: state.room,
          items: state.items,
          badIds: badIds(),
          selectedId: state.selectedId,
          viewerHeight: state.viewerHeight,
          window: state.window,
        }),
        onSelect: (id) => {
          state.selectedId = id;
          render();
        },
        onRotate: (id, by) => {
          const it = byId(id);
          if (!it) return;
          state.selectedId = id;
          rotateItem(it, by);
        },
        notify: toast,
        onClose: () => {
          $('#v3-toast').hidden = true;
          render();
        },
      });
    } catch (err) {
      console.error(err);
      scene3d = null;
    }
  }
  if (!scene3d) {
    say('error', () => t('noWebgl'));
    return;
  }
  $('#v3-height').value = state.viewerHeight;
  scene3d.open();
}

function onKey(evt) {
  if (scene3d?.isOpen()) return;
  if (evt.target.closest('input, select, textarea') || planner.isDragging()) return;
  const step = evt.shiftKey ? 10 : 1;
  const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
  if (moves[evt.key] && selected()) {
    evt.preventDefault();
    moveSelected(...moves[evt.key]);
  } else if (evt.code === 'KeyR') {
    rotateSelected(evt.shiftKey ? 270 : 90);
  } else if (evt.code === 'KeyF') {
    rotateSelected(180);
  } else if (evt.key === 'Delete') {
    deleteSelected();
  }
}

// ---------- запуск ----------

async function init() {
  roomForm.addEventListener('submit', applyRoom);
  addForm.addEventListener('submit', addItem);
  catalogSelect.addEventListener('change', fillAddForm);
  document.querySelectorAll('#selected-card [data-rot]').forEach((b) => {
    b.addEventListener('click', () => rotateSelected(Number(b.dataset.rot)));
  });
  $('#btn-find').addEventListener('click', findForSelected);
  $('#btn-delete').addEventListener('click', deleteSelected);
  $('#btn-3d').addEventListener('click', open3d);
  windowForm.addEventListener('input', onWindowInput);
  windowForm.addEventListener('change', onWindowInput);
  windowForm.addEventListener('submit', (e) => e.preventDefault());
  state.window = fitWindow(state.window, state.room);
  renderWindowForm();
  $('#viewer-height').value = state.viewerHeight;
  for (const el of [$('#viewer-height'), $('#v3-height')]) {
    el.addEventListener('input', () => setViewerHeight(el));
  }
  document.addEventListener('keydown', onKey);
  document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => {
    setLang(b.dataset.lang);
    renderLang();
  }));
  document.querySelectorAll('input').forEach((inp) => inp.addEventListener('input', () => inp.classList.remove('invalid')));

  try {
    const res = await fetch('/api/catalog');
    if (!res.ok) throw new Error(res.status);
    state.catalog = await res.json();
  } catch {
    say('error', () => t('catalogError'));
  }
  renderLang();
  fillAddForm();
}

init();
