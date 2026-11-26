// ─────────────────────────────────────────────────────────────
// 재고 관리 — 데이터와 계산
//
// 개인 기록이라 그룹(Firebase)과 공유하지 않고 이 기기의 localStorage에만 저장한다.
// ─────────────────────────────────────────────────────────────
import type { CSSProperties } from 'react';
import { seedItems } from './inventorySeed';

/** 품목이 속하는 카테고리. '기한 임박'은 저장하지 않고 유통기한으로 계산해 보여준다. */
export type Category = 'basic' | 'promo';

/** 같은 품목이라도 유통기한이 다르면 따로 기록한다 */
export type Lot = {
  id: string;
  count: number;
  expiry: string; // YYYY-MM-DD
};

export type Item = {
  id: string;
  name: string;
  category: Category;
  target: number;
  lots: Lot[];
  /** 지금까지 기입한 유통기한 (다음 입고 날짜 추정용, 재고를 지워도 남긴다) */
  history: string[];
  /** 삭제한 재고. 화면에는 안 보이지만 날짜 추정용으로 남겨 둔다 (예전 데이터에는 없음) */
  removed?: RemovedLot[];
};

export type RemovedLot = Lot & { removedAt: string };

export type Inventory = { items: Item[] };

const STORAGE_KEY = 'artifacts-inventory-v1';
// 추정에 쓰는 최근 기록 수
const HISTORY_LIMIT = 10;
// 기록이 하나뿐이라 간격을 모를 때 가정하는 입고 간격(일)
const DEFAULT_INTERVAL_DAYS = 7;
// 품목마다 남겨 두는 삭제한 재고 수 (오래된 것부터 버린다)
const REMOVED_LIMIT = 50;

// ── 설정 (기한 임박 기준 · 색 · 글자 크기) ──
export type InventorySettings = {
  /** 이 일수 이하로 남으면 '기한 임박'으로 본다 */
  imminentDays: number;
  /** 기한 임박 기준일에 남았을 때의 색 — 여기서 nearColor로 점점 바뀐다 */
  farColor: string;
  /** 유통기한 당일의 색 */
  nearColor: string;
  /** 유통기한이 지난 재고의 색 */
  expiredColor: string;
  /** 목록 글자 크기(px) */
  fontSize: number;
  /** 칸 표현 방식 — 색만 바뀜 / 세균이 늘어남 / 모래가 차오름 */
  effect: Effect;
};

export type Effect = 'color' | 'germ' | 'hourglass';

export const DEFAULT_SETTINGS: InventorySettings = {
  imminentDays: 5,
  farColor: '#FEF0A8',
  nearColor: '#FB7272',
  expiredColor: '#E4E4DF',
  fontSize: 14,
  effect: 'color',
};

type ColorSet = Pick<InventorySettings, 'farColor' | 'nearColor' | 'expiredColor'>;

// 테마 — 세 색과 표현 방식을 한 번에 바꾼다.
// 당일 색이 진하면(스타벅스 그린 등) 칸 글자는 자동으로 흰색이 된다.
export const THEMES: { name: string; colors: ColorSet; effect: Effect }[] = [
  { name: '신호등', effect: 'color', colors: { farColor: '#FEF0A8', nearColor: '#FB7272', expiredColor: '#E4E4DF' } },
  // 스타벅스 브랜드 색: Light Green → Starbucks Green, 지난 재고는 Warm Neutral
  { name: '스타벅스', effect: 'color', colors: { farColor: '#D4E9E2', nearColor: '#006241', expiredColor: '#F2F0EB' } },
  { name: '바다', effect: 'color', colors: { farColor: '#D2F4F1', nearColor: '#6C9BFF', expiredColor: '#DDE3EA' } },
  { name: '모노', effect: 'color', colors: { farColor: '#F0F0F0', nearColor: '#9A9A9A', expiredColor: '#FAFAFA' } },
  // 웃는 파스텔 아기 세균이 날마다 늘어난다. 지나면 세균 친구들로 북적인다.
  { name: '세균', effect: 'germ', colors: { farColor: '#FFFDF5', nearColor: '#FFF1D6', expiredColor: '#F1ECE2' } },
  // 남은 날이 줄수록 칸이 왼쪽부터 모래로 차오른다. 당일이면 가득 찬다.
  { name: '모래시계', effect: 'hourglass', colors: { farColor: '#F5E2B0', nearColor: '#D9A441', expiredColor: '#E4E4DF' } },
];

export const IMMINENT_DAYS_RANGE = [1, 30] as const;
// 16px보다 크면 375px 폭 폰에서 품목명 칸이 한 글자 폭으로 줄어든다
export const FONT_SIZE_RANGE = [11, 16] as const;

