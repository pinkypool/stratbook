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

export const THROWS = [
  'Обычный (ЛКМ)',
  'Jumpthrow',
  'Run + jumpthrow',
  'Walk + throw',
  'ПКМ (короткий)',
  'ЛКМ+ПКМ (средний)',
  'Run + throw',
  'Crouch + throw',
];

export const STRAT_KINDS = {
  default: 'Дефолт',
  execute: 'Выход',
  fake: 'Фейк',
  rush: 'Раш',
  setup: 'Расстановка (CT)',
  retake: 'Ретейк',
  antieco: 'Анти-эко',
  eco: 'Эко / форс',
};

export function mapById(id) {
  return MAPS.find((m) => m.id === id);
}
