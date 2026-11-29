import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ART_STYLES,
  MOODS,
  analyzeDream,
  hashSeed,
  type Mood,
  type StyleId,
} from '../lib/engine';
import { generateArt } from '../lib/art';
import { makeThumbnail } from '../lib/image';
import { localDateKey, todayCount, type DreamRecord } from '../lib/records';
import { useSpeech } from '../lib/useSpeech';
import type { Profile } from '../lib/types';
import { DreamResult } from './DreamResult';
import { IconMic, IconSparkle, IconStop, IconStar, IconCrown } from './Icons';

interface Props {
  profile: Profile;
  dreams: DreamRecord[];
  onSaved: (record: DreamRecord) => void;
  onOpenPro: (reason?: string) => void;
  onMakeCard: (record: DreamRecord) => void;
  onToast: (msg: string) => void;
}

const FREE_DAILY_LIMIT = 2;
const LOADING_MSGS = [
  '꿈의 상징을 읽고 있어요',
  '별빛을 모아 그림을 그리는 중',
  '무의식의 목소리를 해석하는 중',
];

const LOGO = `${import.meta.env.BASE_URL}logo-192.png`;

function fallbackMessage(reason?: 'rate_limit' | 'busy' | 'error') {
  if (reason === 'rate_limit')
    return '지금 꿈 그림 요청이 몰려 기본 아트로 보여드려요. 약 45초 뒤 [AI 그림 다시 시도]를 눌러주세요.';
  if (reason === 'busy') return 'AI 그림 서버가 잠시 혼잡해 기본 아트로 보여드려요. 잠시 후 다시 시도해 주세요.';
  return 'AI 그림 생성에 실패해 기본 아트로 보여드려요. 다시 시도할 수 있어요.';
}