const SETTINGS_KEY = 'artifacts-inventory-settings-v1';

export function loadSettings(): InventorySettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const s: InventorySettings = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    if (!['color', 'germ', 'hourglass'].includes(s.effect)) s.effect = 'color';
    // 범위가 바뀌어도 예전 값이 화면을 깨뜨리지 않게 맞춘다
    const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
    return { ...s, imminentDays: clamp(s.imminentDays, IMMINENT_DAYS_RANGE), fontSize: clamp(s.fontSize, FONT_SIZE_RANGE) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: InventorySettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    /* 저장 불가(용량/프라이빗 모드) 시 무시 */
  }
}

// 테스트 서버에서는 매장 재고표를 미리 넣어 둔다.
// 비어 있으면 자동으로, 주소에 ?seed를 붙여 열면 지금 내용을 지우고 다시 넣는다.
// (한 번 저장되면 요청을 끝낸다 — 화면을 다시 그려도 사용자가 고친 내용을 덮지 않도록)
// 모드 비교를 직접 써야 배포 빌드에서 이 부분과 재고표가 통째로 빠진다.
let seedRequested = false;
if (import.meta.env.MODE === 'test') {
  const params = new URLSearchParams(window.location.search);
  if (params.has('seed')) {
    seedRequested = true;
    params.delete('seed');
    const qs = params.toString();
    window.history.replaceState(window.history.state, '', window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash);
  }
}

export function loadInventory(): Inventory {
  if (import.meta.env.MODE === 'test') {
    let hasData = false;
    try { hasData = localStorage.getItem(STORAGE_KEY) != null; } catch { /* 저장소 사용 불가 */ }
    if (seedRequested || !hasData) return { items: seedItems() };
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { items: [] };
    const parsed = JSON.parse(raw) as Inventory;
    return Array.isArray(parsed?.items) ? parsed : { items: [] };
  } catch {
    return { items: [] };
  }
}

export function saveInventory(inv: Inventory) {
  seedRequested = false;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(inv));
  } catch {
    /* 저장 불가(용량/프라이빗 모드) 시 무시 */
  }
}

// crypto.randomUUID는 HTTPS에서만 동작한다 (같은 네트워크의 http 테스트 서버에서도 쓰도록 직접 만든다)
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// ── 날짜 ──
const pad2 = (n: number) => String(n).padStart(2, '0');

export const toKey = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/** YYYY-MM-DD → Date. 존재하지 않는 날짜(2026-02-30 등)는 null */
export function parseDate(s: string): Date | null {
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  return date;
}

export function addDays(d: Date, n: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}

export function today(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** 오늘부터 유통기한까지 남은 일수 (당일 0, 지나면 음수) */
export function daysLeft(expiry: string, base = today()): number {
  const d = parseDate(expiry);
  if (!d) return Infinity;
  // 서머타임이 있는 지역에서도 하루 단위가 어긋나지 않게 반올림
  return Math.round((d.getTime() - base.getTime()) / DAY_MS);
}

/** 숫자만 입력해도 YYYY-MM-DD로 맞춰 준다 (하이픈은 다음 숫자가 올 때만 붙여 지우기가 자연스럽다) */
export function formatDateInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
}

/**
 * 다음에 들어올 재고의 유통기한 추정.
 * 지난 기록의 평균 간격을 마지막 날짜에 더한다.
 * 예) 11-02, 11-09, 11-15 → 평균 약 6.5일 → 11-22 전후
 */
export function predictNextExpiry(history: string[]): Date {
  const dates = Array.from(new Set(history))
    .map(parseDate)
    .filter((d): d is Date => d !== null)
    .sort((a, b) => a.getTime() - b.getTime());

  if (dates.length === 0) return today();
  const last = dates[dates.length - 1];
  if (dates.length === 1) return addDays(last, DEFAULT_INTERVAL_DAYS);

  const span = (last.getTime() - dates[0].getTime()) / DAY_MS;
  const avg = Math.max(1, Math.round(span / (dates.length - 1)));
  return addDays(last, avg);
}

/** 재고를 목록에서 빼되 기록은 남긴다 */
export function removeLotFromItem(item: Item, lotId: string): Item {
  const lot = item.lots.find(l => l.id === lotId);
  if (!lot) return item;
  return {
    ...item,
    lots: item.lots.filter(l => l.id !== lotId),
    removed: [...(item.removed ?? []), { ...lot, removedAt: new Date().toISOString() }].slice(-REMOVED_LIMIT),
  };
}

