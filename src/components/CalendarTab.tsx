import { useState } from 'react';
import { STYLE_BY_ID } from '../lib/engine';
import { monthMatrix, dreamsOnDay, streakDays, type DreamRecord } from '../lib/records';
import { IconChevron, IconClose, IconMoon, IconShare, IconStar } from './Icons';
import { Sheet } from './Sheet';

interface Props {
  dreams: DreamRecord[];
  onMakeCard: (record: DreamRecord) => void;
  onGoCapture: () => void;
}

const DOW = ['일', '월', '화', '수', '목', '금', '토'];

export function CalendarTab({ dreams, onMakeCard, onGoCapture }: Props) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selected, setSelected] = useState<string | null>(null);

  const rows = monthMatrix(year, month);
  const streak = streakDays(dreams);
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;

  const byDay = new Map<string, DreamRecord[]>();
  for (const d of dreams) {
    const arr = byDay.get(d.dateKey) ?? [];
    arr.push(d);
    byDay.set(d.dateKey, arr);
  }

  function shift(delta: number) {
    const next = new Date(year, month + delta, 1);
    setYear(next.getFullYear());
    setMonth(next.getMonth());
  }

  const selectedDreams = selected ? dreamsOnDay(dreams, selected) : [];

  return (
    <div className="page">
      <div className="topbar">
        <div className="brand-text">
          <h1>꿈 달력</h1>
          <p>기억은 흐려져도, 기록은 남아요</p>
        </div>
        <div className="icon-btn" aria-hidden="true">
          <IconMoon size={19} />
        </div>
      </div>

      <section className="glass cal-head">
        <div className="row-between">
          <span className="date-chip">
            <IconStar size={15} /> 꿈 기록 현황
          </span>
          <span className="small muted">총 {dreams.length}개의 꿈</span>
        </div>
        <div className="cal-stats">
          <div className="stat">
            <div className="stat-label">
              <IconMoon size={12} /> 연속 기록
            </div>
            <div className="stat-value">
              {streak}
              <em>일</em>
            </div>
          </div>
          <div className="stat">
            <div className="stat-label">
              <IconStar size={12} /> 기록한 꿈
            </div>
            <div className="stat-value">
              {dreams.length}
              <em>개</em>
            </div>
          </div>
        </div>
      </section>

      <section className="glass" style={{ paddingBottom: 4 }}>
        <div className="cal-nav">
          <button className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => shift(-1)} aria-label="이전 달">
            <IconChevron size={16} style={{ transform: 'rotate(180deg)' }} />
          </button>
          <strong>
            {year}년 {month + 1}월
          </strong>
          <button className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => shift(1)} aria-label="다음 달">
            <IconChevron size={16} />
          </button>
        </div>
        <div className="cal-dow">
          {DOW.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="cal-grid" data-testid="calendar-grid">
          {rows.flat().map((key, i) => {
            if (!key) return <div className="day-cell empty" key={`e-${i}`} />;
            const items = byDay.get(key) ?? [];
            const dayNum = Number(key.slice(-2));
            const first = items[0];
            const isToday = key === todayKey;
            return (
              <button
                key={key}
                className={`day-cell ${items.length ? 'has-dream' : 'empty-day'} ${isToday ? 'today' : ''}`}
                onClick={() => setSelected(key)}
                aria-label={`${key} ${items.length ? `꿈 ${items.length}개` : '기록 없음'}`}
                data-testid={`day-${key}`}
              >
                {first?.thumb ? <img src={first.thumb} alt="" loading="lazy" /> : null}
                <span className="day-num">{dayNum}</span>
                {items.length > 0 && <span className="day-star">★</span>}
              </button>
            );
          })}
        </div>
        <div className="cal-legend">
          <span>★ 꿈 기록</span>
          <span>오늘</span>
        </div>
      </section>

      {dreams.length === 0 && (
        <section className="glass">
          <div className="empty-state">
            <span className="emoji">🌙</span>
            아직 기록한 꿈이 없어요.
            <br />
            오늘 꾼 꿈부터 그림으로 남겨보세요.
            <div style={{ marginTop: 16 }}>
              <button className="btn-gold" onClick={onGoCapture}>
                꿈 기록하러 가기
              </button>
            </div>
          </div>
        </section>
      )}

      {selected && (
        <Sheet onClose={() => setSelected(null)} label={`${selected} 꿈 상세`}>
            <div className="modal-head">
              <div>
                <h3>{selected.replace(/-/g, '.')}의 꿈</h3>
                <p>{selectedDreams.length ? `${selectedDreams.length}개의 꿈을 기록했어요` : '기록이 없는 날이에요'}</p>
              </div>
              <button className="close-btn" onClick={() => setSelected(null)} aria-label="닫기">
                <IconClose size={16} />
              </button>
            </div>

            {selectedDreams.length === 0 && (
              <div className="empty-state" style={{ padding: '30px 10px' }}>
                <span className="emoji">✧</span>
                이 날은 꿈을 남기지 않았어요.
                <div style={{ marginTop: 14 }}>
                  <button
                    className="btn-gold"
                    onClick={() => {
                      setSelected(null);
                      onGoCapture();
                    }}
                  >
                    오늘의 꿈 기록하기
                  </button>
                </div>
              </div>
            )}

            {selectedDreams.map((d) => (
              <div key={d.id} style={{ marginBottom: 14 }}>
                <div style={{ borderRadius: 18, overflow: 'hidden', aspectRatio: '3 / 4', border: '1px solid rgba(255,255,255,0.12)' }}>
                  <img
                    src={d.thumb ?? d.imageUrl}
                    alt={d.analysis.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </div>
                <h4 style={{ marginTop: 11, fontSize: 15, fontWeight: 800, lineHeight: 1.45 }}>{d.analysis.title}</h4>
                <div className="meta-badges">
                  <span className="badge gold">{d.analysis.luck}점 · {d.analysis.luckLabel}</span>
                  <span className="badge">{d.mood}</span>
                  <span className="badge">{STYLE_BY_ID[d.style]?.name}</span>
                </div>
                <p className="panel-body" style={{ marginTop: 10, fontSize: 12.5 }}>
                  {d.analysis.oneLine}
                  {'\n\n'}
                  {d.analysis.psychology}
                </p>
                <div className="tag-wrap">
                  {d.analysis.tags.slice(0, 4).map((t) => (
                    <span className="tag" key={t}>
                      #{t}
                    </span>
                  ))}
                </div>
                <button
                  className="btn-ghost"
                  style={{ width: '100%', marginTop: 12 }}
                  onClick={() => {
                    setSelected(null);
                    onMakeCard(d);
                  }}
                >
                  <IconShare size={14} /> 꿈 카드 만들기
                </button>
              </div>
            ))}
        </Sheet>
      )}
    </div>
  );
}
