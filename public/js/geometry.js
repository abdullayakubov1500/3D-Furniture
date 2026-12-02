// Чистая геометрия плана (без DOM). Все величины — целые сантиметры.
// Комната: { width, length, height }. Ось X — ширина, ось Y — длина.
// Предмет: { id, w, l, h, x, y, rot }, x/y — левый верхний угол,
// rot — 0, 90, 180 или 270 (по часовой стрелке на плане). При rot = 0 лицевая
// сторона смотрит вниз плана (+Y), при 90 — влево, 180 — вверх, 270 — вправо.

export const isSideways = (rot) => rot % 180 === 90;
export const nextRot = (rot) => ((rot || 0) + 90) % 360;

export function footprint(item) {
  return isSideways(item.rot) ? { w: item.l, l: item.w } : { w: item.w, l: item.l };
}

export function rectOf(item) {
  const f = footprint(item);
  return { x: item.x, y: item.y, w: f.w, l: f.l };
}

// Строгое пересечение: касание сторонами допускается.
export function overlaps(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.l && b.y < a.y + a.l;
}

// Список проблем предмета на текущей позиции.
// { type: 'wall', side: 'left'|'right'|'top'|'bottom', cm }
// { type: 'overlap', id }
// { type: 'height', cm }
export function checkItem(item, room, items) {
  const r = rectOf(item);
  const problems = [];
  if (r.x < 0) problems.push({ type: 'wall', side: 'left', cm: -r.x });
  if (r.x + r.w > room.width) problems.push({ type: 'wall', side: 'right', cm: r.x + r.w - room.width });
  if (r.y < 0) problems.push({ type: 'wall', side: 'top', cm: -r.y });
  if (r.y + r.l > room.length) problems.push({ type: 'wall', side: 'bottom', cm: r.y + r.l - room.length });
  if (item.h > room.height) problems.push({ type: 'height', cm: item.h - room.height });
  for (const other of items) {
    if (other.id !== item.id && overlaps(r, rectOf(other))) {
      problems.push({ type: 'overlap', id: other.id });
    }
  }
  return problems;
}

// Помещается ли прямоугольник в комнату без пересечений с препятствиями.
function fitsFloor(r, room, obstacles) {
  if (r.x < 0 || r.y < 0 || r.x + r.w > room.width || r.y + r.l > room.length) return false;
  return !obstacles.some((o) => overlaps(r, o));
}

function uniqueSorted(values) {
  return [...new Set(values)].sort((a, b) => a - b);
}

// Поворот на 90° по часовой стрелке вокруг центра, с привязкой к 1 см.
// Если room задана, предмет у стены прижимается обратно внутрь комнаты
// (диван в углу после поворота остаётся в углу, а не вылезает за стену).
export function rotated(item, room) {
  const f = footprint(item);
  const cx = item.x + f.w / 2;
  const cy = item.y + f.l / 2;
  const rot = nextRot(item.rot);
  const nf = footprint({ ...item, rot });
  let x = Math.round(cx - nf.w / 2);
  let y = Math.round(cy - nf.l / 2);
  if (room) {
    // стоял вплотную к стене — остаётся вплотную к ней
    if (item.x === 0) x = 0;
    else if (item.x + f.w === room.width) x = room.width - nf.w;
    if (item.y === 0) y = 0;
    else if (item.y + f.l === room.length) y = room.length - nf.l;
    if (nf.w <= room.width) x = Math.min(Math.max(x, 0), room.width - nf.w);
    if (nf.l <= room.length) y = Math.min(Math.max(y, 0), room.length - nf.l);
  }
  return { ...item, rot, x, y };
}

