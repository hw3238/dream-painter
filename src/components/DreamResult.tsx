import type { DreamRecord } from '../lib/records';
import { STYLE_BY_ID } from '../lib/engine';
import { IconChart, IconCloud, IconLock, IconShare, IconSparkle, IconStar } from './Icons';

interface Props {
  record: DreamRecord;
  plan: 'free' | 'pro';
  onOpenPro: (reason?: string) => void;
  onMakeCard: (record: DreamRecord) => void;
  onRetryImage?: (record: DreamRecord) => void;
  retrying?: boolean;
  headerless?: boolean;
}

export function DreamResult({ record, plan, onOpenPro, onMakeCard, onRetryImage, retrying, headerless }: Props) {
  const a = record.analysis;
  const style = STYLE_BY_ID[record.style];
  const dateLabel = record.createdAt.slice(0, 10).replace(/-/g, '.');

  return (
    <div className="result">
      {!headerless && (
        <div className="art-frame">
          <img src={record.imageUrl} alt={`${a.title} 꿈 그림`} />
          <span className="art-badge">{style?.name ?? '몽환 일러스트'}</span>
          <div className="art-caption">
            <IconSparkle size={16} /> {a.title}
          </div>
        </div>
      )}

      <div className="glass result-head">
        <div className="row-between" style={{ alignItems: 'flex-start' }}>
          <div style={{ minWidth: 0 }}>
            <h2 className="result-title">{a.title}</h2>
            <p className="result-sub">{a.oneLine}</p>
          </div>
        </div>
        <div className="meta-badges">
          <span className="badge gold">{dateLabel}</span>
          <span className="badge">{record.mood}</span>
          {a.symbols.slice(0, 3).map((s) => (
            <span className="badge" key={s}>
              {s}
            </span>
          ))}
        </div>
        {record.usedFallback && onRetryImage && (
          <button
            className="btn-ghost"
            style={{ marginTop: 12, width: '100%' }}
            onClick={() => onRetryImage(record)}
            disabled={retrying}
          >
            {retrying ? 'AI 그림을 다시 그리고 있어요…' : 'AI 그림 다시 시도하기'}
          </button>
        )}
      </div>

      <div className="two-col">
        <div className="panel">
          <div className="panel-head">
            <div className="panel-title">
              <IconCloud size={15} /> 무의식 심리 분석
            </div>
            <span className="small muted">자세히 보기 ›</span>
          </div>
          <div className="panel-body">{a.psychology}</div>
          <div className="tag-wrap">
            {a.tags.map((t) => (
              <span className="tag" key={t}>
                #{t}
              </span>
            ))}
          </div>
        </div>

        <div className="panel luck-panel">
          <div className="panel-title">
            <IconStar size={15} /> 오늘의 행운 점수
          </div>
          <div
            className="gauge"
            style={{ ['--deg' as string]: `${Math.round((a.luck / 100) * 360)}deg` }}
            role="img"
            aria-label={`행운 점수 ${a.luck}점`}
          >
            <div>
              <div className="gauge-num">{a.luck}</div>
              <div className="gauge-unit">/ 100</div>
            </div>
          </div>
          <div className="gauge-label">{a.luckLabel}</div>
          <div className="luck-quote">“{a.advice.split('.')[0]}.”</div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div className="panel-title">
            <IconSparkle size={15} /> 전통 길몽 · 흉몽 풀이
          </div>
          <span className={`badge ${a.luck >= 65 ? 'gold' : ''}`}>{a.luck >= 65 ? '길몽' : a.luck >= 45 ? '평몽' : '경계몽'}</span>
        </div>
        <div className="panel-body">{a.fortune}</div>
      </div>

      <div className={`panel ${plan === 'pro' ? '' : 'pro-lock'}`}>
        <div className="panel-head">
          <div className="panel-title">
            <IconChart size={15} /> 심층 무의식 · 재물운 리포트
          </div>
          <span className="badge gold">PRO</span>
        </div>
        <div className="panel-body">
          {`[무의식 심층]\n${a.deep.unconscious}\n\n[재물운]\n${a.deep.wealth}\n\n[관계운]\n${a.deep.relation}\n\n[오늘의 행동]\n${a.deep.action}`}
        </div>
        {plan !== 'pro' && (
          <div className="pro-lock-overlay">
            <IconLock size={20} />
            <strong>Pro 전용 심층 리포트</strong>
            <span>무의식 패턴·재물운·관계운을 4개 섹션으로 깊게 풀어드려요.</span>
            <button className="btn-gold" onClick={() => onOpenPro('심층 무의식·재물운 리포트는 Pro 전용이에요.')}>
              Pro로 열기
            </button>
          </div>
        )}
      </div>

      <div className="panel">
        <div className="panel-head">
          <div className="panel-title">
            <IconStar size={15} /> 오늘의 조언
          </div>
        </div>
        <div className="panel-body">{a.advice}</div>
      </div>

      <button className="share-cta" onClick={() => onMakeCard(record)}>
        <span className="share-ico">
          <IconShare size={20} />
        </span>
        <span className="share-txt">
          <strong>꿈 카드로 간직하고 공유해보세요</strong>
          <span>나만의 꿈 카드를 만들고 소중한 사람들과 나눠요.</span>
        </span>
        <span className="btn-primary" style={{ width: 'auto', marginTop: 0, padding: '11px 14px', fontSize: 12.5 }}>
          꿈 카드 만들기
        </span>
      </button>
    </div>
  );
}
