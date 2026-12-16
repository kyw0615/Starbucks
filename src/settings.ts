// 설정 — 테마와 달력 표시 방식. 이 기기에만 저장하고 그룹과는 공유하지 않는다.

export type ThemeId = 'christmas' | 'starbucks' | 'ocean' | 'blossom' | 'grape' | 'mono' | 'night';

/** 휴가 칸 가운데에 넣을 이모지. 'text'면 다른 휴무처럼 근태코드를 글자로 쓴다 */
export const VACATION_MARKS = ['😎', '🏖️', '✈️', '🎉', '💤', 'text'] as const;
export type VacationMark = (typeof VACATION_MARKS)[number];

export const WEEK_COUNTS = [3, 4, 5, 6] as const;

export type Settings = {
  theme: ThemeId;
  /** 달력에 보이는 주 수 */
  weeks: number;
  /** 한 주의 시작: 0 = 일요일, 1 = 월요일 */
  weekStart: 0 | 1;
  /** 근무 칸에 근무시간(7h 등) 표시 */
  showHours: boolean;
  vacationMark: VacationMark;
};

export const DEFAULT_SETTINGS: Settings = {
  theme: 'christmas',
  weeks: 5,
  weekStart: 0,
  showHours: true,
  vacationMark: '😎',
};

// index.css의 @theme 색 이름과 1:1로 대응한다 (--color-<이름>)
type Palette = {
  main: string;      // 상단 바·주 버튼
  'on-main': string; // 그 위에 놓이는 글자
  'main-2': string;  // 올렸을 때
  'main-3': string;  // 눌렀을 때
  accent: string;    // 강조 글자·테두리
  ink: string;       // 본문 글자
  sub: string;
  muted: string;
  faint: string;     // 휴무일 날짜
  line: string;
  card: string;
  page: string;
  'page-2': string;
  'page-3': string;  // 달력 배경 그라데이션 끝
  today: string;
  rest: string;      // 휴무 칸
  off: string;       // 비활성 버튼
  danger: string;
  'danger-bg': string;
  'danger-line': string;
  'warn-bg': string;
  'warn-line': string;
  'warn-ink': string;
};

const LIGHT_STATUS = {
  danger: '#C8102E', 'danger-bg': '#FDF2F3', 'danger-line': '#F0D2D7',
  'warn-bg': '#FFF8E8', 'warn-line': '#E8D9A8', 'warn-ink': '#7A4A1A',
};