// Ищет свободную позицию для предмета (сам предмет в препятствия не входит).
// Перебирает обе ориентации; кандидаты по X — стены и края других предметов
// (любое свободное место можно сдвинуть влево/вверх до упора в такой край,
// поэтому перебор полный). Из подходящих выбирается ближайшая к текущему
// положению; сначала пробуем текущую ориентацию.
// Возвращает { x, y, rot } или null.
export function findPlace(item, room, items) {
  if (item.h > room.height) return null;
  const obstacles = items.filter((o) => o.id !== item.id).map(rectOf);
  const cur = rectOf(item);
  const cx = cur.x + cur.w / 2;
  const cy = cur.y + cur.l / 2;
  const rots = item.w === item.l ? [item.rot] : [item.rot, nextRot(item.rot)];

  for (const rot of rots) {
    const f = footprint({ ...item, rot });
    if (f.w > room.width || f.l > room.length) continue;
    const maxX = room.width - f.w;
    const maxY = room.length - f.l;
    const xs = uniqueSorted([
      0, maxX, ...(rot === item.rot ? [item.x] : []),
      ...obstacles.flatMap((o) => [o.x + o.w, o.x - f.w]),
    ]).filter((x) => x >= 0 && x <= maxX);
    const ys = uniqueSorted([
      0, maxY, ...(rot === item.rot ? [item.y] : []),
      ...obstacles.flatMap((o) => [o.y + o.l, o.y - f.l]),
    ]).filter((y) => y >= 0 && y <= maxY);

    let best = null;
    let bestDist = Infinity;
    for (const x of xs) {
      for (const y of ys) {
        const r = { x, y, w: f.w, l: f.l };
        if (!fitsFloor(r, room, obstacles)) continue;
        const dist = Math.hypot(x + f.w / 2 - cx, y + f.l / 2 - cy);
        if (dist < bestDist) {
          bestDist = dist;
          best = { x, y, rot };
        }
      }
    }
    if (best) return best;
  }
  return null;
}

// Насколько не хватает места: перебирает максимальные свободные прямоугольники
// (левый край — стена или правый край предмета, верх — стена или нижний край
// предмета, правый край — стена или левый край предмета; низ — максимально
// возможный) и обе ориентации. Возвращает наименьшую нехватку:
// { byWidth, byLength, byHeight } — по осям комнаты, в см.
export function shortage(item, room, items) {
  const obstacles = items.filter((o) => o.id !== item.id).map(rectOf);
  const byHeight = Math.max(0, item.h - room.height);
  const lefts = uniqueSorted([0, ...obstacles.map((o) => o.x + o.w)]).filter((v) => v >= 0 && v < room.width);
  const tops = uniqueSorted([0, ...obstacles.map((o) => o.y + o.l)]).filter((v) => v >= 0 && v < room.length);
  const rights = uniqueSorted([room.width, ...obstacles.map((o) => o.x)]).filter((v) => v > 0 && v <= room.width);
  const sizes = [footprint({ ...item, rot: 0 }), footprint({ ...item, rot: 90 })];

  let best = null;
  for (const left of lefts) {
    for (const top of tops) {
      for (const right of rights) {
        if (right <= left) continue;
        // Самый нижний край, до которого полоса [left, right) свободна от top.
        let bottom = room.length;
        for (const o of obstacles) {
          if (o.x < right && o.x + o.w > left && o.y + o.l > top) {
            bottom = Math.min(bottom, Math.max(o.y, top));
          }
        }
        const gw = right - left;
        const gl = bottom - top;
        if (gl <= 0) continue;
        for (const f of sizes) {
          const dw = Math.max(0, f.w - gw);
          const dl = Math.max(0, f.l - gl);
          if (!best || dw + dl < best.byWidth + best.byLength) {
            best = { byWidth: dw, byLength: dl };
          }
        }
      }
    }
  }
  // Свободных участков нет вовсе (комната занята целиком).
  if (!best) {
    const f = sizes[0];
    best = { byWidth: f.w, byLength: f.l };
    for (const s of sizes) {
      if (s.w + s.l < best.byWidth + best.byLength) best = { byWidth: s.w, byLength: s.l };
    }
  }
  return { ...best, byHeight };
}
