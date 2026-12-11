// Состав DNK
export const ROSTER = ['pinky', 'coolez', 't1ero', 'jtski', 'syr1n'];

export const MAPS = [
  { id: 'ancient', name: 'Ancient', color: '#3f7d4e' },
  { id: 'anubis', name: 'Anubis', color: '#c9a24a' },
  { id: 'cache', name: 'Cache', color: '#8a8f98' },
  { id: 'dust2', name: 'Dust II', color: '#d1a565' },
  { id: 'inferno', name: 'Inferno', color: '#b5532f' },
  { id: 'mirage', name: 'Mirage', color: '#c98b4f' },
  { id: 'nuke', name: 'Nuke', color: '#4f86b8' },
];

export const NADES = {
  smoke: { label: 'Смок', color: '#c7ccd4' },
  flash: { label: 'Флешка', color: '#f2e46b' },
  molotov: { label: 'Молик', color: '#f07b3f' },
  he: { label: 'HE', color: '#7fcf6a' },
  decoy: { label: 'Декой', color: '#9aa3ff' },
};

export const SIDES = { T: 'T', CT: 'CT', ANY: 'Обе' };
export const SIDE_OPTS = [
  { value: 'T', label: 'T', color: '#ff8a1f' },
  { value: 'CT', label: 'CT', color: '#5ea8f0' },
];
export const NADE_OPTS = () => Object.entries(NADES).map(([k, v]) => ({ value: k, label: v.label, color: v.color }));

// Бросок = кнопка + движение, хранится строкой «ЛКМ · W + jumpthrow»
export const THROW_BUTTONS = ['ЛКМ', 'ПКМ', 'ЛКМ+ПКМ'];
export const THROW_MOVES = [
  'Стоя',
  'Присед',
  'Jumpthrow',
  'W + jumpthrow',
  'Run + jumpthrow',
  'Run (бег)',
  'Walk (шифт)',
  'Прыжок + бросок',
];
export const THROWS = THROW_BUTTONS.flatMap((b) => THROW_MOVES.map((m) => `${b} · ${m}`));

export function splitThrow(v) {
  const [b, ...rest] = (v || '').split(' · ');
  const btn = THROW_BUTTONS.includes(b) ? b : null;
  return { btn, move: btn ? rest.join(' · ') || null : v || null };
}
export function joinThrow(btn, move) {
  return [btn, move].filter(Boolean).join(' · ') || null;
}

export const STRAT_KINDS = {
  default: 'Дефолт',
  execute: 'Выход',
  split: 'Сплит',
  fake: 'Фейк',
  rush: 'Раш',
  setup: 'Расстановка (CT)',
  stack: 'Стак / агрессия (CT)',
  retake: 'Ретейк',
};

// Тип раунда по экономике
export const ECONOMY = {
  buy: { label: 'Бай на бай', color: '#7fcf6a' },
  pistol: { label: 'Пистолетка', color: '#c58cff' },
  force: { label: 'Форс', color: '#f2e46b' },
  antiforce: { label: 'Анти-форс', color: '#4fd1c5' },
  eco: { label: 'Эко', color: '#ff6f91' },
  antieco: { label: 'Анти-эко', color: '#f0a35e' },
};

export function mapById(id) {
  return MAPS.find((m) => m.id === id);
}

// '1:45' -> 105; '+0:10' (после плента) идёт после 0:00 по порядку; пустое — в конец
export function timeSec(t) {
  const raw = (t || '').trim();
  const plus = raw.startsWith('+');
  const m = /^(\d{1,2})(?::(\d{1,2}))?$/.exec(plus ? raw.slice(1) : raw);
  if (!m) return -10000;
  const sec = m[2] === undefined ? +m[1] : +m[1] * 60 + +m[2];
  return plus ? -1 - sec : sec;
}

export function sortTimeline(tl) {
  return [...(tl || [])].sort((a, b) => timeSec(b.t) - timeSec(a.t));
}