/** 날짜 추정에 쓰는 최근 유통기한: 기입 기록 + 지금 재고 + 삭제한 재고 */
export function expiryRecords(item: Item): string[] {
  return Array.from(new Set([
    ...item.history,
    ...item.lots.map(l => l.expiry),
    ...(item.removed ?? []).map(l => l.expiry),
  ])).sort().slice(-HISTORY_LIMIT);
}

/** 기록에 유통기한을 더한다 (중복 제거, 최근 것만 유지) */
export function pushHistory(history: string[], expiry: string): string[] {
  return Array.from(new Set([...history, expiry])).sort().slice(-HISTORY_LIMIT);
}

/** 두 색(#RRGGBB)을 섞는다. t=0이면 a, 1이면 b */
function mixColor(a: string, b: string, t: number): string {
  const ch = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return '#' + [0, 1, 2]
    .map(i => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t).toString(16).padStart(2, '0'))
    .join('');
}

/** 배경이 어두우면 흰 글자, 밝으면 진한 초록 글자 */
function textOn(hex: string, muted = false): string {
  const ch = (i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
  const lum = 0.2126 * ch(0) + 0.7152 * ch(1) + 0.0722 * ch(2);
  if (lum < 0.5) return muted ? '#E9ECEA' : '#FFFFFF';
  return muted ? '#9A9A94' : '#1E3932';
}

/** 문자열에서 늘 같은 난수열을 만든다 (세균 위치가 칸마다 다르지만 다시 그려도 그대로이도록) */
function seededRandom(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export type Germ = { x: number; y: number; size: number; rotate: number; color: number };

/**
 * 세균 테마에서 칸 위에 흩뿌릴 아기 세균 캐릭터의 위치·크기(em)·색.
 * 남은 날이 줄수록 개수와 크기가 늘고, 지나면 가장 많다. 다른 테마이거나 여유가 있으면 빈 배열.
 */
export function lotGerms(days: number, s: InventorySettings, seed: string): Germ[] {
  if (s.effect !== 'germ' || days > s.imminentDays) return [];
  const progress = days < 0 ? 1.5 : s.imminentDays === 0 ? 1 : 1 - days / s.imminentDays;
  const rand = seededRandom(seed);
  const count = Math.round(progress * 4);
  return Array.from({ length: count }, () => ({
    x: Math.round(10 + rand() * 80),
    y: Math.round(20 + rand() * 60),
    size: +(0.75 + progress * 0.3 + rand() * 0.25).toFixed(2),
    rotate: Math.round(rand() * 50 - 25), // 얼굴이 뒤집히지 않게 살짝만 기울인다
    color: Math.floor(rand() * 5),
  }));
}

/**
 * 재고 칸 모양.
 * 기한 임박 기준일에 farColor로 시작해 당일로 갈수록 nearColor에 가까워지고, 지나면 expiredColor.
 * 모래시계는 배경으로, 세균은 lotGerms로 따로 덧그린다. 여유가 있으면 null (기본 모양).
 */
export function lotStyle(days: number, s: InventorySettings): CSSProperties | null {
  if (days > s.imminentDays) return null;
  const expired = days < 0;
  const t = expired ? 0 : s.imminentDays === 0 ? 0 : days / s.imminentDays; // 1 = 기준일, 0 = 당일
  const base = expired ? s.expiredColor : mixColor(s.nearColor, s.farColor, t);

  if (s.effect === 'hourglass') {
    // 기준일에 한 칸만큼 차 있고 당일에 가득 찬다. 지나도 가득 찬 그대로 둔다(지난 재고 색은 쓰지 않음).
    const fill = expired ? 100 : Math.round(((s.imminentDays - days + 1) / (s.imminentDays + 1)) * 100);
    const sand = expired ? s.nearColor : base;
    return {
      background: `linear-gradient(90deg, ${sand} 0 ${fill}%, #FFFFFF ${fill}% 100%)`,
      boxShadow: 'inset 0 0 0 1px #D7E4DD',
      color: textOn(sand),
    };
  }

  if (s.effect === 'germ') {
    return {
      background: base,
      // 세균 위에서도 날짜가 읽히도록 글자에 흰 테를 두른다
      color: '#1E3932',
      textShadow: '0 0 2px #fff, 0 0 4px #fff',
    };
  }

  return { background: base, color: textOn(base, expired) };
}

// ── 가져오기 / 내보내기 ──
// 사람이 읽고 고칠 수 있는 텍스트 형식을 쓴다.
//
//   # 기본
//   커피베이스 | 2 | 2 | 2027-01-03
//   크림베이스 | 2 | 1 | 2027-01-22
//              |   | 1 | 2027-03-17      ← 품목명을 비우면 바로 위 품목의 재고
//   화이트모카 | 1 |   |                 ← 재고 없이 품목만
//   # 프로모션
//   ...

const CATEGORY_HEADER: Record<Category, string> = { basic: '기본', promo: '프로모션' };

export function formatInventoryText(items: Item[]): string {
  const lines: string[] = [];
  (['basic', 'promo'] as Category[]).forEach(cat => {
    const list = items.filter(it => it.category === cat);
    if (list.length === 0) return;
    if (lines.length) lines.push('');
    lines.push(`# ${CATEGORY_HEADER[cat]}`);
    list.forEach(it => {
      const lots = [...it.lots].sort((a, b) => a.expiry.localeCompare(b.expiry));
      if (lots.length === 0) {
        lines.push(`${it.name} | ${it.target} |  | `);
        return;
      }
      lots.forEach((lot, i) => {
        lines.push(i === 0
          ? `${it.name} | ${it.target} | ${lot.count} | ${lot.expiry}`
          : ` |  | ${lot.count} | ${lot.expiry}`);
      });
    });
  });
  return lines.join('\n');
}

/**
 * 여러 날짜 표기를 YYYY-MM-DD로 맞춘다. 못 읽으면 null.
 * 2026-11-29 · 2026.11.29 · 26/11/29 · 26-12-2 · 20261129 · 261129
 */
export function normalizeDate(raw: string): string | null {
  const s = raw.trim();
  let y: number, m: number, d: number;
  const sep = s.match(/^(\d{2}|\d{4})\s*[-./]\s*(\d{1,2})\s*[-./]\s*(\d{1,2})$/);
  if (sep) {
    [y, m, d] = [Number(sep[1]), Number(sep[2]), Number(sep[3])];
  } else if (/^\d{8}$/.test(s)) {
    [y, m, d] = [Number(s.slice(0, 4)), Number(s.slice(4, 6)), Number(s.slice(6))];
  } else if (/^\d{6}$/.test(s)) {
    [y, m, d] = [Number(s.slice(0, 2)), Number(s.slice(2, 4)), Number(s.slice(4))];
  } else {
    return null;
  }
  if (y < 100) y += 2000;
  const key = `${y}-${pad2(m)}-${pad2(d)}`;
  return parseDate(key) ? key : null;
}

export type ParseResult = { items: Item[]; lotCount: number; errors: string[] };

export function parseInventoryText(text: string): ParseResult {
  const items: Item[] = [];
  const errors: string[] = [];
  let category: Category = 'basic';
  let current: Item | null = null;
  let lotCount = 0;

  text.split(/\r?\n/).forEach((rawLine, i) => {
    const line = rawLine.trim();
    const no = i + 1;
    if (!line) return;

    // 카테고리 머리줄: "# 기본", "[프로모션]", "프로모션" 등
    const header = line.replace(/^[#[]+|\]+$/g, '').trim();
    if (!line.includes('|') && /^(기본|프로모션|promo|basic)$/i.test(header)) {
      category = /프로모션|promo/i.test(header) ? 'promo' : 'basic';
      current = null;
      return;
    }

    const cells = line.split('|').map(c => c.trim());
    // 맨 앞이 비어 있는 줄(" | | 1 | 2027-03-17")은 split 결과 첫 칸이 ''가 된다
    const [name = '', targetRaw = '', countRaw = '', expiryRaw = ''] = cells;
    if (cells.length < 2) {
      errors.push(`${no}번째 줄: | 로 나뉘어 있지 않습니다`);
      return;
    }

    if (name) {
      const target = targetRaw === '' ? 0 : Number(targetRaw);
      if (!Number.isInteger(target) || target < 0) {
        errors.push(`${no}번째 줄: 목표수량 "${targetRaw}"을 읽지 못했습니다`);
        current = null;
        return;
      }
      current = { id: newId(), name, category, target, lots: [], history: [] };
      items.push(current);
    } else if (!current) {
      errors.push(`${no}번째 줄: 품목명이 없고 위에 이어 붙일 품목도 없습니다`);
      return;
    }

    if (countRaw === '' && expiryRaw === '') return; // 재고 없이 품목만
    const count = Number(countRaw);
    const expiry = normalizeDate(expiryRaw);
    if (!Number.isInteger(count) || count <= 0) {
      errors.push(`${no}번째 줄: 개수 "${countRaw}"을 읽지 못했습니다`);
      return;
    }
    if (!expiry) {
      errors.push(`${no}번째 줄: 유통기한 "${expiryRaw}"을 읽지 못했습니다`);
      return;
    }
    current!.lots.push({ id: newId(), count, expiry });
    current!.history = pushHistory(current!.history, expiry);
    lotCount++;
  });

  return { items, lotCount, errors };
}
