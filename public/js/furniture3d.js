// 3D-модели мебели из простых коробок (без DOM и WebGL — чистые данные).
// Мировые оси: X — ширина комнаты, Z — длина комнаты (ось Y плана), Y — вверх.
// Коробка: { x0, y0, z0, x1, y1, z1, color: [r, g, b] }, всё в см.
// Модель всегда лежит внутри габарита предмета: footprint × высота h.

const C = {
  wood: [0.66, 0.49, 0.33],
  woodDark: [0.43, 0.30, 0.19],
  woodLight: [0.84, 0.74, 0.60],
  fabric: [0.47, 0.56, 0.66],
  fabricDark: [0.36, 0.44, 0.53],
  linen: [0.94, 0.93, 0.89],
  pillow: [0.99, 0.99, 0.97],
  blanket: [0.62, 0.71, 0.80],
  white: [0.93, 0.93, 0.91],
  metal: [0.33, 0.34, 0.37],
  red: [0.9, 0.2, 0.2],
};

// Локальные координаты предмета: u — по ширине (0..w), v — по длине (0..l),
// y — по высоте (0..h). Сторона v = 0 — «спинка», прислоняется к стене.
// Детали обрезаются по габариту — для очень маленьких размеров модель не вылезет наружу.
function makeBuilder(boxes, w, l, h) {
  const clip = (a, max) => Math.min(max, Math.max(0, a));
  return (u0, y0, v0, u1, y1, v1, color) => {
    [u0, u1] = [clip(u0, w), clip(u1, w)];
    [y0, y1] = [clip(y0, h), clip(y1, h)];
    [v0, v1] = [clip(v0, l), clip(v1, l)];
    if (u1 - u0 > 0.01 && y1 - y0 > 0.01 && v1 - v0 > 0.01) {
      boxes.push({ u0, y0, v0, u1, y1, v1, color });
    }
  };
}

// Корпусная мебель: цоколь, корпус, столешница, двери/ящики с ручками спереди.
function cabinet(add, w, l, h, { doors = 0, drawers = 0, body = C.wood } = {}) {
  const plinth = Math.min(8, h * 0.08);
  const top = Math.min(3, h * 0.05);
  const front = Math.min(1.5, l * 0.05); // толщина фасадных деталей
  const inset = Math.min(2, w * 0.05, l * 0.05);
  add(inset, 0, inset, w - inset, plinth, l - inset, C.woodDark);
  add(0, plinth, 0, w, h - top, l - front, body);
  add(0, h - top, 0, w, h, l, C.woodDark);
  const fy0 = plinth + 1;
  const fy1 = h - top - 1;
  if (doors > 0) {
    const dw = w / doors;
    for (let i = 0; i < doors; i++) {
      add(i * dw + 0.5, fy0, l - front, (i + 1) * dw - 0.5, fy1, l, C.woodLight);
      const hx = i % 2 === 0 ? (i + 1) * dw - 6 : i * dw + 4;
      const hy = Math.min(fy1 - 4, fy0 + (fy1 - fy0) * 0.5);
      add(hx, hy - 8, l - front, hx + 2, hy + 8, l, C.metal);
    }
  }
  if (drawers > 0) {
    const dh = (fy1 - fy0) / drawers;
    for (let i = 0; i < drawers; i++) {
      add(0.5, fy0 + i * dh + 0.5, l - front, w - 0.5, fy0 + (i + 1) * dh - 0.5, l, C.woodLight);
      const hy = fy0 + (i + 0.5) * dh;
      add(w / 2 - 8, hy - 1, l - front, w / 2 + 8, hy + 1, l, C.metal);
    }
  }
}

function bed(add, w, l, h) {
  const head = Math.min(6, l * 0.05);
  const frame = h * 0.55;
  const mattressTop = h * 0.9;
  add(0, 0, 0, w, h, head, C.woodDark); // изголовье
  add(0, 0, head, w, frame, l, C.wood); // каркас
  add(2, frame, head + 1, w - 2, mattressTop, l - 2, C.linen); // матрас
  add(2, mattressTop, head + l * 0.3, w - 2, mattressTop + Math.min(2, h - mattressTop), l - 2, C.blanket); // одеяло
  const pillows = w >= 120 ? 2 : 1;
  const pw = (w - 10) / pillows;
  const pl = Math.min(40, l * 0.2);
  for (let i = 0; i < pillows; i++) {
    add(5 + i * pw + 2, mattressTop, head + 4, 5 + (i + 1) * pw - 2, h, head + 4 + pl, C.pillow);
  }
}

function sofa(add, w, l, h) {
  const arm = Math.min(18, w * 0.12);
  const back = Math.min(22, l * 0.25);
  const base = h * 0.4;
  const seat = h * 0.52;
  add(0, 0, 0, w, base, l, C.fabricDark);
  add(arm, base, back, w - arm, seat, l - 1, C.fabric); // подушки сиденья
  add(0, base, 0, w, h, back, C.fabricDark); // спинка
  add(0, base, back, arm, h * 0.7, l, C.fabricDark); // подлокотники
  add(w - arm, base, back, w, h * 0.7, l, C.fabricDark);
}

function table(add, w, l, h) {
  const top = Math.min(4, h * 0.08);
  const leg = Math.min(6, w * 0.1, l * 0.1);
  add(0, h - top, 0, w, h, l, C.wood);
  for (const [u, v] of [[2, 2], [w - 2 - leg, 2], [2, l - 2 - leg], [w - 2 - leg, l - 2 - leg]]) {
    add(u, 0, v, u + leg, h - top, v + leg, C.woodDark);
  }
}