const PALETTE = ['#ff8a1f', '#5ea8f0', '#7fcf6a', '#f2e46b', '#c58cff', '#ff6f91', '#4fd1c5', '#f0a35e'];
// у своих игроков фиксированные разные цвета
const ROSTER_COLORS = ['#ff8a1f', '#4fd1c5', '#c58cff', '#f2e46b', '#ff6f91'];
export function nickColor(nick) {
  const i = ROSTER.indexOf((nick || '').toLowerCase());
  if (i >= 0) return ROSTER_COLORS[i % ROSTER_COLORS.length];
  let h = 0;
  for (const c of (nick || '').toLowerCase()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

export const OPP_ROLES = ['IGL', 'AWP', 'Entry', 'Support', 'Lurker', 'Rifler', 'Тренер'];

// Подсказки позиций по картам (тап — подставится в поле)
const CT_BASE = ['A опора', 'B опора', 'Мид', 'Ротация', 'AWP'];
const T_BASE = ['Энтри', 'Второй', 'Саппорт', 'Лёрк', 'AWP', 'IGL'];
export const POSITION_HINTS = {
  ancient: { ct: [...CT_BASE, 'Донат', 'Кейв', 'Храм'], t: [...T_BASE, 'Мид контроль', 'Лёрк A мейн'] },
  anubis: { ct: [...CT_BASE, 'Вода', 'Коннектор', 'Хеевен'], t: [...T_BASE, 'Канал', 'Лёрк вода'] },
  cache: { ct: [...CT_BASE, 'Хайвей', 'Хедшот', 'Чекерс'], t: [...T_BASE, 'Мид', 'Лёрк B мейн'] },
  dust2: { ct: [...CT_BASE, 'Длина', 'Шорт / кат', 'Мид двери', 'Окно B'], t: [...T_BASE, 'Длина', 'Мид / шорт', 'Туннели'] },
  inferno: { ct: [...CT_BASE, 'Банан', 'Аппс / квартира', 'Арка', 'Библиотека'], t: [...T_BASE, 'Банан', 'Аппс', 'Мид'] },
  mirage: { ct: [...CT_BASE, 'Коннектор', 'Маркет', 'Джангл', 'Окно', 'Шорт'], t: [...T_BASE, 'Мид', 'Палас', 'Апсы B'] },
  nuke: { ct: [...CT_BASE, 'Аутсайд', 'Рамп', 'Хат', 'Сикрет', 'Вент'], t: [...T_BASE, 'Аутсайд', 'Рамп', 'Лобби'] },
};

export const MOVE_KINDS = {
  default: 'Дефолт',
  execute: 'Выход',
  split: 'Сплит',
  fake: 'Фейк',
  rush: 'Раш',
  setup: 'Расстановка',
  stack: 'Стак / агрессия',
  retake: 'Ретейк',
  individual: 'Мув игрока',
};

// ---- Соперники: профиль
export const POOL_STATUS = {
  permaban: { label: 'Пермабан', color: '#ff5a5a' },
  ban: { label: 'Банят', color: '#f0a35e' },
  pick: { label: 'Пикают', color: '#5ea8f0' },
  comfort: { label: 'Их лучшая', color: '#7fcf6a' },
  neutral: { label: 'Играют', color: '#8d98a8' },
  unknown: { label: 'Не знаем', color: '#4a5566' },
};

export const STYLE_TAGS = [
  'Агрессивные за T', 'Медленные за T', 'Много дефолтов', 'Быстрые выходы', 'Много фейков',
  'Агрессивные за CT', 'Пассивные за CT', 'Много ретейков', 'Стакают', 'Зависят от AWP',
  'Сильные пистолетки', 'Часто форсят', 'Аккуратные эко', 'Слабы в клатчах', 'Сильные индивидуально',
  'Мало утилиты', 'Много утилиты', 'Ломаются после серии проигрышей',
];

export const THREAT = {
  high: { label: 'Главная угроза', color: '#ff5a5a' },
  mid: { label: 'Средняя', color: '#f2e46b' },
  low: { label: 'Слабое звено', color: '#7fcf6a' },
};

// W/L по картам из истории матчей
export function mapRecord(matches) {
  const r = {};
  (matches || []).forEach((m) => {
    if (!m.map || !['W', 'L'].includes(m.result)) return;
    r[m.map] ||= { w: 0, l: 0 };
    r[m.map][m.result === 'W' ? 'w' : 'l']++;
  });
  return r;
}

// Раунды соперника: 4 базовых + своё название
export const OPP_ROUNDS = {
  pistol: { label: 'Пистолетка', color: '#c58cff' },
  buy: { label: 'Бай на бай', color: '#7fcf6a' },
  force: { label: 'Форс', color: '#f2e46b' },
  eco: { label: 'Эко', color: '#ff6f91' },
  custom: { label: 'Своё', color: '#c9ced6' },
};
export const roundLabel = (x) => OPP_ROUNDS[x?.economy]?.label || ECONOMY[x?.economy]?.label || 'Раунд';

// Игроки шага тайминга: раньше строка, теперь массив
export const whoList = (x) => (Array.isArray(x?.who) ? x.who.filter(Boolean) : x?.who ? [x.who] : []);
