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
  steel: [0.72, 0.74, 0.77],
  red: [0.9, 0.2, 0.2],
  ceramic: [0.97, 0.97, 0.98],
  black: [0.12, 0.12, 0.13],
  stone: [0.42, 0.42, 0.45],
  terracotta: [0.72, 0.4, 0.27],
  leaf: [0.24, 0.52, 0.24],
  water: [0.62, 0.8, 0.9],
  toyRed: [0.85, 0.3, 0.28],
  toyYellow: [0.95, 0.78, 0.25],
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
function cabinet(add, w, l, h, {
  doors = 0, drawers = 0, body = C.wood, facade = C.woodLight, topColor = C.woodDark, top: topH = 3,
} = {}) {
  const plinth = Math.min(8, h * 0.08);
  const top = Math.min(topH, h * 0.05 * (topH / 3));
  const front = Math.min(1.5, l * 0.05); // толщина фасадных деталей
  const inset = Math.min(2, w * 0.05, l * 0.05);
  add(inset, 0, inset, w - inset, plinth, l - inset, C.woodDark);
  add(0, plinth, 0, w, h - top, l - front, body);
  add(0, h - top, 0, w, h, l, topColor);
  const fy0 = plinth + 1;
  const fy1 = h - top - 1;
  if (doors > 0) {
    const dw = w / doors;
    for (let i = 0; i < doors; i++) {
      add(i * dw + 0.5, fy0, l - front, (i + 1) * dw - 0.5, fy1, l, facade);
      const hx = i % 2 === 0 ? (i + 1) * dw - 6 : i * dw + 4;
      const hy = Math.min(fy1 - 4, fy0 + (fy1 - fy0) * 0.5);
      add(hx, hy - 8, l - front, hx + 2, hy + 8, l, C.metal);
    }
  }
  if (drawers > 0) {
    const dh = (fy1 - fy0) / drawers;
    for (let i = 0; i < drawers; i++) {
      add(0.5, fy0 + i * dh + 0.5, l - front, w - 0.5, fy0 + (i + 1) * dh - 0.5, l, facade);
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

function coffeeTable(add, w, l, h) {
  table(add, w, l, h);
  add(4, h * 0.25, 4, w - 4, h * 0.25 + 2, l - 4, C.woodDark); // нижняя полка
}

function stool(add, w, l, h) {
  const leg = Math.min(4, w * 0.12, l * 0.12);
  for (const [u, v] of [[2, 2], [w - 2 - leg, 2], [2, l - 2 - leg], [w - 2 - leg, l - 2 - leg]]) {
    add(u, 0, v, u + leg, h - 3, v + leg, C.woodDark);
  }
  add(0, h - 3, 0, w, h, l, C.wood);
}

function toyBox(add, w, l, h) {
  add(0, 0, 0, w, h - 4, l, C.toyYellow);
  add(0, h - 4, 0, w, h, l, C.toyRed);           // крышка
  add(w * 0.35, h * 0.35, l - 1, w * 0.65, h * 0.6, l, C.toyRed); // аппликация спереди
}

function plant(add, w, l, h) {
  const pot = Math.min(h * 0.3, 35);
  add(w * 0.18, 0, l * 0.18, w * 0.82, pot, l * 0.82, C.terracotta);
  add(w * 0.46, pot, l * 0.46, w * 0.54, h * 0.55, l * 0.54, C.woodDark); // стебель
  add(0, h * 0.45, 0, w, h * 0.8, l, C.leaf);
  add(w * 0.15, h * 0.8, l * 0.15, w * 0.85, h, l * 0.85, [0.3, 0.6, 0.28]);
}

// Кухонные модули: белый корпус, серая столешница
function kitchenCabinet(add, w, l, h) {
  cabinet(add, w, l, h, { doors: w > 60 ? 2 : 1, body: C.white, facade: C.ceramic, topColor: C.stone, top: 4 });
}

function sinkUnit(add, w, l, h) {
  kitchenCabinet(add, w, l, h);
  add(w * 0.2, h - 1.5, l * 0.25, w * 0.8, h, l * 0.8, C.steel);     // чаша мойки
  add(w * 0.47, h - 4, 2, w * 0.53, h, 6, C.steel);                    // смеситель (не выше h)
}

function stove(add, w, l, h) {
  add(0, 0, 0, w, h - 3, l - 1, C.white);
  add(0, h - 3, 0, w, h, l, C.black);                                  // варочная поверхность
  for (const [u, v] of [[0.28, 0.3], [0.72, 0.3], [0.28, 0.7], [0.72, 0.7]]) {
    add(w * u - 7, h - 0.5, l * v - 7, w * u + 7, h, l * v + 7, C.metal); // конфорки
  }
  add(w * 0.1, h * 0.15, l - 1, w * 0.9, h * 0.65, l, C.black);        // стекло духовки
  add(w * 0.1, h * 0.72, l - 1, w * 0.9, h * 0.8, l, C.metal);         // панель ручек
}

function fridge(add, w, l, h) {
  add(0, 0, 0, w, h, l - 1.5, C.ceramic);
  const split = h * 0.62;
  add(0.5, 1, l - 1.5, w - 0.5, split - 0.5, l, C.white);              // нижняя дверь
  add(0.5, split + 0.5, l - 1.5, w - 0.5, h - 1, l, C.white);          // верхняя дверь
  add(w - 7, split - 30, l - 1.5, w - 5, split - 8, l, C.steel);
  add(w - 7, split + 8, l - 1.5, w - 5, split + 30, l, C.steel);
}

function washer(add, w, l, h) {
  add(0, 0, 0, w, h, l - 1, C.ceramic);
  add(w * 0.2, h * 0.15, l - 1, w * 0.8, h * 0.15 + w * 0.6, l, C.black); // люк
  add(w * 0.28, h * 0.15 + w * 0.08, l - 1.2, w * 0.72, h * 0.15 + w * 0.52, l, C.water);
  add(2, h - 12, l - 1, w - 2, h - 3, l, C.steel);                       // панель управления
}

function bathtub(add, w, l, h) {
  const wall = Math.min(8, w * 0.1, l * 0.1);
  add(0, 0, 0, w, h * 0.3, l, C.ceramic);                 // дно
  add(wall, h * 0.3, wall, w - wall, h * 0.32, l - wall, C.water);
  add(0, h * 0.3, 0, wall, h, l, C.ceramic);              // борта
  add(w - wall, h * 0.3, 0, w, h, l, C.ceramic);
  add(wall, h * 0.3, 0, w - wall, h, wall, C.ceramic);
  add(wall, h * 0.3, l - wall, w - wall, h, l, C.ceramic);
  add(4, h - 6, wall * 0.3, 10, h, wall, C.steel);        // смеситель на борту
}

function shower(add, w, l, h) {
  add(0, 0, 0, w, 15, l, C.ceramic);                      // поддон
  add(0, 15, 0, w, h, 2, [0.86, 0.9, 0.93]);              // задняя стенка
  add(0, 15, 0, 2, h, l, [0.86, 0.9, 0.93]);              // боковая стенка
  add(w - 3, 15, l - 3, w, h, l, C.steel);                // стойки стеклянной двери
  add(w - 3, 15, 2, w, h, 5, C.steel);
  add(2, 15, l - 3, 5, h, l, C.steel);
  add(2, h - 3, l - 3, w, h, l, C.steel);                 // верхняя планка
  add(w - 3, h - 3, 2, w, h, l, C.steel);
  add(w * 0.4, h - 30, 2, w * 0.6, h - 26, 14, C.steel);  // лейка
}

function washbasin(add, w, l, h) {
  cabinet(add, w, l, h - 12, { doors: 1, body: C.white, facade: C.ceramic, topColor: C.white });
  add(0, h - 12, 0, w, h - 4, l, C.ceramic);              // раковина
  add(w * 0.2, h - 4.5, l * 0.3, w * 0.8, h - 4, l * 0.85, C.water);
  add(w * 0.46, h - 4, 2, w * 0.54, h, 8, C.steel);       // смеситель
}

function smallBasin(add, w, l, h) {
  add(w * 0.35, 0, 0, w * 0.65, h - 15, l * 0.5, C.ceramic); // ножка-пьедестал
  add(0, h - 15, 0, w, h - 4, l, C.ceramic);
  add(w * 0.2, h - 4.5, l * 0.3, w * 0.8, h - 4, l * 0.85, C.water);
  add(w * 0.45, h - 4, 2, w * 0.55, h, 7, C.steel);
}

function toilet(add, w, l, h) {
  const tank = Math.min(18, l * 0.28);
  add(0, h * 0.5, 0, w, h, tank, C.ceramic);              // бачок у стены
  add(w * 0.25, 0, tank * 0.6, w * 0.75, h * 0.45, l * 0.8, C.ceramic); // основание
  add(0, h * 0.4, tank, w, h * 0.5, l, C.ceramic);        // чаша
  add(1, h * 0.5, tank + 1, w - 1, h * 0.53, l - 1, C.white); // сиденье
  add(w * 0.4, h - 1, tank * 0.3, w * 0.6, h, tank * 0.7, C.steel); // кнопка смыва
}

function bench(add, w, l, h) {
  const leg = Math.min(5, w * 0.08, l * 0.1);
  for (const [u, v] of [[2, 2], [w - 2 - leg, 2], [2, l - 2 - leg], [w - 2 - leg, l - 2 - leg]]) {
    add(u, 0, v, u + leg, h - 10, v + leg, C.woodDark);
  }
  add(0, h - 10, 0, w, h - 7, l, C.wood);
  add(1, h - 7, 1, w - 1, h, l - 1, C.fabric);            // мягкое сиденье
}

function coatRack(add, w, l, h) {
  add(w * 0.15, 0, l * 0.15, w * 0.85, 4, l * 0.85, C.woodDark); // основание
  add(w * 0.45, 4, l * 0.45, w * 0.55, h, l * 0.55, C.wood);     // стойка
  add(0, h - 20, l * 0.46, w, h - 16, l * 0.54, C.wood);         // крючки крест-накрест
  add(w * 0.46, h - 30, 0, w * 0.54, h - 26, l, C.wood);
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
  'coffee-table': coffeeTable,
  'dining-table': table,
  'small-table': table,
  desk,
  chair,
  stool,
  shelf,
  'shoe-rack': shelf,
  'toy-box': toyBox,
  plant,
  'kitchen-cabinet': kitchenCabinet,
  'sink-unit': sinkUnit,
  stove,
  fridge,
  washer,
  bathtub,
  shower,
  washbasin,
  'small-basin': smallBasin,
  toilet,
  'bath-cabinet': (add, w, l, h) => cabinet(add, w, l, h, { doors: 1, body: C.white, facade: C.ceramic, topColor: C.white }),
  bench,
  'coat-rack': coatRack,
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

export const WALL_T = 12; // толщина стены, см

// Стена с проёмом. a — координата вдоль стены, d — поперёк (толщина), y — вверх.
// toWorld переводит локальную коробку в мировую. inner — d внутренней грани,
// inward — в какую сторону по d находится комната (+1 или −1).
function wallWithHole({ a0, a1, d0, d1, H, hole, toWorld, inner, inward, wall }) {
  const frame = [0.97, 0.97, 0.95];
  const boxes = [];
  const add = (b, color) => {
    if (b.a1 - b.a0 > 0.01 && b.y1 - b.y0 > 0.01 && b.d1 - b.d0 > 0.01) boxes.push({ ...toWorld(b), color });
  };
  if (!hole) {
    add({ a0, a1, y0: 0, y1: H, d0, d1 }, wall);
    return boxes;
  }
  const { o, w, s, h } = hole;
  add({ a0, a1: o, y0: 0, y1: H, d0, d1 }, wall);
  add({ a0: o + w, a1, y0: 0, y1: H, d0, d1 }, wall);
  add({ a0: o, a1: o + w, y0: 0, y1: s, d0, d1 }, wall);
  add({ a0: o, a1: o + w, y0: s + h, y1: H, d0, d1 }, wall);
  // рама посередине толщины стены: контур, вертикальный импост и перекладина
  const mid = (d0 + d1) / 2;
  const fd0 = mid - 3;
  const fd1 = mid + 3;
  const f = 5;
  add({ a0: o, a1: o + f, y0: s, y1: s + h, d0: fd0, d1: fd1 }, frame);
  add({ a0: o + w - f, a1: o + w, y0: s, y1: s + h, d0: fd0, d1: fd1 }, frame);
  add({ a0: o, a1: o + w, y0: s, y1: s + f, d0: fd0, d1: fd1 }, frame);
  add({ a0: o, a1: o + w, y0: s + h - f, y1: s + h, d0: fd0, d1: fd1 }, frame);
  add({ a0: o + w / 2 - 2, a1: o + w / 2 + 2, y0: s, y1: s + h, d0: fd0, d1: fd1 }, frame);
  add({ a0: o, a1: o + w, y0: s + h * 0.62 - 2, y1: s + h * 0.62 + 2, d0: fd0, d1: fd1 }, frame);
  // подоконник выступает в комнату на 4 см
  const sd0 = inward > 0 ? mid : inner - 4;
  const sd1 = inward > 0 ? inner + 4 : mid;
  add({ a0: o - 5, a1: o + w + 5, y0: s - 3, y1: s, d0: sd0, d1: sd1 }, frame);
  return boxes;
}

export const DEFAULT_STYLE = { floor: [0.76, 0.6, 0.44], wall: [0.92, 0.89, 0.83], tile: 50 };

// Пол, стены с окном (каждая отдельно, чтобы в обзоре прятать ближние) и потолок.
// style — цвета пола и стен по типу комнаты (кухня, ванная…).
export function roomBoxes(room, win = null, style = DEFAULT_STYLE) {
  const wall = style.wall || DEFAULT_STYLE.wall;
  const W = room.width;
  const L = room.length;
  const H = room.height;
  const t = WALL_T;
  const hole = (side) => (win && win.side === side ? { o: win.offset, w: win.width, s: win.sill, h: win.height } : null);
  const xz = (b) => ({ x0: b.a0, x1: b.a1, y0: b.y0, y1: b.y1, z0: b.d0, z1: b.d1 }); // верхняя/нижняя
  const zx = (b) => ({ x0: b.d0, x1: b.d1, y0: b.y0, y1: b.y1, z0: b.a0, z1: b.a1 }); // левая/правая
  return {
    floor: [{ x0: -t, y0: -6, z0: -t, x1: W + t, y1: 0, z1: L + t, color: style.floor || DEFAULT_STYLE.floor }],
    walls: {
      top: wallWithHole({ a0: 0, a1: W, d0: -t, d1: 0, H, hole: hole('top'), toWorld: xz, inner: 0, inward: 1 , wall }),
      bottom: wallWithHole({ a0: 0, a1: W, d0: L, d1: L + t, H, hole: hole('bottom'), toWorld: xz, inner: L, inward: -1 , wall }),
      left: wallWithHole({ a0: -t, a1: L + t, d0: -t, d1: 0, H, hole: hole('left'), toWorld: zx, inner: 0, inward: 1 , wall }),
      right: wallWithHole({ a0: -t, a1: L + t, d0: W, d1: W + t, H, hole: hole('right'), toWorld: zx, inner: W, inward: -1 , wall }),
    },
    ceiling: [{ x0: -t, y0: H, z0: -t, x1: W + t, y1: H + 4, z1: L + t, color: [0.97, 0.97, 0.96] }],
  };
}

// Люстра в центре потолка. emit: 1 — светящаяся лампа.
export function lampBoxes(room) {
  const cx = room.width / 2;
  const cz = room.length / 2;
  const H = room.height;
  const box = (hw, y0, y1, color, emit = 0) => ({ x0: cx - hw, x1: cx + hw, z0: cz - hw, z1: cz + hw, y0, y1, color, emit });
  return [
    box(1, H - 35, H, C.metal),
    box(23, H - 52, H - 35, [0.95, 0.9, 0.78]),
    box(9, H - 58, H - 52, [1.0, 0.92, 0.72], 1),
  ];
}

// Детерминированный генератор случайных чисел — ландшафт одинаковый при каждой сборке.
function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export const GROUND_Y = -6;
export const YARD = 900; // забор на таком расстоянии от стен, см

// Простой ландшафт вокруг дома: трава, дорожка, забор, деревья, кусты, холмы и горы вдали.
export function landscapeBoxes(room) {
  const rnd = random(20261202);
  const W = room.width;
  const L = room.length;
  const cx = W / 2;
  const cz = L / 2;
  const out = [];
  const box = (x0, y0, z0, x1, y1, z1, color) => out.push({ x0, y0, z0, x1, y1, z1, color });
  const shade = (c, k) => c.map((v) => Math.min(1, v * k));
  const R = 9500;

  box(cx - R, -80, cz - R, cx + R, GROUND_Y, cz + R, [0.42, 0.62, 0.3]);

  // точка вне дома (с запасом pad вокруг стен)
  const nearHouse = (x, z, pad) => x > -pad && x < W + pad && z > -pad && z < L + pad;
  const ring = (rMin, rMax, pad) => {
    for (;;) {
      const ang = rnd() * Math.PI * 2;
      const r = rMin + rnd() * (rMax - rMin);
      const x = cx + Math.cos(ang) * r;
      const z = cz + Math.sin(ang) * r;
      if (!nearHouse(x, z, pad)) return [x, z];
    }
  };

  // дорожка от дома к калитке и забор вокруг участка
  box(cx - 50, GROUND_Y, L + WALL_T, cx + 50, GROUND_Y + 1, L + YARD, [0.72, 0.68, 0.6]);
  const fx0 = -YARD;
  const fx1 = W + YARD;
  const fz0 = -YARD;
  const fz1 = L + YARD;
  const fence = [0.55, 0.4, 0.26];
  for (let x = fx0; x <= fx1; x += 200) {
    box(x - 5, GROUND_Y, fz0 - 5, x + 5, 100, fz0 + 5, fence);
    if (Math.abs(x - cx) > 120) box(x - 5, GROUND_Y, fz1 - 5, x + 5, 100, fz1 + 5, fence);
  }
  for (let z = fz0 + 200; z < fz1; z += 200) {
    box(fx0 - 5, GROUND_Y, z - 5, fx0 + 5, 100, z + 5, fence);
    box(fx1 - 5, GROUND_Y, z - 5, fx1 + 5, 100, z + 5, fence);
  }
  for (const y of [40, 80]) {
    box(fx0, y, fz0 - 2, fx1, y + 8, fz0 + 2, fence);
    box(fx0 - 2, y, fz0, fx0 + 2, y + 8, fz1, fence);
    box(fx1 - 2, y, fz0, fx1 + 2, y + 8, fz1, fence);
    box(fx0, y, fz1 - 2, cx - 120, y + 8, fz1 + 2, fence); // калитка напротив дорожки
    box(cx + 120, y, fz1 - 2, fx1, y + 8, fz1 + 2, fence);
  }

  // деревья: ели (ярусы) и лиственные (крона из двух кубов)
  for (let i = 0; i < 70; i++) {
    const [x, z] = ring(500, 5200, 300);
    const k = 0.8 + rnd() * 0.5;
    if (rnd() < 0.5) {
      const green = shade([0.18, 0.4, 0.22], 0.85 + rnd() * 0.3);
      box(x - 12 * k, GROUND_Y, z - 12 * k, x + 12 * k, 90 * k, z + 12 * k, [0.4, 0.27, 0.16]);
      [240, 180, 120, 60].forEach((wd, j) => {
        const hw = (wd * k) / 2;
        const y0 = (70 + j * 85) * k;
        box(x - hw, y0, z - hw, x + hw, y0 + 110 * k, z + hw, shade(green, 1 + j * 0.06));
      });
    } else {
      const green = shade([0.33, 0.55, 0.22], 0.85 + rnd() * 0.3);
      box(x - 14 * k, GROUND_Y, z - 14 * k, x + 14 * k, 180 * k, z + 14 * k, [0.45, 0.31, 0.19]);
      const c1 = 140 * k;
      box(x - c1, 150 * k, z - c1, x + c1, 360 * k, z + c1, green);
      const c2 = 95 * k;
      box(x - c2 + 20, 330 * k, z - c2 - 10, x + c2 + 20, 460 * k, z + c2 - 10, shade(green, 1.12));
    }
  }

  // кусты поближе к дому
  for (let i = 0; i < 35; i++) {
    const [x, z] = ring(400, 2200, 150);
    const s = 35 + rnd() * 45;
    box(x - s, GROUND_Y, z - s, x + s, GROUND_Y + 40 + rnd() * 60, z + s, shade([0.3, 0.52, 0.24], 0.9 + rnd() * 0.25));
  }

  // холмы и горы на горизонте — ступенчатые
  for (let i = 0; i < 22; i++) {
    const ang = (i / 22) * Math.PI * 2 + rnd() * 0.2;
    const r = 6500 + rnd() * 2000;
    const x = cx + Math.cos(ang) * r;
    const z = cz + Math.sin(ang) * r;
    const mountain = rnd() < 0.3;
    const levels = mountain ? 6 : 3;
    const baseW = (mountain ? 2600 : 2200) + rnd() * 1400;
    const stepH = mountain ? 380 + rnd() * 200 : 160 + rnd() * 120;
    for (let j = 0; j < levels; j++) {
      const hw = (baseW / 2) * (1 - j / (levels + 0.6));
      const snow = mountain && j >= levels - 2;
      let color = shade([0.36, 0.56, 0.28], 1 + j * 0.07);
      if (mountain) color = snow ? [0.93, 0.94, 0.97] : shade([0.48, 0.5, 0.48], 1 + j * 0.05);
      box(x - hw, GROUND_Y + j * stepH, z - hw * 0.7, x + hw, GROUND_Y + (j + 1) * stepH, z + hw * 0.7, color);
    }
  }
  return out;
}
