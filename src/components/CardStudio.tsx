import { useEffect, useState } from 'react';
import { renderDreamCard, downloadDataUrl, shareCard } from '../lib/card';
import { urlToDataUrl } from '../lib/image';
import type { DreamRecord } from '../lib/records';
import { IconClose, IconDownload, IconShare, IconSparkle } from './Icons';
import { Sheet } from './Sheet';

interface Props {
  record: DreamRecord;
  nickname: string;
  plan: 'free' | 'pro';
  onClose: () => void;
  onToast: (msg: string) => void;
}

export function CardStudio({ record, nickname, plan, onClose, onToast }: Props) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      setBusy(true);
      setError(null);
      try {
        const imageDataUrl = record.imageUrl.startsWith('data:') ? record.imageUrl : await urlToDataUrl(record.imageUrl);
        const date = new Date(record.createdAt);
        const dateLabel = `${date.getFullYear()}. ${String(date.getMonth() + 1).padStart(2, '0')}. ${String(
          date.getDate(),
        ).padStart(2, '0')}`;
        let png: string;
        try {
          png = await renderDreamCard({
            imageDataUrl,
            imageUrl: record.imageUrl,
            dateLabel,
            style: record.style,
            analysis: record.analysis,
            nickname,
            plan,
          });
        } catch {
          png = await renderDreamCard({
            imageDataUrl: null,
            imageUrl: record.imageUrl,
            dateLabel,
            style: record.style,
            analysis: record.analysis,
            nickname,
            plan,
          });
        }
        if (alive) setDataUrl(png);
      } catch {
        if (alive) setError('카드를 만들지 못했어요. 잠시 후 다시 시도해 주세요.');
      } finally {
        if (alive) setBusy(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [record, nickname, plan]);

  async function onShare() {
    if (!dataUrl) return;
    const result = await shareCard(dataUrl, record.analysis.title);
    onToast(result === 'shared' ? '꿈 카드를 공유했어요' : '꿈 카드 PNG를 저장했어요');
  }

  function onDownload() {
    if (!dataUrl) return;
    downloadDataUrl(dataUrl, `dream-painter-${record.dateKey}.png`);
    onToast(plan === 'pro' ? '고해상도 꿈 카드를 저장했어요' : '꿈 카드를 저장했어요 (Free 워터마크 포함)');
  }

  return (
    <Sheet onClose={onClose} label="꿈 카드 만들기">
        <div className="modal-head">
          <div>
            <h3>꿈 카드</h3>
            <p>1080×1620 고해상도 · 저장하거나 공유할 수 있어요</p>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="닫기">
            <IconClose size={16} />
          </button>
        </div>

        <div
          style={{
            borderRadius: 20,
            overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.12)',
            background: 'linear-gradient(160deg,#241a4a,#100d26)',
            aspectRatio: '2 / 3',
            maxHeight: '50dvh',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          {busy && (
            <div className="skeleton-inner">
              <div className="skeleton-stars">✦ ✧ ✦</div>
              <div style={{ marginTop: 10 }}>카드를 그리고 있어요…</div>
            </div>
          )}
          {!busy && dataUrl && (
            <img src={dataUrl} alt="꿈 카드 미리보기" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          )}
          {!busy && !dataUrl && <div className="skeleton-inner">{error ?? '카드를 만들지 못했어요.'}</div>}
        </div>

        {plan !== 'pro' && (
          <p className="hint" style={{ marginTop: 10 }}>
            Free 등급은 워터마크가 포함돼요. Pro는 워터마크 없는 고해상도 카드를 저장할 수 있어요.
          </p>
        )}

        <div style={{ display: 'flex', gap: 9, marginTop: 14 }}>
          <button className="btn-primary" style={{ marginTop: 0 }} onClick={onShare} disabled={!dataUrl}>
            <IconShare size={17} /> 공유하기
          </button>
          <button
            className="btn-ghost"
            style={{ flex: 'none', padding: '0 16px', display: 'grid', placeItems: 'center' }}
            onClick={onDownload}
            disabled={!dataUrl}
            aria-label="PNG 다운로드"
          >
            <IconDownload size={19} />
          </button>
        </div>
        <p className="hint" style={{ marginTop: 8 }}>
          <IconSparkle size={11} /> 저장 위치: 다운로드 폴더 / 사진 앨범
        </p>
    </Sheet>
  );
}
