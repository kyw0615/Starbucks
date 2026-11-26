import { Fragment, useState, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode, type CSSProperties } from 'react';
import { Plus, X, Minus, CalendarDays, Trash2, Settings } from 'lucide-react';
import {
  loadInventory, saveInventory, newId, toKey, parseDate, addDays, today, daysLeft,
  formatDateInput, predictNextExpiry, pushHistory, removeLotFromItem, expiryRecords, lotStyle, lotGerms,
  formatInventoryText, parseInventoryText,
  loadSettings, saveSettings, DEFAULT_SETTINGS, IMMINENT_DAYS_RANGE, FONT_SIZE_RANGE, THEMES,
  type Inventory, type Item, type Lot, type Category, type InventorySettings, type Germ,
} from './inventory';

type Tab = 'imminent' | Category;

const TABS: { key: Tab; label: string }[] = [
  { key: 'imminent', label: '기한 임박' },
  { key: 'basic', label: '기본' },
  { key: 'promo', label: '프로모션' },
];

const CATEGORY_LABEL: Record<Category, string> = { basic: '기본', promo: '프로모션' };

const WEEKDAYS_KR = ['일', '월', '화', '수', '목', '금', '토'];

// 열린 입력 창
type Dialog =
  | { kind: 'addLot'; itemId: string }
  | { kind: 'editLot'; itemId: string; lotId: string }
  | { kind: 'addItem' }
  | { kind: 'editItem'; itemId: string }
  | { kind: 'settings' };

const sortLots = (lots: Lot[]) => [...lots].sort((a, b) => a.expiry.localeCompare(b.expiry));

