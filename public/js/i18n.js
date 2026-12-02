// Переводы интерфейса: русский и узбекский (латиница).

const dict = {
  ru: {
    title: 'Мебель на заказ: планировщик комнаты',
    room: 'Комната',
    width: 'Ширина, см',
    length: 'Длина, см',
    height: 'Высота, см',
    apply: 'Применить',
    addFurniture: 'Добавить мебель',
    item: 'Предмет',
    add: 'Добавить',
    selected: 'Выбранный предмет',
    noSelection: 'Нажмите на предмет на плане, чтобы выбрать его.',
    rotate: 'Повернуть 90°',
    findPlace: 'Найти место',
    delete: 'Удалить',
    items: 'Мебель в комнате',
    empty: 'Пока ничего не добавлено.',
    hint: 'Перетаскивайте мебель и окно мышью. R — поворот на 90°, F — на 180°, Shift+R — на 270°, стрелки — сдвиг на 1 см (Shift — на 10 см), Delete — удалить.',
    cm: 'см',
    position: 'Позиция: x = {x} см, y = {y} см',
    wall_left: 'выходит за левую стену на {cm} см',
    wall_right: 'выходит за правую стену на {cm} см',
    wall_top: 'выходит за верхнюю стену на {cm} см',
    wall_bottom: 'выходит за нижнюю стену на {cm} см',
    overlap: 'пересекается с предметом «{name}»',
    tooHigh: 'не проходит по высоте: выше потолка на {cm} см',
    problems: '«{name}»: {reasons}',
    dropReverted: 'Сюда ставить нельзя — «{name}»: {reasons}. Предмет возвращён на последнее допустимое место.',
    rotateBlocked: 'Повернуть на {by}° нельзя — «{name}»: {reasons}.',
    moveBlocked: 'Сдвинуть нельзя — «{name}»: {reasons}.',
    placed: '«{name}» поставлен на свободное место: x = {x} см, y = {y} см{rotated}.',
    placedRotated: ', с поворотом на 90°',
    alreadyOk: '«{name}» уже стоит на допустимом месте.',
    noPlace: 'Для «{name}» нет места. Не хватает: {parts}.',
    byWidth: '{cm} см по ширине комнаты',
    byLength: '{cm} см по длине комнаты',
    byHeight: '{cm} см по высоте',
    added: '«{name}» добавлен в комнату.',
    deleted: '«{name}» удалён.',
    roomUpdated: 'Размеры комнаты обновлены.',
    roomHasErrors: 'Размеры комнаты обновлены. Предметы с ошибками выделены красным: {list}',
    badNumber: '«{field}»: введите целое число от {min} до {max}.',
    catalogError: 'Не удалось загрузить каталог мебели.',
    dims: '{w} × {l} × {h} см',
    view3d: '3D вид',
    overview: 'Обзор',
    enterRoom: 'Войти в комнату',
    close3d: 'Закрыть (Esc)',
    clickToLook: 'Нажмите, чтобы управлять взглядом мышью',
    help3dOverview: 'Мышь — вращать комнату, колесо — приблизить/отдалить, клик — выбрать мебель (R / F / Shift+R — повернуть). N — день/ночь, L — люстра.',
    help3dWalk: 'W A S D или стрелки — идти, мышь — смотреть, Shift — быстрее. R / F / Shift+R — повернуть мебель под прицелом, N — день/ночь, L — люстра, Esc — отпустить мышь.',
    noWebgl: 'Браузер не поддерживает WebGL — 3D вид недоступен.',
    rotatedTo: 'поворот {rot}°',
    rotatedBy: 'повёрнут на {by}°, теперь поворот {rot}°',
    rotateBy: 'Повернуть на:',
    tryFlip: 'Развернуть на 180° на том же месте можно (кнопка «180°» или F).',
    windowTitle: 'Окно',
    windowWall: 'Стена (как на плане)',
    wallName_top: 'верхняя',
    wallName_right: 'правая',
    wallName_bottom: 'нижняя',
    wallName_left: 'левая',
    windowOffset: 'От угла, см',
    windowWidth: 'Ширина, см',
    windowHeight: 'Высота, см',
    windowSill: 'Подоконник, см',
    windowHint: 'Окно можно перетащить мышью вдоль стен на плане.',
    windowAt: 'Окно: {wall} стена, {offset} см от угла, {width} × {height} см, подоконник {sill} см.',
    makeNight: '☾ Ночь',
    makeDay: '☀ День',
    lampTurnOn: 'Включить люстру',
    lampTurnOff: 'Выключить люстру',
    pickFirst: 'Сначала выберите предмет: нажмите на него (в прогулке — наведите прицел).',
    viewerHeight: 'Ваш рост, см',
    tooTall: 'Ваш рост {h} см выше потолка ({room} см) — камера опущена под потолок, придётся пригнуться.',
  },
  uz: {
    title: 'Buyurtma mebel: xona rejalashtiruvchisi',
    room: 'Xona',
    width: 'Eni, sm',
    length: 'Uzunligi, sm',
    height: 'Balandligi, sm',
    apply: "Qo'llash",
    addFurniture: "Mebel qo'shish",
    item: 'Buyum',
    add: "Qo'shish",
    selected: 'Tanlangan buyum',
    noSelection: 'Tanlash uchun rejadagi buyumni bosing.',
    rotate: '90° burish',
    findPlace: 'Joy topish',
    delete: "O'chirish",
    items: 'Xonadagi mebel',
    empty: "Hali hech narsa qo'shilmagan.",
    hint: "Mebel va derazani sichqoncha bilan suring. R — 90° burish, F — 180°, Shift+R — 270°, strelkalar — 1 sm ga surish (Shift — 10 sm), Delete — o'chirish.",
    cm: 'sm',
    position: 'Joylashuv: x = {x} sm, y = {y} sm',
    wall_left: 'chap devordan {cm} sm chiqib ketgan',
    wall_right: "o'ng devordan {cm} sm chiqib ketgan",
    wall_top: 'yuqori devordan {cm} sm chiqib ketgan',
    wall_bottom: 'pastki devordan {cm} sm chiqib ketgan',
    overlap: '«{name}» bilan kesishadi',
    tooHigh: "balandlik bo'yicha sig'maydi: shiftdan {cm} sm baland",
    problems: '«{name}»: {reasons}',
    dropReverted: "Bu yerga qo'yib bo'lmaydi — «{name}»: {reasons}. Buyum oxirgi ruxsat etilgan joyga qaytarildi.",
    rotateBlocked: "{by}° ga burib bo'lmaydi — «{name}»: {reasons}.",
    moveBlocked: "Surib bo'lmaydi — «{name}»: {reasons}.",
    placed: "«{name}» bo'sh joyga qo'yildi: x = {x} sm, y = {y} sm{rotated}.",
    placedRotated: ', 90° ga burilgan holda',
    alreadyOk: '«{name}» allaqachon ruxsat etilgan joyda turibdi.',
    noPlace: "«{name}» uchun joy yo'q. Yetmaydi: {parts}.",
    byWidth: "xona eni bo'yicha {cm} sm",
    byLength: "xona uzunligi bo'yicha {cm} sm",
    byHeight: "balandlik bo'yicha {cm} sm",
    added: "«{name}» xonaga qo'shildi.",
    deleted: "«{name}» o'chirildi.",
    roomUpdated: "Xona o'lchamlari yangilandi.",
    roomHasErrors: "Xona o'lchamlari yangilandi. Xatoli buyumlar qizil rangda: {list}",
    badNumber: "«{field}»: {min} dan {max} gacha butun son kiriting.",
    catalogError: "Mebel katalogini yuklab bo'lmadi.",
    dims: '{w} × {l} × {h} sm',
    view3d: '3D ko\'rinish',
    overview: 'Umumiy ko\'rinish',
    enterRoom: 'Xonaga kirish',
    close3d: 'Yopish (Esc)',
    clickToLook: 'Sichqoncha bilan qarash uchun bosing',
    help3dOverview: "Sichqoncha — xonani aylantirish, g'ildirak — yaqinlashtirish/uzoqlashtirish, bosish — mebelni tanlash (R / F / Shift+R — burish). N — kun/tun, L — qandil.",
    help3dWalk: "W A S D yoki strelkalar — yurish, sichqoncha — qarash, Shift — tezroq. R / F / Shift+R — nishondagi mebelni burish, N — kun/tun, L — qandil, Esc — sichqonchani bo'shatish.",
    noWebgl: 'Brauzer WebGL ni qo\'llab-quvvatlamaydi — 3D ko\'rinish mavjud emas.',
    rotatedTo: '{rot}° ga burilgan',
    rotatedBy: '{by}° ga burildi, endi {rot}°',
    rotateBy: 'Burish:',
    tryFlip: "O'sha joyda 180° ga aylantirish mumkin («180°» tugmasi yoki F).",
    windowTitle: 'Deraza',
    windowWall: 'Devor (rejadagidek)',
    wallName_top: 'yuqori',
    wallName_right: "o'ng",
    wallName_bottom: 'pastki',
    wallName_left: 'chap',
    windowOffset: 'Burchakdan, sm',
    windowWidth: 'Eni, sm',
    windowHeight: 'Balandligi, sm',
    windowSill: 'Deraza tokchasi, sm',
    windowHint: "Derazani rejada devor bo'ylab sichqoncha bilan surish mumkin.",
    windowAt: 'Deraza: {wall} devor, burchakdan {offset} sm, {width} × {height} sm, tokcha {sill} sm.',
    makeNight: '☾ Tun',
    makeDay: '☀ Kun',
    lampTurnOn: 'Qandilni yoqish',
    lampTurnOff: "Qandilni o'chirish",
    pickFirst: 'Avval buyumni tanlang: ustiga bosing (yurishda — nishonni qarating).',
    viewerHeight: "Bo'yingiz, sm",
    tooTall: "Bo'yingiz {h} sm shiftdan ({room} sm) baland — kamera shift ostiga tushirildi, egilishga to'g'ri keladi.",
  },
};

const STORAGE_KEY = 'planner-lang';

function loadLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && dict[saved]) return saved;
  } catch { /* хранилище недоступно — язык по умолчанию */ }
  return 'ru';
}

let lang = loadLang();

export function getLang() {
  return lang;
}

export function setLang(next) {
  if (!dict[next]) return;
  lang = next;
  try { localStorage.setItem(STORAGE_KEY, next); } catch { /* не критично */ }
}

// t('overlap', { name: 'Диван' }) → строка с подставленными значениями
export function t(key, params = {}) {
  const text = dict[lang][key] ?? dict.ru[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));
}

// Перевод всех элементов с атрибутом data-i18n
export function applyStatic(root = document) {
  document.documentElement.lang = lang;
  document.title = t('title');
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
}