function desk(add, w, l, h) {
  table(add, w, l, h);
  // тумба с ящиками справа под столешницей
  const top = Math.min(4, h * 0.08);
  const cw = Math.min(40, w * 0.35);
  add(w - cw - 2, 0, 2, w - 2, h - top, l - 3, C.woodLight);
  const dh = (h - top) / 3;
  for (let i = 1; i < 3; i++) add(w - cw - 2, i * dh - 0.5, l - 3, w - 2, i * dh + 0.5, l - 2, C.woodDark);
}

function chair(add, w, l, h) {
  const seatY = Math.min(46, h * 0.5);
  const seatT = Math.min(3, h * 0.05);
  const leg = Math.min(4, w * 0.1, l * 0.1);
  for (const [u, v] of [[1, 1], [w - 1 - leg, 1], [1, l - 1 - leg], [w - 1 - leg, l - 1 - leg]]) {
    add(u, 0, v, u + leg, seatY, v + leg, C.woodDark);
  }
  add(0, seatY, 0, w, seatY + seatT, l, C.wood);
  add(1, seatY + seatT, 1, w - 1, h, 1 + Math.min(3, l * 0.08), C.wood); // спинка
}

function shelf(add, w, l, h) {
  const side = Math.min(2.5, w * 0.06);
  add(0, 0, 0, side, h, l, C.wood);
  add(w - side, 0, 0, w, h, l, C.wood);
  add(side, 0, 0, w - side, h, Math.min(1, l * 0.05), C.woodDark); // задняя стенка
  const count = Math.max(2, Math.round(h / 35));
  for (let i = 0; i <= count; i++) {
    const y = Math.min(h - 2, (h - 2) * (i / count));
    add(side, y, 0, w - side, y + 2, l, C.wood);
  }
}

function armchair(add, w, l, h) {
  sofa(add, w, l, h);
}

const MODELS = {
  wardrobe: (add, w, l, h) => cabinet(add, w, l, h, { doors: 2 }),
  dresser: (add, w, l, h) => cabinet(add, w, l, h, { drawers: 3 }),
  nightstand: (add, w, l, h) => cabinet(add, w, l, h, { drawers: 1 }),
  'tv-stand': (add, w, l, h) => cabinet(add, w, l, h, { doors: 2, body: C.woodDark }),
  'bed-double': bed,
  'bed-single': bed,
  sofa,
  armchair,
  'dining-table': table,
  desk,
  chair,
  shelf,
};

// Коробки предмета в мировых координатах. Поворот по часовой стрелке на плане:
// лицевая сторона (v = l) при 0° смотрит в +Z, 90° — в −X, 180° — в −Z, 270° — в +X.
function place(item, b) {
  const { x, y, w, l } = item;
  switch (item.rot) {
    case 90: return { x0: x + (l - b.v1), x1: x + (l - b.v0), z0: y + b.u0, z1: y + b.u1 };
    case 180: return { x0: x + (w - b.u1), x1: x + (w - b.u0), z0: y + (l - b.v1), z1: y + (l - b.v0) };
    case 270: return { x0: x + b.v0, x1: x + b.v1, z0: y + (w - b.u1), z1: y + (w - b.u0) };
    default: return { x0: x + b.u0, x1: x + b.u1, z0: y + b.v0, z1: y + b.v1 };
  }
}

const SELECT = [0.25, 0.55, 0.95];

export function furnitureBoxes(item, { bad = false, selected = false } = {}) {
  const local = [];
  const { w, l, h } = item;
  const add = makeBuilder(local, w, l, h);
  const model = MODELS[item.catalogId];
  if (model) model(add, w, l, h);
  else add(0, 0, 0, w, h, l, C.wood);

  return local.map((b) => {
    let color = b.color;
    if (bad) color = color.map((c, i) => c * 0.35 + C.red[i] * 0.65);
    else if (selected) color = color.map((c, i) => c * 0.7 + SELECT[i] * 0.3);
    return { ...place(item, b), y0: b.y0, y1: b.y1, color };
  });
}

// Пол, стены (по отдельности, чтобы в обзоре прятать ближние) и потолок.
export function roomBoxes(room) {
  const W = room.width;
  const L = room.length;
  const H = room.height;
  const t = 12; // толщина стены
  const wall = [0.92, 0.89, 0.83];
  return {
    floor: [{ x0: -t, y0: -4, z0: -t, x1: W + t, y1: 0, z1: L + t, color: [0.76, 0.6, 0.44] }],
    walls: {
      left: [{ x0: -t, y0: 0, z0: -t, x1: 0, y1: H, z1: L + t, color: wall }],
      right: [{ x0: W, y0: 0, z0: -t, x1: W + t, y1: H, z1: L + t, color: wall }],
      top: [{ x0: 0, y0: 0, z0: -t, x1: W, y1: H, z1: 0, color: wall }],
      bottom: [{ x0: 0, y0: 0, z0: L, x1: W, y1: H, z1: L + t, color: wall }],
    },
    ceiling: [{ x0: -t, y0: H, z0: -t, x1: W + t, y1: H + 4, z1: L + t, color: [0.97, 0.97, 0.96] }],
  };
}