export default function InventoryScreen() {
  const [inv, setInv] = useState<Inventory>(loadInventory);
  const [settings, setSettings] = useState<InventorySettings>(loadSettings);
  const [dialog, setDialog] = useState<Dialog | null>(null);

  useEffect(() => { saveInventory(inv); }, [inv]);
  useEffect(() => { saveSettings(settings); }, [settings]);

  // 기한 임박 = 기준 일수 이내로 남았거나 이미 지난 재고. 품목은 가장 급한 것부터.
  const imminent = useMemo(() => {
    const base = today();
    return inv.items
      .map(item => ({ ...item, lots: sortLots(item.lots.filter(l => daysLeft(l.expiry, base) <= settings.imminentDays)) }))
      .filter(item => item.lots.length > 0)
      .sort((a, b) => a.lots[0].expiry.localeCompare(b.lots[0].expiry));
  }, [inv, settings.imminentDays]);

  // 처음 열 때 급한 재고가 있으면 기한 임박부터 보여 준다
  const [tab, setTab] = useState<Tab>(() => (imminent.length > 0 ? 'imminent' : 'basic'));

  const updateItem = (id: string, fn: (item: Item) => Item | null) => {
    setInv(prev => ({
      items: prev.items.flatMap(it => {
        if (it.id !== id) return [it];
        const next = fn(it);
        return next ? [next] : [];
      }),
    }));
  };

  const addLot = (itemId: string, count: number, expiry: string) => {
    updateItem(itemId, it => ({
      ...it,
      lots: [...it.lots, { id: newId(), count, expiry }],
      history: pushHistory(it.history, expiry),
    }));
  };

  const editLot = (itemId: string, lotId: string, count: number, expiry: string) => {
    updateItem(itemId, it => ({
      ...it,
      lots: it.lots.map(l => (l.id === lotId ? { ...l, count, expiry } : l)),
      history: pushHistory(it.history, expiry),
    }));
  };

  const removeLot = (itemId: string, lotId: string) => {
    updateItem(itemId, it => removeLotFromItem(it, lotId));
  };

  const shown: Item[] = tab === 'imminent'
    ? imminent
    : inv.items.filter(it => it.category === tab);

  const findItem = (id: string) => inv.items.find(it => it.id === id);
  const dialogItem = dialog && 'itemId' in dialog ? findItem(dialog.itemId) : undefined;

  return (
    <>
      {/* 상단 바 — 카테고리 선택(세그먼트) + 설정.
          진한 초록 트랙 안에서 선택된 카테고리만 흰 칸으로 떠오르고,
          선택되지 않은 칸끼리는 얇은 세로선으로 나눈다. */}
      <header className="bg-[#00704A] text-white shrink-0 z-10">
        <div className="max-w-lg mx-auto flex items-center gap-2 px-3 py-2">
          <div role="tablist" aria-label="재고 카테고리" className="flex-1 flex items-stretch p-1 rounded-xl bg-[#005A3B]">
            {TABS.map((t, i) => {
              const active = tab === t.key;
              // 선택된 칸 양옆에는 구분선을 두지 않는다
              const showDivider = i > 0 && !active && tab !== TABS[i - 1].key;
              return (
                <Fragment key={t.key}>
                  {i > 0 && (
                    <span aria-hidden="true" className={'w-px my-2 shrink-0 ' + (showDivider ? 'bg-white/25' : 'bg-transparent')} />
                  )}
                  <button
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(t.key)}
                    className={
                      'flex-1 h-9 flex items-center justify-center gap-1.5 rounded-lg text-[15px] font-bold transition-colors ' +
                      (active ? 'bg-white text-[#00704A] shadow-sm' : 'text-white/80 hover:text-white')
                    }
                  >
                    {t.label}
                    {t.key === 'imminent' && imminent.length > 0 && (
                      <span className={
                        'min-w-[20px] h-[20px] px-1 rounded-full text-[12px] leading-[20px] tabular-nums ' +
                        (active ? 'bg-[#C8102E] text-white' : 'bg-white text-[#C8102E]')
                      }>
                        {imminent.length}
                      </span>
                    )}
                  </button>
                </Fragment>
              );
            })}
          </div>
          <button
            onClick={() => setDialog({ kind: 'settings' })}
            aria-label="재고 설정"
            className="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl bg-[#005A3B] text-white/90 hover:text-white transition-colors"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto bg-[#F7F5EF]" style={{ overscrollBehavior: 'contain' }}>
        <div className="max-w-lg mx-auto px-4 pt-3 pb-12">
          {/* 표 형식 — 품목이 많아도(20개 이상) 한눈에 보이도록 간격은 좁게, 줄무늬와 구분선으로 나눈다.
              글자 크기는 설정을 따른다. */}
          <section
            className="bg-white border-y border-[#D4E9E2]"
            style={{ fontSize: settings.fontSize }}
          >
            <TableHead hasAdd={tab !== 'imminent'} />

            {shown.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-[#8C9A93]">
                {tab === 'imminent' ? '비어있음' : '아래 [품목 추가]로 품목을 추가하세요'}
              </p>
            ) : (
              <ul className="divide-y divide-[#C9DCD3]">
                {shown.map(item => (
                  <ItemRow
                    key={item.id}
                    item={item}
                    settings={settings}
                    onEditItem={() => setDialog({ kind: 'editItem', itemId: item.id })}
                    onAddLot={tab === 'imminent' ? undefined : () => setDialog({ kind: 'addLot', itemId: item.id })}
                    onEditLot={lotId => setDialog({ kind: 'editLot', itemId: item.id, lotId })}
                    onRemoveLot={lotId => removeLot(item.id, lotId)}
                  />
                ))}
              </ul>
            )}
          </section>

          {tab !== 'imminent' && (
            <div className="mt-3">
            <button
              onClick={() => setDialog({ kind: 'addItem' })}
              className="w-full flex items-center justify-center gap-1.5 py-3 rounded-2xl border-2 border-dashed border-[#B9D6CB] text-[#00704A] font-bold text-sm hover:bg-white transition-colors"
            >
              <Plus className="w-4 h-4" /> 품목 추가
            </button>
            </div>
          )}
        </div>
      </main>

      {/* ── 입력 창 ── */}
      {dialog?.kind === 'addLot' && dialogItem && (
        <Sheet title={`${dialogItem.name} 재고 추가`} onClose={() => setDialog(null)}>
          <LotForm
            history={expiryRecords(dialogItem)}
            submitLabel="추가"
            onSubmit={(count, expiry) => { addLot(dialogItem.id, count, expiry); setDialog(null); }}
          />
        </Sheet>
      )}

      {dialog?.kind === 'editLot' && dialogItem && (() => {
        const lot = dialogItem.lots.find(l => l.id === dialog.lotId);
        if (!lot) return null;
        return (
          <Sheet title={`${dialogItem.name} 재고 수정`} onClose={() => setDialog(null)}>
            <LotForm
              history={expiryRecords(dialogItem)}
              initial={lot}
              submitLabel="저장"
              onSubmit={(count, expiry) => { editLot(dialogItem.id, lot.id, count, expiry); setDialog(null); }}
              onDelete={() => { removeLot(dialogItem.id, lot.id); setDialog(null); }}
            />
          </Sheet>
        );
      })()}

      {dialog?.kind === 'addItem' && (
        <Sheet title="품목 추가" onClose={() => setDialog(null)}>
          <ItemForm
            initial={{ name: '', target: 1, category: tab === 'promo' ? 'promo' : 'basic' }}
            submitLabel="추가"
            onSubmit={v => {
              setInv(prev => ({ items: [...prev.items, { id: newId(), ...v, lots: [], history: [] }] }));
              setTab(v.category);
              setDialog(null);
            }}
          />
        </Sheet>
      )}

      {dialog?.kind === 'editItem' && dialogItem && (
        <Sheet title="품목 수정" onClose={() => setDialog(null)}>
          <ItemForm
            initial={dialogItem}
            submitLabel="저장"
            onSubmit={v => { updateItem(dialogItem.id, it => ({ ...it, ...v })); setDialog(null); }}
            onDelete={() => {
              const ok = window.confirm(`"${dialogItem.name}" 품목과 재고 기록이 모두 삭제됩니다. 계속할까요?`);
              if (!ok) return;
              updateItem(dialogItem.id, () => null);
              setDialog(null);
            }}
          />
        </Sheet>
      )}

      {dialog?.kind === 'settings' && (
        <Sheet title="재고 설정" onClose={() => setDialog(null)}>
          <SettingsForm
            settings={settings}
            onChange={setSettings}
            exportText={formatInventoryText(inv.items)}
            onImport={items => { setInv({ items }); setTab('basic'); setDialog(null); }}
          />
        </Sheet>
      )}
    </>
  );
}

