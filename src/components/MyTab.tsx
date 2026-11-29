import { useMemo, useState } from 'react';
import { useAuth } from '../lib/auth';
import { streakDays, type DreamRecord } from '../lib/records';
import type { Profile } from '../lib/types';
import { AdminDashboard } from './AdminDashboard';
import { Sheet } from './Sheet';
import {
  IconChart,
  IconChevron,
  IconCrown,
  IconInfo,
  IconLogout,
  IconMoon,
  IconShield,
  IconStar,
  IconUser,
} from './Icons';

interface Props {
  profile: Profile;
  dreams: DreamRecord[];
  onOpenPro: (reason?: string) => void;
  onToast: (msg: string) => void;
}

export function MyTab({ profile, dreams, onOpenPro, onToast }: Props) {
  const { signOut } = useAuth();
  const [adminOpen, setAdminOpen] = useState(false);
  const [guide, setGuide] = useState<'voice' | 'card' | 'privacy' | null>(null);

  const streak = useMemo(() => streakDays(dreams), [dreams]);
  const monthCount = useMemo(() => {
    const now = new Date();
    const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    return dreams.filter((d) => d.dateKey.startsWith(key)).length;
  }, [dreams]);

  const initial = (profile.nickname || profile.email || '꿈')[0];

  return (
    <div className="page">
      <div className="topbar">
        <div className="brand-text">
          <h1>마이</h1>
          <p>나의 꿈 기록과 멤버십</p>
        </div>
        <div className="icon-btn" aria-hidden="true">
          <IconUser size={19} />
        </div>
      </div>

      <section className="glass profile-card">
        <div className="avatar">{initial}</div>
        <div className="profile-info">
          <h2>{profile.nickname || '꿈지기'}</h2>
          <p>{profile.email}</p>
          <div className="pill-row">
            <span className={`pill ${profile.plan}`}>{profile.plan === 'pro' ? 'PRO' : 'FREE'}</span>
            {profile.role === 'admin' && <span className="pill admin">ADMIN</span>}
          </div>
        </div>
      </section>

      <div className="stat-row">
        <div className="stat-box">
          <div className="num">{dreams.length}</div>
          <div className="lbl">기록한 꿈</div>
        </div>
        <div className="stat-box">
          <div className="num">{streak}</div>
          <div className="lbl">연속 기록(일)</div>
        </div>
        <div className="stat-box">
          <div className="num">{monthCount}</div>
          <div className="lbl">이번 달</div>
        </div>
      </div>

      {profile.plan === 'pro' ? (
        <section className="pro-banner">
          <h3>
            <IconCrown size={16} /> Pro 멤버십 이용 중
          </h3>
          <p>무제한 생성 · 프리미엄 화풍 5종 · 심층 리포트 · 워터마크 없는 카드</p>
          <div className="price-line">
            <strong>무제한</strong>
            <span>꿈 생성 · Pro 전용 기능 전체 사용 가능</span>
          </div>
        </section>
      ) : (
        <section className="pro-banner">
          <h3>
            <IconCrown size={16} /> Dream Painter Pro
          </h3>
          <p>무제한 꿈 생성, 프리미엄 화풍 4종, 심층 무의식·재물운 리포트, 워터마크 없는 고해상도 카드</p>
          <div className="price-line">
            <strong>월 4,900원</strong>
            <span>연 39,000원 (월 3,250원)</span>
          </div>
          <button className="btn-gold" style={{ marginTop: 13, width: '100%' }} onClick={() => onOpenPro()}>
            Pro 혜택 보기
          </button>
        </section>
      )}

      {profile.role === 'admin' && (
        <>
          <button
            className="menu-item"
            style={{ borderRadius: 18, border: '1px solid rgba(157,123,255,0.28)', background: 'rgba(157,123,255,0.08)', padding: '15px 16px' }}
            onClick={() => setAdminOpen((v) => !v)}
            data-testid="admin-toggle"
          >
            <span className="mi-ico">
              <IconShield size={16} />
            </span>
            <span>
              🛡️ 관리자 대시보드
              <span className="mi-sub">회원·구독 현황과 Pro 승격 관리</span>
            </span>
            <span className="mi-arrow">
              <IconChevron size={15} style={{ transform: adminOpen ? 'rotate(90deg)' : 'none' }} />
            </span>
          </button>
          {adminOpen && <AdminDashboard onToast={onToast} />}
        </>
      )}

      <div className="menu-list">
        <button className="menu-item" onClick={() => setGuide('voice')}>
          <span className="mi-ico">
            <IconMoon size={15} />
          </span>
          음성 기록 사용법
          <span className="mi-arrow">›</span>
        </button>
        <button className="menu-item" onClick={() => setGuide('card')}>
          <span className="mi-ico">
            <IconStar size={15} />
          </span>
          꿈 카드 저장·공유
          <span className="mi-arrow">›</span>
        </button>
        <button className="menu-item" onClick={() => setGuide('privacy')}>
          <span className="mi-ico">
            <IconInfo size={15} />
          </span>
          기록 보관과 개인정보
          <span className="mi-arrow">›</span>
        </button>
        <button
          className="menu-item danger"
          onClick={async () => {
            await signOut();
            onToast('로그아웃했어요');
          }}
        >
          <span className="mi-ico">
            <IconLogout size={15} />
          </span>
          로그아웃
          <span className="mi-arrow">›</span>
        </button>
      </div>

      <p className="version-note">
        꿈해몽 AI (Dream Painter) v1.0.0
        <br />
        <IconChart size={10} /> AI 그림: Pollinations · 해몽: 자체 상징 사전 110종
      </p>

      {guide && (
        <Sheet onClose={() => setGuide(null)} label="안내">
            <div className="modal-head">
              <div>
                <h3>
                  {guide === 'voice' ? '음성 기록 사용법' : guide === 'card' ? '꿈 카드 저장·공유' : '기록 보관과 개인정보'}
                </h3>
              </div>
              <button className="close-btn" onClick={() => setGuide(null)} aria-label="닫기">
                ✕
              </button>
            </div>
            <div className="panel-body" style={{ fontSize: 12.8 }}>
              {guide === 'voice' &&
                `홈 화면의 큰 마이크 버튼을 누르고 꿈을 말하면 한국어(ko-KR)로 받아 적어요.\n말이 끝나면 마이크를 한 번 더 눌러 멈추면 됩니다.\n\n• 마이크 권한을 허용해야 음성 인식이 동작해요.\n• 기기나 브라우저가 음성 인식을 지원하지 않으면 타자 입력을 사용해 주세요.\n• 인식된 문장은 저장 전에 직접 고칠 수 있어요.`}
              {guide === 'card' &&
                `꿈 상세 화면에서 [꿈 카드 만들기]를 누르면 1080×1620 고해상도 카드가 만들어져요.\n\n• 공유하기: 카카오톡·메시지 등 기기의 공유 시트로 PNG를 보내요.\n• 다운로드: 다운로드 폴더에 PNG로 저장해요.\n• Free 등급은 카드에 워터마크가 들어가고, Pro는 워터마크 없이 저장됩니다.`}
              {guide === 'privacy' &&
                `꿈 기록은 이 기기의 저장소에 보관되고, 계정에는 꿈 개수와 마지막 기록 시각만 동기화돼요.\n꿈 원문은 서버로 전송되지 않으며, AI 그림 생성 시에는 상징을 영어로 바꾼 프롬프트만 사용해요.\n\n로그아웃해도 이 기기의 기록은 남아 있고, 다시 로그인하면 이어서 볼 수 있어요.`}
            </div>
        </Sheet>
      )}
    </div>
  );
}