function todayLabel() {
  const d = new Date();
  const dow = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${dow})`;
}

export function HomeTab({ profile, dreams, onSaved, onOpenPro, onMakeCard, onToast }: Props) {
  const [text, setText] = useState('');
  const [mood, setMood] = useState<Mood>('신비로움');
  const [style, setStyle] = useState<StyleId>('dream');
  const [drawing, setDrawing] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DreamRecord | null>(null);
  const [retrying, setRetrying] = useState(false);
  const baseRef = useRef('');
  const resultRef = useRef<HTMLDivElement | null>(null);

  const speech = useSpeech();
  const isPro = profile.plan === 'pro';
  const usedToday = useMemo(() => todayCount(dreams), [dreams]);
  const remaining = isPro ? Infinity : Math.max(0, FREE_DAILY_LIMIT - usedToday);

  // 음성 인식 결과(중간/최종)를 입력창에 반영한다. 네이티브는 final 이벤트가
  // 인식 종료 뒤에 올 수 있어 listening 상태와 무관하게 갱신한다.
  useEffect(() => {
    if (!speech.transcript && !speech.interim) return;
    const merged = [baseRef.current, speech.transcript, speech.interim].filter(Boolean).join(' ').trim();
    if (merged) setText(merged);
  }, [speech.transcript, speech.interim]);

  useEffect(() => {
    if (!drawing) return;
    const t = setInterval(() => setLoadingStep((s) => (s + 1) % LOADING_MSGS.length), 2600);
    return () => clearInterval(t);
  }, [drawing]);

  function toggleMic() {
    if (speech.state === 'listening') {
      speech.stop();
      return;
    }
    baseRef.current = text;
    speech.start();
  }

  function pickStyle(id: StyleId) {
    const s = ART_STYLES.find((x) => x.id === id);
    if (!s) return;
    if (s.pro && !isPro) {
      onOpenPro(`${s.name} 화풍은 Pro 전용이에요.`);
      return;
    }
    setStyle(id);
  }

  async function createDream() {
    const value = text.trim();
    if (value.length < 5) {
      setError('꿈 내용을 5자 이상 적어주세요. 기억나지 않는 부분은 느낌만 적어도 좋아요.');
      return;
    }
    if (!isPro && remaining <= 0) {
      onOpenPro('오늘의 무료 꿈 생성 2회를 모두 사용했어요. Pro는 무제한이에요.');
      return;
    }
    if (speech.state === 'listening') speech.stop();
    setError(null);
    setDrawing(true);
    setLoadingStep(0);
    try {
      const analysis = analyzeDream({ text: value, mood, style });
      const seed = hashSeed(`${value}|${Date.now()}|${style}`);
      const art = await generateArt({ text: value, mood, style, seed });
      const thumb = art.dataUrl ? await makeThumbnail(art.dataUrl) : null;
      const record: DreamRecord = {
        id: `dream-${Date.now()}`,
        userId: profile.id,
        dateKey: localDateKey(),
        createdAt: new Date().toISOString(),
        text: value,
        mood,
        style,
        seed,
        imageUrl: art.url,
        usedFallback: art.fallback,
        analysis,
        thumb: thumb ?? undefined,
      };
      onSaved(record);
      setResult(record);
      if (art.fallback) onToast(fallbackMessage(art.reason));
      window.setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    } catch {
      setError('꿈을 기록하지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      setDrawing(false);
    }
  }

  async function retryImage(record: DreamRecord) {
    setRetrying(true);
    try {
      const seed = hashSeed(`${record.text}|${Date.now()}|retry`);
      const art = await generateArt({ text: record.text, mood: record.mood, style: record.style, seed });
      const thumb = art.dataUrl ? await makeThumbnail(art.dataUrl) : null;
      const updated: DreamRecord = {
        ...record,
        seed,
        imageUrl: art.url,
        usedFallback: art.fallback,
        thumb: thumb ?? record.thumb,
      };
      onSaved(updated);
      setResult(updated);
      onToast(art.fallback ? fallbackMessage(art.reason) : 'AI 그림을 새로 그렸어요!');
    } finally {
      setRetrying(false);
    }
  }

  return (
    <div className="page">
      <div className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <img src={LOGO} alt="" />
          </div>
          <div className="brand-text">
            <h1>꿈해몽 AI</h1>
            <p>당신의 무의식을 비추는 꿈의 등불</p>
          </div>
        </div>
        <button className="icon-btn" onClick={() => onOpenPro()} aria-label="Pro 멤버십">
          <IconCrown size={19} />
        </button>
      </div>

      <section className="glass input-card">
        <div className="date-row">
          <span className="date-chip">
            <IconSparkle size={15} /> {todayLabel()}
          </span>
          <span className="small muted">{isPro ? 'PRO · 무제한' : `오늘 ${usedToday}/${FREE_DAILY_LIMIT}회`}</span>
        </div>

        <label className="sr-only" htmlFor="dream-input">
          꿈 내용
        </label>
        <textarea
          id="dream-input"
          data-testid="dream-input"
          className="dream-input"
          placeholder="어젯밤 어떤 꿈을 꿨나요? 떠오르는 대로 적어주세요.&#10;예) 바다 위로 거대한 고래가 떠오르고, 나는 그 아래 서 있었어요."
          value={text}
          maxLength={600}
          onChange={(e) => setText(e.target.value)}
        />

        <div className="mic-row">
          <div className="mic-wrap">
            <button
              className={`mic-btn ${speech.state === 'listening' ? 'listening' : ''}`}
              onClick={toggleMic}
              data-testid="mic-button"
              aria-label={speech.state === 'listening' ? '음성 기록 중지' : '음성으로 꿈 기록하기'}
              aria-pressed={speech.state === 'listening'}
            >
              {speech.state === 'listening' ? <IconStop size={26} /> : <IconMic size={30} />}
            </button>
          </div>
          <div className="mic-meta">
            <strong>{speech.state === 'listening' ? '듣고 있어요…' : '말로 꿈을 기록해요'}</strong>
            <span>
              {speech.state === 'listening'
                ? '말을 마치면 마이크를 한 번 더 눌러주세요'
                : speech.source === 'native'
                  ? '마이크를 누르고 편하게 이야기하세요 (기기 음성 인식)'
                  : '마이크를 누르고 편하게 이야기하세요'}
            </span>
            {speech.state === 'listening' && (speech.interim || speech.transcript) && (
              <div className="live-transcript">
                {speech.transcript} <span style={{ opacity: 0.55 }}>{speech.interim}</span>
              </div>
            )}
            {speech.error && (
              <div className="live-transcript" style={{ color: 'var(--danger)' }} role="status">
                {speech.error}
              </div>
            )}
          </div>
        </div>

        <div className="section-label">
          <span>오늘의 기분</span>
          <span className="small muted">꿈에서 느낀 감정</span>
        </div>
        <div className="chip-row" role="group" aria-label="오늘의 기분">
          {MOODS.map((m) => (
            <button
              key={m}
              className={`chip ${mood === m ? 'active' : ''}`}
              onClick={() => setMood(m)}
              aria-pressed={mood === m}
              data-testid={`mood-${m}`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="section-label">
          <span>화풍 선택</span>
          <span className="small muted">{isPro ? 'Pro 5종 전체 사용 가능' : '기본 1종 · Pro 4종'}</span>
        </div>
        <div className="chip-row" role="group" aria-label="화풍 선택">
          {ART_STYLES.map((s) => {
            const locked = s.pro && !isPro;
            return (
              <button
                key={s.id}
                className={`chip ${style === s.id ? 'active' : ''} ${locked ? 'locked' : ''}`}
                onClick={() => pickStyle(s.id)}
                aria-pressed={style === s.id}
                data-testid={`style-${s.id}`}
                title={s.desc}
              >
                {s.name}
              </button>
            );
          })}
        </div>

        {error && (
          <div className="form-error" role="alert" style={{ marginTop: 10 }}>
            {error}
          </div>
        )}

        <button
          className="btn-primary"
          onClick={createDream}
          disabled={drawing}
          data-testid="generate-button"
        >
          {drawing ? (
            <>
              <IconSparkle size={17} className="spin" /> {LOADING_MSGS[loadingStep]}…
            </>
          ) : (
            <>
              <IconSparkle size={17} /> 꿈 그리기 · 해몽 받기
            </>
          )}
        </button>
        <p className="hint" style={{ marginTop: 9 }}>
          {isPro
            ? 'Pro · 무제한 생성 · 프리미엄 화풍 전체'
            : remaining > 0
              ? `오늘 ${remaining}회 더 만들 수 있어요 · Pro는 무제한`
              : '오늘 무료 횟수를 모두 사용했어요 · Pro는 무제한'}
        </p>
      </section>

      {drawing && (
        <div className="art-frame" data-testid="drawing-skeleton">
          <div className="skeleton">
            <div className="skeleton-inner">
              <div className="skeleton-stars">✦ ✧ ✦</div>
              <div style={{ marginTop: 12 }}>{LOADING_MSGS[loadingStep]}…</div>
              <div style={{ marginTop: 6, fontSize: 11, opacity: 0.65 }}>보통 10~30초 걸려요</div>
            </div>
          </div>
        </div>
      )}

      <div ref={resultRef}>
        {result && !drawing && (
          <>
            <DreamResult
              record={result}
              plan={profile.plan}
              onOpenPro={onOpenPro}
              onMakeCard={onMakeCard}
              onRetryImage={retryImage}
              retrying={retrying}
            />
            <button
              className="btn-ghost"
              style={{ width: '100%', marginTop: 12 }}
              onClick={() => {
                setResult(null);
                setText('');
                speech.reset();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              <IconStar size={14} /> 새 꿈 기록하기
            </button>
          </>
        )}
      </div>

      {!result && !drawing && (
        <section className="glass" style={{ padding: '15px 16px', display: 'flex', gap: 12, alignItems: 'center' }}>
          <span style={{ fontSize: 22 }}>🌙</span>
          <div>
            <strong style={{ fontSize: 12.5 }}>꿈은 10분이면 흐려져요</strong>
            <p className="small muted" style={{ marginTop: 3, lineHeight: 1.6 }}>
              깨어난 직후 떠오르는 장면을 먼저 적어두세요. 기록한 꿈은 꿈 달력에 그림으로 남아요.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
