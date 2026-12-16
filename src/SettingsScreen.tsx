import type { ReactNode } from 'react';
import { Check, Palette, CalendarDays } from 'lucide-react';
import {
  THEMES, VACATION_MARKS, WEEK_COUNTS, DEFAULT_SETTINGS,
  type Settings,
} from './settings';

const card = 'bg-card rounded-2xl border border-line shadow-sm p-5';

/** 몇 가지 중 하나를 고르는 버튼 줄 */
function Choice<T extends string | number>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: { value: T; label: string; ariaLabel?: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={label}>
      <div className="text-[13px] font-semibold text-ink mb-1.5">{label}</div>
      <div className="flex gap-1 p-1 bg-page border border-line rounded-xl">
        {options.map(o => (
          <button
            key={o.value}
            onClick={() => onChange(o.value)}
            aria-pressed={o.value === value}
            aria-label={o.ariaLabel}
            className={
              'flex-1 min-w-0 h-9 rounded-lg text-[13px] font-bold whitespace-nowrap transition-colors ' +
              (o.value === value ? 'bg-main text-on-main' : 'text-sub')
            }
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

type Props = {
  settings: Settings;
  onChange: (s: Settings) => void;
  /** 그룹 공유 · 누적 스케줄 */
  children: ReactNode;
};

export default function SettingsScreen({ settings, onChange, children }: Props) {
  const set = (patch: Partial<Settings>) => onChange({ ...settings, ...patch });
  const isDefault = (Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[])
    .every(k => settings[k] === DEFAULT_SETTINGS[k]);

  return (
    <div className="max-w-lg mx-auto px-4 pt-4 pb-12 space-y-4">
      <section className={card}>
        <h2 className="font-bold text-ink mb-3 flex items-center gap-2">
          <Palette className="w-4 h-4 text-accent" /> 테마
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {THEMES.map(({ id, name, colors: c }) => {
            const on = id === settings.theme;
            return (
              <button
                key={id}
                onClick={() => set({ theme: id })}
                aria-pressed={on}
                className={'rounded-xl border-2 p-1.5 transition-colors ' + (on ? 'border-accent' : 'border-line')}
              >
                {/* 작은 달력 모양 미리보기 */}
                <span
                  aria-hidden="true"
                  className="block rounded-md overflow-hidden"
                  style={{ background: c.page, boxShadow: `inset 0 0 0 1px ${c.line}` }}
                >
                  <span className="block h-3" style={{ background: c.main }} />
                  <span className="grid grid-cols-4 gap-1 p-1.5">
                    {[c.card, c.card, c.rest, c.card, c.rest, c.today, c.card, c.card].map((bg, i) => (
                      <span
                        key={i}
                        className="h-4 rounded-[3px]"
                        style={{ background: bg, boxShadow: `inset 0 0 0 ${i === 5 ? 1.5 : 1}px ${i === 5 ? c.accent : c.line}` }}
                      />
                    ))}
                  </span>
                </span>
                <span className="mt-1.5 flex items-center justify-center gap-1 text-[12px] font-bold text-ink">
                  {on && <Check className="w-3.5 h-3.5 text-accent" />}{name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className={card}>
        <h2 className="font-bold text-ink mb-3 flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-accent" /> 달력 표시
        </h2>
        <div className="space-y-4">
          <Choice
            label="표시할 주"
            value={settings.weeks}
            options={WEEK_COUNTS.map(n => ({ value: n, label: `${n}주` }))}
            onChange={weeks => set({ weeks })}
          />
          <Choice
            label="한 주의 시작"
            value={settings.weekStart}
            options={[{ value: 0, label: '일요일' }, { value: 1, label: '월요일' }]}
            onChange={v => set({ weekStart: v === 1 ? 1 : 0 })}
          />
          <Choice
            label="근무시간"
            value={settings.showHours ? 'on' : 'off'}
            options={[{ value: 'on', label: '표시' }, { value: 'off', label: '숨김' }]}
            onChange={v => set({ showHours: v === 'on' })}
          />
          <Choice
            label="휴가 표시"
            value={settings.vacationMark}
            options={VACATION_MARKS.map(m => ({ value: m, label: m === 'text' ? '글자' : m }))}
            onChange={vacationMark => set({ vacationMark })}
          />
        </div>
        <button
          onClick={() => onChange(DEFAULT_SETTINGS)}
          disabled={isDefault}
          className="mt-4 w-full text-[12px] font-semibold text-sub disabled:opacity-45 py-1.5"
        >
          테마와 달력 표시를 기본값으로
        </button>
      </section>

      {children}
    </div>
  );
}
