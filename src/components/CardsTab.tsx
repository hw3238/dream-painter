import { useState } from 'react';
import type { DreamRecord } from '../lib/records';
import { DreamResult } from './DreamResult';
import { IconCards, IconClose, IconShare } from './Icons';
import { Sheet } from './Sheet';

interface Props {
  dreams: DreamRecord[];
  plan: 'free' | 'pro';
  onOpenPro: (reason?: string) => void;
  onMakeCard: (record: DreamRecord) => void;
  onGoCapture: () => void;
}

export function CardsTab({ dreams, plan, onOpenPro, onMakeCard, onGoCapture }: Props) {
  const [detail, setDetail] = useState<DreamRecord | null>(null);

  return (
    <div className="page">
      <div className="topbar">
        <div className="brand-text">
          <h1>꿈 카드</h1>
          <p>그림으로 남긴 꿈의 기록</p>
        </div>
        <div className="icon-btn" aria-hidden="true">
          <IconCards size={19} />
        </div>
      </div>

      {dreams.length === 0 ? (
        <section className="glass">
          <div className="empty-state">
            <span className="emoji">✦</span>
            아직 꿈 카드가 없어요.
            <br />
            꿈을 기록하면 그림과 함께 카드로 남을 수 있어요.
            <div style={{ marginTop: 16 }}>
              <button className="btn-gold" onClick={onGoCapture}>
                첫 꿈 기록하기
              </button>
            </div>
          </div>
        </section>
      ) : (
        <>
          <div className="row-between small muted" style={{ padding: '0 2px' }}>
            <span>총 {dreams.length}장</span>
            <span>카드를 누르면 자세히 볼 수 있어요</span>
          </div>
          <div className="card-grid" data-testid="card-grid">
            {dreams.map((d) => (
              <button className="mini-card" key={d.id} onClick={() => setDetail(d)} data-testid="dream-card">
                {d.thumb ? <img src={d.thumb} alt={d.analysis.title} loading="lazy" /> : <img src={d.imageUrl} alt={d.analysis.title} loading="lazy" />}
                <span className="mini-meta">
                  <span className="mini-title">{d.analysis.title}</span>
                  <span className="mini-date">
                    {d.dateKey.replace(/-/g, '.')} · {d.mood}
                  </span>
                </span>
                <span style={{ position: 'absolute', top: 8, right: 8, color: 'var(--gold)', fontSize: 11 }}>★</span>
              </button>
            ))}
          </div>
        </>
      )}

      {detail && (
        <Sheet onClose={() => setDetail(null)} label="꿈 상세">
            <div className="modal-head">
              <div>
                <h3>{detail.dateKey.replace(/-/g, '.')}</h3>
                <p>{detail.analysis.luckLabel}</p>
              </div>
              <button className="close-btn" onClick={() => setDetail(null)} aria-label="닫기">
                <IconClose size={16} />
              </button>
            </div>
            <DreamResult
              record={detail}
              plan={plan}
              onOpenPro={onOpenPro}
              onMakeCard={onMakeCard}
            />
            <button
              className="btn-ghost"
              style={{ width: '100%', marginTop: 12 }}
              onClick={() => {
                setDetail(null);
                onMakeCard(detail);
              }}
            >
              <IconShare size={14} /> 이 꿈으로 카드 만들기
            </button>
        </Sheet>
      )}
    </div>
  );
}
