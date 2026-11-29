import { useMemo } from 'react';

/** 은은한 별빛 배경 (CSS 애니메이션, 렌더 비용 최소) */
export function StarField() {
  const stars = useMemo(
    () =>
      Array.from({ length: 46 }, (_, i) => {
        const x = (i * 37.7) % 100;
        const y = (i * 61.3) % 100;
        const size = i % 7 === 0 ? 2.4 : i % 3 === 0 ? 1.6 : 1;
        const delay = (i % 11) * 0.7;
        const gold = i % 5 === 0;
        return { x, y, size, delay, gold, key: i };
      }),
    [],
  );

  return (
    <svg className="starfield" aria-hidden="true" width="100%" height="100%" preserveAspectRatio="none">
      {stars.map((s) => (
        <circle
          key={s.key}
          cx={`${s.x}%`}
          cy={`${s.y}%`}
          r={s.size}
          fill={s.gold ? '#f4d896' : '#ffffff'}
          opacity={0.5}
        >
          <animate
            attributeName="opacity"
            values="0.15;0.85;0.15"
            dur={`${5 + (s.key % 5)}s`}
            begin={`${s.delay}s`}
            repeatCount="indefinite"
          />
        </circle>
      ))}
    </svg>
  );
}