export const THEMES: { id: ThemeId; name: string; dark?: boolean; colors: Palette }[] = [
  {
    id: 'christmas', name: '크리스마스',
    colors: {
      main: '#B9443C', 'on-main': '#FFFFFF', 'main-2': '#A63A33', 'main-3': '#8F302A', accent: '#3F6B47',
      ink: '#3B2A1E', sub: '#75675B', muted: '#93857A', faint: '#C2B6A9',
      line: '#EADBC8', card: '#FFFFFF', page: '#FFFBF1', 'page-2': '#F7EEDF', 'page-3': '#F3F6EC',
      today: '#FCE9E2', rest: '#F8F1E6', off: '#DDD0C3', ...LIGHT_STATUS,
    },
  },
  {
    id: 'starbucks', name: '스타벅스',
    colors: {
      main: '#00704A', 'on-main': '#FFFFFF', 'main-2': '#006241', 'main-3': '#1E3932', accent: '#00704A',
      ink: '#1E3932', sub: '#66766F', muted: '#8C9A93', faint: '#BEBEB9',
      line: '#D4E9E2', card: '#FFFFFF', page: '#F7F5EF', 'page-2': '#EDEAE1', 'page-3': '#EEF4F1',
      today: '#E8F4EF', rest: '#EFEFEA', off: '#C9D6D0', ...LIGHT_STATUS,
    },
  },
  {
    id: 'ocean', name: '바다',
    colors: {
      main: '#C9E1F5', 'on-main': '#2C4A66', 'main-2': '#B8D6EF', 'main-3': '#A5C9E8', accent: '#3F759F',
      ink: '#34506A', sub: '#64798C', muted: '#8DA0B0', faint: '#BECAD4',
      line: '#DDEBF6', card: '#FFFFFF', page: '#F7FBFE', 'page-2': '#EAF3FA', 'page-3': '#F0F8FA',
      today: '#E9F4FD', rest: '#F1F5F8', off: '#DDE6EE', ...LIGHT_STATUS
    },
  },
  {
    id: 'blossom', name: '벚꽃',
    colors: {
      main: '#F9D3DF', 'on-main': '#6B3549', 'main-2': '#F5C2D2', 'main-3': '#EFAFC3', accent: '#B0567A',
      ink: '#5E3F4B', sub: '#876974', muted: '#AB929B', faint: '#D3C5CA',
      line: '#F9E3EA', card: '#FFFFFF', page: '#FFFAFB', 'page-2': '#FDF0F4', 'page-3': '#FEF5F1',
      today: '#FEF0F4', rest: '#F8F3F5', off: '#EEDFE4', ...LIGHT_STATUS
    },
  },
  {
    id: 'grape', name: '포도',
    colors: {
      main: '#DDD2F2', 'on-main': '#47396B', 'main-2': '#D0C2EC', 'main-3': '#C1B0E4', accent: '#7A62AE',
      ink: '#483F60', sub: '#736B87', muted: '#9A93AB', faint: '#C9C4D3',
      line: '#E9E3F5', card: '#FFFFFF', page: '#FBF9FE', 'page-2': '#F3EFFA', 'page-3': '#F6F7FE',
      today: '#F3EEFC', rest: '#F4F2F7', off: '#E1DCEA', ...LIGHT_STATUS
    },
  },
  {
    id: 'mono', name: '모노',
    colors: {
      main: '#E2E2E2', 'on-main': '#3A3A3A', 'main-2': '#D6D6D6', 'main-3': '#C8C8C8', accent: '#666666',
      ink: '#444444', sub: '#737373', muted: '#999999', faint: '#C6C6C6',
      line: '#E9E9E9', card: '#FFFFFF', page: '#FBFBFB', 'page-2': '#F2F2F2', 'page-3': '#F6F6F6',
      today: '#F1F1F1', rest: '#F5F5F5', off: '#DFDFDF', ...LIGHT_STATUS
    },
  },
  {
    id: 'night', name: '밤', dark: true,
    colors: {
      main: '#4A5D73', 'on-main': '#F1F5F9', 'main-2': '#566B83', 'main-3': '#405268', accent: '#A9CDEE',
      ink: '#EDF1F5', sub: '#BFC9D3', muted: '#9BA8B5', faint: '#7F8C99',
      line: '#4B5865', card: '#37424E', page: '#2C3540', 'page-2': '#43505D', 'page-3': '#313C49',
      today: '#45607C', rest: '#303A45', off: '#55616D',
      danger: '#FFB0B7', 'danger-bg': '#4D3A41', 'danger-line': '#75545C',
      'warn-bg': '#4A4433', 'warn-line': '#6E6344', 'warn-ink': '#F3DDAD',
    },
  },
];

const STORAGE_KEY = 'artifacts-app-settings-v1';

// 기본 테마를 바꿀 때 올린다. 설정은 고르지 않아도 저장되므로, 예전 기본 테마가 저장된 기기는
// 새 기본 테마로 한 번만 넘긴다. 그 뒤에 다시 고른 테마는 그대로 둔다.
const DEFAULT_THEME_VERSION = 2;
const OLD_DEFAULT_THEME: ThemeId = 'starbucks';

export function loadSettings(): Settings {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<Settings> & { themeVersion?: number };
    const d = DEFAULT_SETTINGS;
    if (s.theme === OLD_DEFAULT_THEME && (s.themeVersion ?? 1) < DEFAULT_THEME_VERSION) s.theme = d.theme;
    // 모르는 값이 들어 있으면 그 항목만 기본값으로 되돌린다
    return {
      theme: THEMES.some(t => t.id === s.theme) ? s.theme! : d.theme,
      weeks: WEEK_COUNTS.some(n => n === s.weeks) ? s.weeks! : d.weeks,
      weekStart: s.weekStart === 1 ? 1 : 0,
      showHours: typeof s.showHours === 'boolean' ? s.showHours : d.showHours,
      vacationMark: VACATION_MARKS.some(m => m === s.vacationMark) ? s.vacationMark! : d.vacationMark,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...s, themeVersion: DEFAULT_THEME_VERSION }));
  } catch {
    /* 저장 불가(용량/프라이빗 모드) 시 무시 */
  }
}

/** 테마 색을 문서 전체에 적용한다 */
export function applyTheme(id: ThemeId) {
  const theme = THEMES.find(t => t.id === id) ?? THEMES[0];
  const root = document.documentElement;
  for (const [name, value] of Object.entries(theme.colors)) {
    root.style.setProperty(`--color-${name}`, value);
  }
  root.dataset.theme = theme.id; // 테마별 장식(index.css)에서 쓴다
  root.style.colorScheme = theme.dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.colors.main);
}