export function TestBadge() {
  return (
    <span className="ml-auto shrink-0 rounded bg-[#CBA258] text-[#1E3932] text-[10px] font-extrabold px-1.5 py-0.5 tracking-wider">
      TEST
    </span>
  );
}

// 품목명 | 목표 | (개수 · 유통기한) | +
// 기한 임박 탭은 + 버튼이 없으므로 그 열을 빼서 품목명 자리를 넓힌다.
// 글자 크기 설정에 맞춰 열 폭도 늘어나도록 em 단위를 쓴다 (+ 버튼만 고정 크기).
const rowGrid = (hasAdd: boolean) =>
  'grid gap-1 items-start ' +
  (hasAdd
    ? 'grid-cols-[minmax(0,1fr)_1.75em_minmax(0,12em)_2rem]'
    : 'grid-cols-[minmax(0,1fr)_1.75em_minmax(0,12em)]');
const LOT_GRID = 'grid grid-cols-[1.4em_1fr] gap-1';

// 열 제목 — 글자는 작게 고정하되 열 폭 계산(em)은 표 글자 크기를 따른다
function TableHead({ hasAdd }: { hasAdd: boolean }) {
  return (
    <div className={rowGrid(hasAdd) + ' px-2 py-2 bg-[#EEF5F1] border-b border-[#C9DFD5] font-semibold text-[#5E7A6E]'}>
      <span className="text-center text-[11px]">품목명</span>
      <span className="text-center text-[11px]">목표</span>
      <span className={LOT_GRID + ' px-1.5'}>
        <span className="text-center text-[11px]">개수</span>
        <span className="text-[11px]">유통기한</span>
      </span>
      {hasAdd && <span />}
    </div>
  );
}

type ItemRowProps = {
  item: Item;
  settings: InventorySettings;
  onEditItem: () => void;
  onAddLot?: () => void;
  onEditLot: (lotId: string) => void;
  onRemoveLot: (lotId: string) => void;
};

