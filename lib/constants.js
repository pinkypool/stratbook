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
export function nickColor(nick) {
  let h = 0;
  for (const c of (nick || '').toLowerCase()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

export const OPP_ROLES = ['IGL', 'AWP', 'Entry', 'Support', 'Lurker', 'Rifler', 'Anchor', 'Тренер'];

export const MOVE_KINDS = {
  tendency: 'Привычка',
  default: 'Дефолт',
  execute: 'Выход',
  fake: 'Фейк',
  rush: 'Раш',
  setup: 'Расстановка (CT)',
  stack: 'Стак / агрессия',
  retake: 'Ретейк',
  pistol: 'Пистолетка',
  eco: 'Эко / форс',
  antieco: 'Анти-эко',
  individual: 'Игрок (индивидуально)',
};
