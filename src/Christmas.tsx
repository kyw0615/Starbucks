// 크리스마스 테마에서만 쓰는 그림. 색은 테마와 상관없이 고정이다.
import type { CSSProperties } from 'react';

type Props = { className?: string; style?: CSSProperties };

/** 상단 바 오른쪽의 보름달 앞을 지나는 썰매 */
export function Santa({ className, style }: Props) {
  return (
    <svg viewBox="14 0 82 40" className={className} style={style} aria-hidden="true" fill="none" strokeLinecap="round">
      <circle cx="73" cy="19" r="18" fill="#F8E3B0" />
      <path d="M33 22L28 27L25 25.5M36 23L32 29L29 28.5M42 22L47 27L45 30M44 21L51 25V28.5M46 18L49.5 15" stroke="#D9A877" strokeWidth="1.7" />
      <path d="M29 19C30 15 36 15.5 44 16C49 17 48 23 43 23.5C38 24 31 25 29 19Z" fill="#E9C196" />
      <path d="M31 19.5L26 12.5" stroke="#E9C196" strokeWidth="4.6" />
      <path d="M28 10C25 8 21 10.5 18.5 12.5C18.5 15.5 23 16 28 14.5Z" fill="#E9C196" />
      <path d="M25 9.5L24 4M24.5 6.5L21.5 4.5M27.5 9.5L29 4M28.4 6.5L31.5 5" stroke="#FFF3E0" strokeWidth="1.2" />
      <circle cx="18.6" cy="12.9" r="1.9" fill="#FF6A55" />
      <circle cx="23.4" cy="11.8" r=".7" fill="#4A2418" />
      <path d="M63 21Q50 23 33 17" stroke="#E9BE62" strokeWidth=".9" />
      <circle cx="84" cy="16.5" r="6.2" fill="#B98552" />
      <path d="M66 27C65 18 69 15 73 15C78 15 81 19 80 27Z" fill="#C9372E" />
      <circle cx="71.5" cy="12" r="4" fill="#F4CDB0" />
      <path d="M67.2 12.2C66 18 69 20.5 72 20C76 19 76.5 15 75.6 12C73 14.5 70 14.5 67.2 12.2Z" fill="#fff" />
      <path d="M67.6 10C69 3.5 75 2.5 81 8L75.6 9.6Z" fill="#C9372E" />
      <path d="M67.5 10L75.6 9.4" stroke="#fff" strokeWidth="2" />
      <circle cx="81.2" cy="8.6" r="1.9" fill="#fff" />
      <circle cx="70" cy="12" r=".6" fill="#4A2418" />
      <path d="M71 21.5H64.5" stroke="#A82C24" strokeWidth="3" />
      <circle cx="63.5" cy="21.5" r="1.7" fill="#fff" />
      <path d="M59 21C58 29 62 32 67 32H84C90 32 92 27 92 20C92 16.5 88 16.5 87.5 19C87 24 83 25.5 78 25.5H70C66 25.5 65 23 64 19.5C63 16.5 59 17 59 21Z" fill="#4F7F58" />
      <path d="M60 22C61 28 64 29.5 68 29.5H84C88 29.5 90 26 90.3 21" stroke="#E9BE62" />
      <path d="M67 32V35.5M83 32V35.5M56 33C55 35.5 57 36 59 36H88C92 36 94 34 93 31.5" stroke="#6B3A22" strokeWidth="1.5" />
    </svg>
  );
}

/** 오늘 날짜에 다는 호랑가시 */
export function Holly({ className, style }: Props) {
  return (
    <svg viewBox="0 0 30 30" className={className} style={style} aria-hidden="true">
      <g transform="rotate(45 15 15)" strokeWidth="1">
        <path d="M15 17Q12 13 8 14Q8 10 4 9Q7 6 5 2Q10 4 13 3Q13 7 17 8Q14 12 15 17Z" fill="#6F9873" stroke="#416648" />
        <path d="M16 17Q17 13 21 13Q21 9 26 9Q24 6 27 3Q21 3 19 1Q18 6 15 8Q17 12 16 17Z" fill="#8DB08D" stroke="#416648" />
        <g fill="#CF3F36" stroke="#9E332C" strokeWidth=".7">
          <circle cx="12" cy="18" r="3.8" /><circle cx="19" cy="18" r="3.8" /><circle cx="15.5" cy="23.5" r="3.8" />
        </g>
      </g>
    </svg>
  );
}

/** 쉬는 날의 머그잔 */
export function Mug({ className, style }: Props) {
  return (
    <svg viewBox="4 2 24 26" className={className} style={style} aria-hidden="true" fill="none">
      <path d="M11 10C9 7.5 13 6.5 11 4M16.5 10C14.5 7.5 18.5 6.5 16.5 4" stroke="#C9A98A" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M22 15C27 14 27 21 21.5 21" stroke="#A23C35" strokeWidth="1.3" />
      <path d="M6 13H22V19C22 24 19 26 14 26S6 24 6 19Z" fill="#D2625A" stroke="#A23C35" />
      <path d="M6.3 17L9 19L11.5 17L14 19L16.5 17L19 19L21.7 17" stroke="#fff" strokeWidth="1.2" />
    </svg>
  );
}

/** 12월 25일에 쉬면 머그잔 대신 나오는 트리 */
export function Tree({ className, style }: Props) {
  return (
    <svg viewBox="2 0 26 30" className={className} style={style} aria-hidden="true">
      <rect x="13" y="24" width="4" height="4.5" fill="#A97F5E" />
      <path d="M15 5L22 13H18.5L25 19H20.5L27 25H3L9.5 19H5L11.5 13H8Z" fill="#8DAE8C" stroke="#4F7355" strokeWidth=".9" strokeLinejoin="round" />
      <path d="M15 1L16.2 3.7L19 4L16.9 5.9L17.5 8.7L15 7.2L12.5 8.7L13.1 5.9L11 4L13.8 3.7Z" fill="#EBC87C" />
      <g fill="#C9483F">
        <circle cx="13" cy="14" r="1.2" /><circle cx="17.5" cy="18" r="1.2" /><circle cx="11" cy="21.5" r="1.2" /><circle cx="20" cy="22.5" r="1.2" />
      </g>
    </svg>
  );
}