function ItemRow({ item, settings, onEditItem, onAddLot, onEditLot, onRemoveLot }: ItemRowProps) {
  const base = today();
  const lots = sortLots(item.lots);

  return (
    <li className={rowGrid(!!onAddLot) + ' px-2 py-1.5 even:bg-[#F1F6F3]'}>
      <button onClick={onEditItem} className="text-center min-w-0 py-1">
        <span className="block text-[1em] font-bold text-[#1E3932] leading-snug break-keep [overflow-wrap:anywhere]">{item.name}</span>
      </button>

      <span className="text-center py-1 text-[1em] font-bold text-[#1E3932] tabular-nums">{item.target}</span>

      <div className="space-y-1 min-w-0">
        {lots.length === 0 && <span className="block px-1.5 py-1 text-[0.93em] text-[#C2CCC7]">—</span>}
        {lots.map(lot => {
          const days = daysLeft(lot.expiry, base);
          const tone = lotStyle(days, settings);
          // 기한 임박(당일·지난 재고 포함)은 휴지통으로 바로 지울 수 있다 (확인 후 삭제)
          const canTrash = days <= settings.imminentDays;
          return (
            <div
              key={lot.id}
              className="relative rounded-md"
              // 여유 있는 재고는 흰 바탕 + 얇은 테두리 — 흰 줄과 줄무늬 줄 어디서나 칸이 보이도록
              style={tone ?? { background: '#FFFFFF', color: '#1E3932', boxShadow: 'inset 0 0 0 1px #D7E4DD' }}
            >
              <GermLayer germs={lotGerms(days, settings, lot.id)} />
              <button
                onClick={() => onEditLot(lot.id)}
                className={
                  'relative w-full ' + LOT_GRID + ' items-center px-1.5 py-1 text-left ' +
                  (canTrash ? 'pr-6' : '')
                }
              >
                <span className="text-center text-[1em] font-bold tabular-nums">{lot.count}</span>
                <span className="flex items-center gap-1 min-w-0">
                  <span className="font-mono text-[0.9em] tabular-nums whitespace-nowrap">{lot.expiry}</span>
                  {/* 임박하면 남은 일수 (칸 색이 붉어져도 읽히도록 흰 바탕) */}
                  {days >= 0 && days <= settings.imminentDays && (
                    <span className="shrink-0 rounded bg-white/85 px-1 text-[0.72em] font-extrabold leading-[1.5] text-[#C8102E] tabular-nums">
                      D-{days}
                    </span>
                  )}
                </span>
              </button>
              {canTrash && (
                <button
                  onClick={() => {
                    const ok = window.confirm(`${item.name} ${lot.expiry} 재고 ${lot.count}개를 삭제할까요?`);
                    if (ok) onRemoveLot(lot.id);
                  }}
                  aria-label={`${lot.expiry} 재고 삭제`}
                  className="absolute right-0.5 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center rounded-full"
                >
                  <span className="w-5 h-5 flex items-center justify-center rounded-full bg-white/70">
                    <Trash2 className="w-3 h-3" />
                  </span>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {onAddLot ? (
        <button
          onClick={onAddLot}
          aria-label={`${item.name} 재고 추가`}
          className="w-8 h-8 mx-auto flex items-center justify-center rounded-full border border-[#D4E9E2] text-[#00704A] hover:bg-[#F7F5EF] active:bg-[#D4E9E2] transition-colors"
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} />
        </button>
      ) : null}
    </li>
  );
}

// 세균 테마 — 칸 위에 웃는 파스텔 아기 세균을 흩뿌린다.
// 크기는 em이라 글자 크기 설정을 따르고, 글자 뒤에 깔린다.
const GERM_COLORS = ['#9EE3C4', '#FFB8CB', '#C7B5FF', '#FFDD80', '#9DD6FF'];
const GERM_BUMPS = [0, 60, 120, 180, 240, 300].map(deg => {
  const r = (deg * Math.PI) / 180;
  return { cx: 12 + Math.cos(r) * 8.6, cy: 12 + Math.sin(r) * 8.6 };
});

function BabyGerm({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em">
      {GERM_BUMPS.map((b, i) => <circle key={i} cx={b.cx} cy={b.cy} r="2.3" fill={color} />)}
      <circle cx="12" cy="12" r="8" fill={color} />
      <circle cx="9.2" cy="11" r="1.35" fill="#3B3B3B" />
      <circle cx="14.8" cy="11" r="1.35" fill="#3B3B3B" />
      <circle cx="9.6" cy="10.5" r=".45" fill="#fff" />
      <circle cx="15.2" cy="10.5" r=".45" fill="#fff" />
      <ellipse cx="7.6" cy="13.6" rx="1.3" ry=".8" fill="#FF8FA8" opacity=".55" />
      <ellipse cx="16.4" cy="13.6" rx="1.3" ry=".8" fill="#FF8FA8" opacity=".55" />
      <path d="M10 13.9 Q12 15.8 14 13.9" stroke="#3B3B3B" strokeWidth="1" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function GermLayer({ germs }: { germs: Germ[] }) {
  if (germs.length === 0) return null;
  return (
    <span aria-hidden="true" className="absolute inset-0 overflow-hidden rounded-[inherit] pointer-events-none">
      {germs.map((g, i) => (
        <span
          key={i}
          className="absolute leading-none opacity-90"
          style={{
            left: `${g.x}%`,
            top: `${g.y}%`,
            fontSize: `${g.size}em`,
            transform: `translate(-50%, -50%) rotate(${g.rotate}deg)`,
          }}
        >
          <BabyGerm color={GERM_COLORS[g.color]} />
        </span>
      ))}
    </span>
  );
}

// ── 입력 창 틀 ──
// 화면 위쪽에 띄운다. 아래에 붙이면 숫자 키보드가 올라올 때 입력칸을 가린다.
function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1E3932]/35 flex items-start justify-center px-3"
      style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={title}
        className="w-full max-w-lg bg-white rounded-2xl shadow-xl p-5 max-h-[88dvh] overflow-y-auto"
        style={{ overscrollBehavior: 'contain' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-[#1E3932] truncate">{title}</h2>
          <button onClick={onClose} aria-label="닫기" className="-mr-1 p-1 rounded-full text-[#8C9A93] hover:bg-[#F7F5EF]">
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const field =
  'w-full p-3 bg-[#F7F5EF] border border-[#D4E9E2] rounded-xl text-base text-[#1E3932] ' +
  'placeholder:text-[#8C9A93] focus:outline-none focus:ring-2 focus:ring-[#00704A] focus:border-transparent';
const primaryBtn =
  'flex-1 bg-[#00704A] hover:bg-[#006241] active:bg-[#1E3932] disabled:bg-[#C9D6D0] disabled:cursor-not-allowed ' +
  'text-white font-bold py-3 rounded-full transition-colors';
const dangerBtn =
  'shrink-0 flex items-center justify-center w-12 rounded-full border border-[#F0D2D7] text-[#C8102E] hover:bg-[#FDF2F3] transition-colors';
const label = 'block text-[13px] font-bold text-[#1E3932] mb-2';

// 개수 버튼 — 화면 폭에 맞춰 최소 5개, 최대 10개
const COUNT_MIN = 5;
const COUNT_MAX = 10;
const COUNT_BTN_MIN_W = 40;
const COUNT_GAP = 8;

// 날짜 목록 범위 (추정 날짜 기준)
const LIST_BEFORE = 14;
const LIST_AFTER = 28;

type LotFormProps = {
  history: string[];
  initial?: { count: number; expiry: string };
  submitLabel: string;
  onSubmit: (count: number, expiry: string) => void;
  onDelete?: () => void;
};

function LotForm({ history, initial, submitLabel, onSubmit, onDelete }: LotFormProps) {
  const [count, setCount] = useState<number | null>(initial?.count ?? null);
  const [expiry, setExpiry] = useState(initial?.expiry ?? '');
  const [listOpen, setListOpen] = useState(false);

  // 폭을 재서 개수 버튼 수를 정한다
  const countBoxRef = useRef<HTMLDivElement>(null);
  const [countSlots, setCountSlots] = useState(COUNT_MIN);
  useLayoutEffect(() => {
    const el = countBoxRef.current;
    if (!el) return;
    const apply = (w: number) => {
      if (w <= 0) return;
      const n = Math.floor((w + COUNT_GAP) / (COUNT_BTN_MIN_W + COUNT_GAP));
      setCountSlots(Math.min(COUNT_MAX, Math.max(COUNT_MIN, n)));
    };
    apply(el.getBoundingClientRect().width);
    const ro = new ResizeObserver(([e]) => apply(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // 기존 재고의 개수가 버튼 범위를 넘으면 그 값도 버튼으로 남긴다
  const counts = Array.from({ length: countSlots }, (_, i) => i + 1);
  if (count && count > countSlots) counts.push(count);

  const valid = parseDate(expiry) !== null;
  const showInvalid = expiry.length === 10 && !valid;

  return (
    <div className="space-y-5">
      <div>
        <span className={label}>개수</span>
        <div ref={countBoxRef} className="flex" style={{ gap: COUNT_GAP }}>
          {counts.map(n => (
            <button
              key={n}
              onClick={() => setCount(n)}
              className={
                'flex-1 h-11 rounded-xl border text-[16px] font-bold tabular-nums transition-colors ' +
                (count === n
                  ? 'bg-[#00704A] border-[#00704A] text-white'
                  : 'bg-[#F7F5EF] border-[#D4E9E2] text-[#1E3932] hover:bg-[#EDEAE1]')
              }
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className={label} htmlFor="lot-expiry">유통기한</label>
        <div className="relative">
          <input
            id="lot-expiry"
            value={expiry}
            onChange={e => setExpiry(formatDateInput(e.target.value))}
            onFocus={() => setListOpen(false)}
            inputMode="numeric"
            autoComplete="off"
            placeholder="YYYY-MM-DD"
            className={field + ' font-mono tabular-nums pr-12'}
          />
          <button
            onClick={() => setListOpen(o => !o)}
            aria-label="날짜 목록에서 고르기"
            aria-expanded={listOpen}
            className={
              'absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-lg transition-colors ' +
              (listOpen ? 'bg-[#00704A] text-white' : 'text-[#00704A] hover:bg-[#D4E9E2]')
            }
          >
            <CalendarDays className="w-5 h-5" />
          </button>
        </div>
        {showInvalid && <p className="mt-1.5 text-[12px] text-[#C8102E]">없는 날짜입니다. 다시 확인해 주세요.</p>}
        {listOpen && (
          <DateList
            center={parseDate(expiry) ?? predictNextExpiry(history)}
            predicted={history.length > 0 ? predictNextExpiry(history) : null}
            selected={valid ? expiry : ''}
            onPick={d => { setExpiry(d); setListOpen(false); }}
          />
        )}
      </div>

      <div className="flex gap-2">
        {onDelete && (
          <button onClick={onDelete} aria-label="이 재고 삭제" className={dangerBtn}>
            <Trash2 className="w-4 h-4" />
          </button>
        )}
        <button
          onClick={() => count && valid && onSubmit(count, expiry)}
          disabled={!count || !valid}
          className={primaryBtn}
        >
          {submitLabel}
        </button>
      </div>
    </div>
  );
}

// 날짜 목록 — 달력보다 제품에 찍힌 날짜와 맞춰 보기 쉽다. 추정 날짜가 가운데 오도록 스크롤해 둔다.
function DateList({ center, predicted, selected, onPick }: {
  center: Date;
  predicted: Date | null;
  selected: string;
  onPick: (d: string) => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const centerKey = toKey(center);
  const predictedKey = predicted ? toKey(predicted) : '';
  const base = today();

  const dates = useMemo(
    () => Array.from({ length: LIST_BEFORE + LIST_AFTER + 1 }, (_, i) => addDays(center, i - LIST_BEFORE)),
    // 같은 날짜면 목록을 다시 만들 필요가 없다
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [centerKey]
  );

  useLayoutEffect(() => {
    const box = boxRef.current;
    const el = box?.querySelector<HTMLElement>(`[data-date="${centerKey}"]`);
    if (box && el) box.scrollTop = el.offsetTop - box.clientHeight / 2 + el.offsetHeight / 2;
  }, [centerKey]);

  return (
    <div
      ref={boxRef}
      className="relative mt-2 max-h-64 overflow-y-auto rounded-xl border border-[#D4E9E2] bg-white"
      style={{ overscrollBehavior: 'contain' }}
    >
      {dates.map(d => {
        const key = toKey(d);
        const dow = d.getDay();
        const left = daysLeft(key, base);
        const isSel = key === selected;
        const isPred = key === predictedKey;
        return (
          <button
            key={key}
            data-date={key}
            onClick={() => onPick(key)}
            className={
              'w-full flex items-center gap-2 px-3 py-2.5 border-b border-[#F0F3F1] last:border-b-0 text-left transition-colors ' +
              (isSel ? 'bg-[#00704A] text-white' : isPred ? 'bg-[#E8F4EF]' : 'hover:bg-[#F7F5EF]') +
              (d.getDate() === 1 && !isSel ? ' border-t-2 border-t-[#D4E9E2]' : '')
            }
          >
            <span className="font-mono text-[15px] tabular-nums">{key}</span>
            <span className={
              'text-[12px] font-semibold ' +
              (isSel ? 'text-white/85' : dow === 0 ? 'text-[#C8102E]' : dow === 6 ? 'text-[#00704A]' : 'text-[#8C9A93]')
            }>
              {WEEKDAYS_KR[dow]}
            </span>
            {isPred && (
              <span className={
                'text-[10px] font-bold rounded-full px-1.5 py-0.5 ' +
                (isSel ? 'bg-white/20 text-white' : 'bg-[#00704A] text-white')
              }>
                예상
              </span>
            )}
            <span className={'ml-auto text-[11px] tabular-nums ' + (isSel ? 'text-white/80' : 'text-[#8C9A93]')}>
              {left === 0 ? '오늘' : left > 0 ? `D-${left}` : `${-left}일 지남`}
            </span>
          </button>
        );
      })}
    </div>
  );
}

type ItemValues = { name: string; target: number; category: Category };

function ItemForm({ initial, submitLabel, onSubmit, onDelete }: {
  initial: ItemValues;
  submitLabel: string;
  onSubmit: (v: ItemValues) => void;
  onDelete?: () => void;
}) {
  const [name, setName] = useState(initial.name);
  const [target, setTarget] = useState(String(initial.target));
  const [category, setCategory] = useState<Category>(initial.category);

  const targetNum = Number(target);
  const valid = name.trim() !== '' && Number.isInteger(targetNum) && targetNum >= 0;
  const step = (d: number) => setTarget(String(Math.max(0, (Number(target) || 0) + d)));

  return (
    <div className="space-y-5">
      <div>
        <label className={label} htmlFor="item-name">품목명</label>
        <input
          id="item-name"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="예) 커피 베이스"
          maxLength={30}
          className={field}
        />
      </div>

      <div>
        <label className={label} htmlFor="item-target">목표수량</label>
        <div className="flex items-center gap-2">
          <button onClick={() => step(-1)} aria-label="목표수량 줄이기" className="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl border border-[#D4E9E2] text-[#00704A] hover:bg-[#F7F5EF]">
            <Minus className="w-4 h-4" />
          </button>
          <input
            id="item-target"
            value={target}
            onChange={e => setTarget(e.target.value.replace(/\D/g, '').slice(0, 3))}
            inputMode="numeric"
            className={field + ' text-center font-bold tabular-nums'}
          />
          <button onClick={() => step(1)} aria-label="목표수량 늘리기" className="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl border border-[#D4E9E2] text-[#00704A] hover:bg-[#F7F5EF]">
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div>
        <span className={label}>카테고리</span>
        <div className="flex gap-2">
          {(['basic', 'promo'] as Category[]).map(c => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={
                'flex-1 h-11 rounded-xl border text-[14px] font-bold transition-colors ' +
                (category === c
                  ? 'bg-[#00704A] border-[#00704A] text-white'
                  : 'bg-[#F7F5EF] border-[#D4E9E2] text-[#1E3932] hover:bg-[#EDEAE1]')
              }
            >
              {CATEGORY_LABEL[c]}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2">
        {onDelete && (
          <button onClick={onDelete} aria-label="품목 삭제" className={dangerBtn}>
            <Trash2 className="w-4 h-4" />
          </button>
        )}
        <button
          onClick={() => valid && onSubmit({ name: name.trim(), target: targetNum, category })}
          disabled={!valid}
          className={primaryBtn}
        >
          {submitLabel}
        </button>
      </div>
    </div>
  );
}

// ── 설정 ──
// 바꾸는 즉시 목록에 반영되고 저장된다 (저장 버튼 없음)

function Stepper({ value, min, max, unit, onChange, label: aria }: {
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (v: number) => void;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label={`${aria} 줄이기`}
        className="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl border border-[#D4E9E2] text-[#00704A] hover:bg-[#F7F5EF] disabled:opacity-35"
      >
        <Minus className="w-4 h-4" />
      </button>
      <span className="flex-1 h-11 flex items-center justify-center rounded-xl bg-[#F7F5EF] border border-[#D4E9E2] text-base font-bold text-[#1E3932] tabular-nums">
        {value}{unit}
      </span>
      <button
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label={`${aria} 늘리기`}
        className="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl border border-[#D4E9E2] text-[#00704A] hover:bg-[#F7F5EF] disabled:opacity-35"
      >
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
}

function ColorRow({ title, value, onChange }: { title: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center gap-3 py-1.5 cursor-pointer">
      <input
        type="color"
        value={value}
        onChange={e => onChange(e.target.value.toUpperCase())}
        className="w-10 h-10 shrink-0 rounded-lg border border-[#D4E9E2] bg-white p-0.5 cursor-pointer"
      />
      <span className="flex-1 text-[14px] text-[#1E3932]">{title}</span>
      <span className="font-mono text-[12px] text-[#8C9A93]">{value}</span>
    </label>
  );
}

// 남은 날짜별 색을 한 줄 막대로 — 여유 · 기준일 … 당일 · 지남
function ColorBarPreview({ settings }: { settings: InventorySettings }) {
  const n = settings.imminentDays;
  const segs: { label: string; days: number; style: CSSProperties }[] = [
    { label: '여유', days: Infinity, style: { background: '#FFFFFF' } },
    ...Array.from({ length: n + 1 }, (_, i) => {
      const days = n - i;
      return { label: `D-${days}`, days, style: lotStyle(days, settings)! };
    }),
    { label: '지남', days: -1, style: lotStyle(-1, settings)! },
  ];
  // 칸이 많으면 이름은 양 끝과 당일만
  const showLabel = (i: number) =>
    segs.length <= 10 || i === 0 || i === 1 || i === segs.length - 2 || i === segs.length - 1;

  return (
    <div>
      <div className="flex gap-px h-10 rounded-lg overflow-hidden border border-[#D4E9E2] bg-[#D4E9E2]">
        {segs.map((seg, i) => (
          <div key={i} className="relative flex-1 text-[16px]" style={{ ...seg.style, boxShadow: undefined }}>
            <GermLayer germs={lotGerms(seg.days, settings, `bar${seg.days}`)} />
          </div>
        ))}
      </div>
      <div className="flex mt-1">
        {segs.map((seg, i) => (
          <span key={i} className="flex-1 min-w-0 text-center text-[10px] font-semibold text-[#8C9A93] tabular-nums whitespace-nowrap overflow-visible">
            {showLabel(i) ? seg.label : ''}
          </span>
        ))}
      </div>
    </div>
  );
}

function SettingsForm({ settings, onChange, exportText, onImport }: {
  settings: InventorySettings;
  onChange: (s: InventorySettings) => void;
  exportText: string;
  onImport: (items: Item[]) => void;
}) {
  const set = (patch: Partial<InventorySettings>) => onChange({ ...settings, ...patch });

  // 글자 크기 미리보기용 한 줄 — 기한 임박 색과 D-n까지 보이도록 기준일 절반쯤 남은 재고
  const sample: Item = {
    id: 'preview',
    name: '커피베이스',
    category: 'basic',
    target: 2,
    lots: [{ id: 'preview-lot', count: 2, expiry: toKey(addDays(today(), Math.ceil(settings.imminentDays / 2))) }],
    history: [],
  };
  const noop = () => {};

  return (
    <div className="space-y-6">
      <section>
        <span className={label}>기한 임박 기준</span>
        <Stepper
          label="기한 임박 기준"
          value={settings.imminentDays}
          min={IMMINENT_DAYS_RANGE[0]}
          max={IMMINENT_DAYS_RANGE[1]}
          unit="일 전부터"
          onChange={v => set({ imminentDays: v })}
        />
      </section>

      <section>
        <span className={label}>색상</span>
        {/* 테마 — 누르면 세 색과 표현 방식이 한 번에 바뀐다. 아래에서 색을 하나씩 더 고칠 수 있다.
            견본은 실제 목록처럼 D-5 … 당일 · 지남 순서의 칸으로 보여 준다. */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          {THEMES.map(p => {
            const active = p.effect === settings.effect
              && p.colors.farColor === settings.farColor
              && p.colors.nearColor === settings.nearColor
              && p.colors.expiredColor === settings.expiredColor;
            const swatch = { ...settings, ...p.colors, effect: p.effect, imminentDays: 5 };
            return (
              <button
                key={p.name}
                onClick={() => set({ ...p.colors, effect: p.effect })}
                aria-pressed={active}
                className={
                  'rounded-xl border-2 p-2 text-left transition-colors ' +
                  (active ? 'border-[#00704A] bg-[#F1F8F4]' : 'border-transparent bg-[#F7F5EF] hover:border-[#D4E9E2]')
                }
              >
                <span className="flex gap-0.5">
                  {[5, 4, 3, 2, 1, 0, -1].map(d => (
                    <span
                      key={d}
                      className="relative flex-1 h-6 text-[12px] first:rounded-l-md last:rounded-r-md"
                      style={{ ...lotStyle(d, swatch)!, boxShadow: 'inset 0 0 0 1px rgba(30,57,50,.08)' }}
                    >
                      <GermLayer germs={lotGerms(d, swatch, `${p.name}${d}`)} />
                    </span>
                  ))}
                </span>
                <span className="mt-1.5 flex items-center justify-between">
                  <span className="text-[13px] font-bold text-[#1E3932]">{p.name}</span>
                  {active && <span className="text-[11px] font-bold text-[#00704A]">사용 중</span>}
                </span>
              </button>
            );
          })}
        </div>
        <ColorRow title={`${settings.imminentDays}일 남았을 때`} value={settings.farColor} onChange={v => set({ farColor: v })} />
        <ColorRow title="당일" value={settings.nearColor} onChange={v => set({ nearColor: v })} />
        {/* 모래시계는 지나도 가득 찬 그대로라 지난 재고 색을 쓰지 않는다 */}
        {settings.effect !== 'hourglass' && (
          <ColorRow title="지난 재고" value={settings.expiredColor} onChange={v => set({ expiredColor: v })} />
        )}
        <div className="mt-3">
          <ColorBarPreview settings={settings} />
        </div>
      </section>

      <section>
        <span className={label}>글자 크기</span>
        <Stepper
          label="글자 크기"
          value={settings.fontSize}
          min={FONT_SIZE_RANGE[0]}
          max={FONT_SIZE_RANGE[1]}
          unit="px"
          onChange={v => set({ fontSize: v })}
        />
        {/* 실제 목록과 같은 모양의 한 줄 (눌러도 동작하지 않음). 실제 목록 폭에 가깝도록 창 좌우 끝까지 쓴다 */}
        <div
          className="mt-3 -mx-5 border-y border-[#D4E9E2] overflow-hidden pointer-events-none"
          style={{ fontSize: settings.fontSize }}
          aria-hidden="true"
        >
          <TableHead hasAdd />
          <ul>
            <ItemRow
              item={sample}
              settings={settings}
              onEditItem={noop}
              onAddLot={noop}
              onEditLot={noop}
              onRemoveLot={noop}
            />
          </ul>
        </div>
      </section>

      <button
        onClick={() => onChange(DEFAULT_SETTINGS)}
        className="w-full text-[13px] font-semibold text-[#8C9A93] hover:text-[#1E3932] py-2"
      >
        기본값으로 되돌리기
      </button>

      <TransferPanel exportText={exportText} onImport={onImport} />
    </div>
  );
}

// ── 재고 옮기기 (폰을 바꿀 때 한 번 쓰는 기능) ──
// 펼치면 지금 재고가 텍스트로 들어 있다 → 그대로 복사하면 내보내기,
// 다른 기기에서 복사한 텍스트로 바꿔 넣고 버튼을 누르면 가져오기(지금 재고를 덮어씀).
function TransferPanel({ exportText, onImport }: { exportText: string; onImport: (items: Item[]) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(exportText);
  const result = useMemo(() => (text.trim() && text !== exportText ? parseInventoryText(text) : null), [text, exportText]);

  if (!open) {
    return (
      <button
        onClick={() => { setText(exportText); setOpen(true); }}
        className="w-full text-[12px] text-[#8C9A93] underline underline-offset-2 -mt-4"
      >
        재고 옮기기 (가져오기 · 내보내기)
      </button>
    );
  }

  const ok = result && result.items.length > 0;
  return (
    <section className="-mt-2 space-y-2">
      <p className="text-[11px] text-[#8C9A93] leading-relaxed">
        내보내기: 아래 텍스트를 전부 복사하세요. 가져오기: 다른 기기에서 복사한 텍스트로 바꿔 넣고 버튼을 누르세요.
      </p>
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        spellCheck={false}
        className={field + ' h-48 font-mono text-[12px] leading-relaxed resize-none'}
      />
      {result && (
        <p className={'text-[11px] leading-relaxed ' + (ok && result.errors.length === 0 ? 'text-[#1E3932]' : 'text-[#8A4B1F]')}>
          품목 {result.items.length}개 · 재고 {result.lotCount}건 인식
          {result.errors.length > 0 && <> · 못 읽은 줄 {result.errors.length}개 ({result.errors[0]})</>}
        </p>
      )}
      <button
        onClick={() => {
          if (!ok) return;
          if (window.confirm('지금 재고를 모두 지우고 붙여넣은 내용으로 바꿉니다. 계속할까요?')) onImport(result.items);
        }}
        disabled={!ok}
        className="w-full h-10 rounded-full border border-[#D4E9E2] text-[13px] font-bold text-[#00704A] disabled:opacity-40 disabled:cursor-not-allowed"
      >
        이 내용으로 가져오기
      </button>
    </section>
  );
}
