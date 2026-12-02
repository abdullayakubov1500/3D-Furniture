// План комнаты сверху на Canvas: отрисовка, масштаб, перетаскивание мышью.
import { rectOf } from './geometry.js';

const PAD = 48; // отступ вокруг комнаты, px

export function createPlanner(canvas, hooks) {
  // hooks: getView() → { room, items, selectedId, badIds:Set, labelOf(item), cm }
  //        onSelect(id|null), onDragStart(id), onDragMove(id, x, y), onDragEnd(id)
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let ox = 0;
  let oy = 0;
  let drag = null; // { id, dx, dy, pointerId }

  function layout() {
    const { room } = hooks.getView();
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    scale = Math.max(0.05, Math.min((w - 2 * PAD) / room.width, (h - 2 * PAD) / room.length));
    ox = Math.round((w - room.width * scale) / 2);
    oy = Math.round((h - room.length * scale) / 2);
  }

  function toCm(evt) {
    const b = canvas.getBoundingClientRect();
    return { x: (evt.clientX - b.left - ox) / scale, y: (evt.clientY - b.top - oy) / scale };
  }

  // Прямоугольник окна на экране (px): поверх стены толщиной 6 px
  function windowRect(win, room) {
    const a = win.offset * scale;
    const len = win.width * scale;
    const T = 10;
    switch (win.side) {
      case 'top': return { x: ox + a, y: oy - T + 2, w: len, h: T };
      case 'bottom': return { x: ox + a, y: oy + room.length * scale - 2, w: len, h: T };
      case 'left': return { x: ox - T + 2, y: oy + a, w: T, h: len };
      default: return { x: ox + room.width * scale - 2, y: oy + a, w: T, h: len };
    }
  }

  function hitWindow(evt) {
    const { window: win, room } = hooks.getView();
    if (!win) return false;
    const b = canvas.getBoundingClientRect();
    const px = evt.clientX - b.left;
    const py = evt.clientY - b.top;
    const r = windowRect(win, room);
    const pad = 6; // запас, чтобы было проще попасть по тонкому окну
    return px >= r.x - pad && px <= r.x + r.w + pad && py >= r.y - pad && py <= r.y + r.h + pad;
  }

  function hit(p) {
    const { items } = hooks.getView();
    for (let i = items.length - 1; i >= 0; i--) {
      const r = rectOf(items[i]);
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.l) return items[i];
    }
    return null;
  }

  function draw() {
    const dpr = window.devicePixelRatio || 1;
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
    }
    layout();
    const view = hooks.getView();
    const { room, items, selectedId, badIds } = view;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);

    const W = room.width * scale;
    const L = room.length * scale;

    // Пол и сетка (тонкая — 50 см, толще — 1 м)
    ctx.fillStyle = '#fbfbf8';
    ctx.fillRect(ox, oy, W, L);
    ctx.lineWidth = 1;
    for (let cm = 50; cm < Math.max(room.width, room.length); cm += 50) {
      ctx.strokeStyle = cm % 100 === 0 ? '#e1e4e8' : '#eff1f3';
      if (cm < room.width) line(ox + cm * scale, oy, ox + cm * scale, oy + L);
      if (cm < room.length) line(ox, oy + cm * scale, ox + W, oy + cm * scale);
    }

    // Стены
    ctx.strokeStyle = '#37414b';
    ctx.lineWidth = 6;
    ctx.strokeRect(ox - 3, oy - 3, W + 6, L + 6);

    // Окно: светлый проём в стене с рамой
    if (view.window) {
      const r = windowRect(view.window, room);
      ctx.fillStyle = drag?.window ? '#9fd0f5' : '#cfe8fb';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeStyle = '#2f6db3';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.beginPath();
      if (r.w > r.h) {
        ctx.moveTo(r.x, r.y + r.h / 2);
        ctx.lineTo(r.x + r.w, r.y + r.h / 2);
      } else {
        ctx.moveTo(r.x + r.w / 2, r.y);
        ctx.lineTo(r.x + r.w / 2, r.y + r.h);
      }
      ctx.stroke();
    }

    // Размеры комнаты
    ctx.fillStyle = '#6b7785';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`${room.width} ${view.cm}`, ox + W / 2, oy - 12);
    ctx.save();
    ctx.translate(ox - 12, oy + L / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(`${room.length} ${view.cm}`, 0, 0);
    ctx.restore();

    // Мебель: выбранный предмет рисуем последним, поверх остальных
    const order = [...items].sort((a, b) => (a.id === selectedId) - (b.id === selectedId));
    for (const it of order) {
      const r = rectOf(it);
      const x = ox + r.x * scale;
      const y = oy + r.y * scale;
      const w = r.w * scale;
      const l = r.l * scale;
      const bad = badIds.has(it.id);
      const sel = it.id === selectedId;
      ctx.fillStyle = bad ? 'rgba(229, 57, 53, 0.35)' : sel ? 'rgba(47, 109, 179, 0.28)' : 'rgba(47, 109, 179, 0.16)';
      ctx.fillRect(x, y, w, l);
      ctx.strokeStyle = bad ? '#c62828' : sel ? '#1d4f86' : '#2f6db3';
      ctx.lineWidth = sel ? 3 : 1.5;
      ctx.strokeRect(x, y, w, l);
      drawFront(it.rot, x, y, w, l, bad ? '#c62828' : '#1d4f86');

      // Подпись, если хватает места
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 2, y + 2, Math.max(0, w - 4), Math.max(0, l - 4));
      ctx.clip();
      ctx.fillStyle = bad ? '#8e1b1b' : '#1f2933';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const size = Math.max(10, Math.min(14, Math.min(w, l) / 4));
      ctx.font = `600 ${size}px system-ui, sans-serif`;
      const lines = view.labelOf(it);
      if (l > size * 2.6) {
        ctx.fillText(lines[0], x + w / 2, y + l / 2 - size * 0.65);
        ctx.font = `${size - 1}px system-ui, sans-serif`;
        ctx.fillText(lines[1], x + w / 2, y + l / 2 + size * 0.65);
      } else if (l > size * 1.2) {
        ctx.fillText(lines[0], x + w / 2, y + l / 2);
      }
      ctx.restore();
    }
  }

  // Лицевая сторона предмета — толстая полоса вдоль края (0° — низ, 90° — слева, 180° — верх, 270° — справа)
  function drawFront(rot, x, y, w, l, color) {
    const t = Math.max(2, Math.min(5, Math.min(w, l) * 0.12));
    const inset = Math.min(w, l) * 0.12;
    ctx.fillStyle = color;
    if (rot === 90) ctx.fillRect(x + 2, y + inset, t, l - 2 * inset);
    else if (rot === 180) ctx.fillRect(x + inset, y + 2, w - 2 * inset, t);
    else if (rot === 270) ctx.fillRect(x + w - 2 - t, y + inset, t, l - 2 * inset);
    else ctx.fillRect(x + inset, y + l - 2 - t, w - 2 * inset, t);

    // Стрелка «куда смотрит» лицевая сторона: от полосы наружу из центра края
    const dir = { 0: [0, 1], 90: [-1, 0], 180: [0, -1], 270: [1, 0] }[rot] ?? [0, 1];
    const s = Math.max(5, Math.min(11, Math.min(w, l) * 0.22));
    const cx = x + w / 2 + dir[0] * (w / 2 - t - 4 - s);
    const cy = y + l / 2 + dir[1] * (l / 2 - t - 4 - s);
    if (Math.min(w, l) < 3 * s) return; // слишком мелко — хватает полосы
    const [dx, dy] = dir;
    ctx.beginPath();
    ctx.moveTo(cx + dx * s, cy + dy * s);                        // остриё
    ctx.lineTo(cx - dx * s * 0.2 - dy * s, cy - dy * s * 0.2 + dx * s);
    ctx.lineTo(cx - dx * s * 0.2 + dy * s, cy - dy * s * 0.2 - dx * s);
    ctx.closePath();
    ctx.fill();
  }

  function line(x1, y1, x2, y2) {
    ctx.beginPath();
    ctx.moveTo(Math.round(x1) + 0.5, Math.round(y1) + 0.5);
    ctx.lineTo(Math.round(x2) + 0.5, Math.round(y2) + 0.5);
    ctx.stroke();
  }

  canvas.addEventListener('pointerdown', (evt) => {
    if (evt.button !== 0) return;
    const p = toCm(evt);
    if (hitWindow(evt)) {
      drag = { window: true, pointerId: evt.pointerId };
      try { canvas.setPointerCapture(evt.pointerId); } catch { /* без захвата тоже работает */ }
      canvas.style.cursor = 'grabbing';
      draw();
      return;
    }
    const it = hit(p);
    hooks.onSelect(it ? it.id : null);
    if (!it) return;
    drag = { id: it.id, dx: p.x - it.x, dy: p.y - it.y, pointerId: evt.pointerId };
    try { canvas.setPointerCapture(evt.pointerId); } catch { /* без захвата тоже работает */ }
    canvas.style.cursor = 'grabbing';
    hooks.onDragStart(it.id);
  });

  canvas.addEventListener('pointermove', (evt) => {
    const p = toCm(evt);
    if (drag?.window && evt.pointerId === drag.pointerId) {
      hooks.onWindowDrag(p);
      return;
    }
    if (drag && evt.pointerId === drag.pointerId) {
      // Привязка к 1 см
      hooks.onDragMove(drag.id, Math.round(p.x - drag.dx), Math.round(p.y - drag.dy));
      return;
    }
    canvas.style.cursor = hitWindow(evt) || hit(p) ? 'grab' : 'default';
  });

  function endDrag(evt) {
    if (!drag || evt.pointerId !== drag.pointerId) return;
    const { id, window: wasWindow } = drag;
    drag = null;
    canvas.style.cursor = 'grab';
    if (wasWindow) draw();
    else hooks.onDragEnd(id);
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  new ResizeObserver(draw).observe(canvas);

  return { draw, isDragging: () => drag !== null };
}
