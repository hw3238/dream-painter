import { useState, type FormEvent } from 'react';
import { useAuth } from '../lib/auth';
import { koreanAuthError } from '../lib/types';
import { IconMoon, IconSparkle, IconStar } from './Icons';

const LOGO = `${import.meta.env.BASE_URL}logo-192.png`;

export function AuthGate() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('이메일 형식을 확인해 주세요.');
      return;
    }
    if (password.length < 6) {
      setError('비밀번호는 6자 이상이어야 해요.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signup') {
        await signUp(trimmed, password, nickname.trim() || trimmed.split('@')[0]);
      } else {
        await signIn(trimmed, password);
      }
    } catch (err) {
      setError(err instanceof Error ? (err.message || koreanAuthError(err.message)) : '잠시 문제가 생겼어요.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="gate">
      <div className="gate-inner">
        <div className="gate-hero">
          <div className="gate-icon">
            <img src={LOGO} alt="꿈해몽 AI" />
          </div>
          <h1>
            당신의 무의식을
            <br />
            비추는 꿈의 등불
          </h1>
          <p>
            꿈을 적으면 AI가 그림과 해몽을 그려드려요.
            <br />
            기억은 흐려져도, 기록은 남아요.
          </p>
        </div>

        <div className="glass gate-card">
          <div className="tab-switch" role="tablist" aria-label="로그인 또는 회원가입">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              className={mode === 'signup' ? 'active' : ''}
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
            >
              회원가입
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={mode === 'login' ? 'active' : ''}
              onClick={() => {
                setMode('login');
                setError(null);
              }}
            >
              로그인
            </button>
          </div>

          <form onSubmit={onSubmit} noValidate>
            {mode === 'signup' && (
              <div className="field">
                <label htmlFor="gate-nickname">꿈에서 부를 이름</label>
                <input
                  id="gate-nickname"
                  type="text"
                  autoComplete="nickname"
                  placeholder="예: 달빛수집가"
                  value={nickname}
                  maxLength={20}
                  onChange={(e) => setNickname(e.target.value)}
                />
              </div>
            )}
            <div className="field">
              <label htmlFor="gate-email">이메일</label>
              <input
                id="gate-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="gate-password">비밀번호</label>
              <input
                id="gate-password"
                type="password"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                placeholder="6자 이상"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}

            <button className="btn-primary" type="submit" disabled={busy}>
              {busy ? (
                <>
                  <IconSparkle size={17} className="spin" />
                  잠시만요…
                </>
              ) : mode === 'signup' ? (
                <>
                  <IconMoon size={17} /> 꿈 기록 시작하기
                </>
              ) : (
                <>
                  <IconStar size={17} /> 로그인
                </>
              )}
            </button>
          </form>

          <p className="gate-foot">
            {mode === 'signup'
              ? '가입하면 바로 꿈을 기록할 수 있어요. 무료 회원은 하루 2회까지 AI 꿈 그림을 만들 수 있습니다.'
              : '계정에 기록한 꿈은 이 기기와 계정에 안전하게 보관돼요.'}
          </p>
        </div>

        <div className="gate-features">
          <span>
            <IconSparkle size={13} /> AI 그림 생성
          </span>
          <span>
            <IconStar size={13} /> 110+ 상징 해몽
          </span>
          <span>
            <IconMoon size={13} /> 꿈 달력
          </span>
        </div>
      </div>
    </div>
  );
}
