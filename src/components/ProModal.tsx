import { IconCheck, IconClose, IconCrown } from './Icons';
import { Sheet } from './Sheet';

interface Props {
  open: boolean;
  reason?: string;
  plan: 'free' | 'pro';
  onClose: () => void;
}

const BENEFITS = [
  '무제한 꿈 생성 — 하루 제한 없이 기록',
  '프리미엄 화풍 4종 (타로 골드·지브리 수채화·다크 판타지·네온 사이버)',
  '심층 무의식 리포트 + 재물운·관계운 상세 분석',
  '워터마크 없는 고해상도 꿈 카드 저장·공유',
  '꿈 달력 전체 기록 무제한 보관',
];

export function ProModal({ open, reason, plan, onClose }: Props) {
  if (!open) return null;
  return (
    <Sheet onClose={onClose} label="Pro 멤버십 안내">
        <div className="modal-head">
          <div>
            <h3 id="pro-title" className="sr-only">
              Pro 멤버십 안내
            </h3>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="닫기">
            <IconClose size={16} />
          </button>
        </div>

        <div className="pro-hero">
          <div className="crown">
            <IconCrown size={34} />
          </div>
          <h3>Dream Painter Pro</h3>
          <p>
            {reason ?? '꿈을 더 깊이, 더 아름답게 기록하는 방법'}
            <br />
            지금은 Free 등급으로 이용 중이에요.
          </p>
        </div>

        <div className="plan-grid">
          <div className="plan-card featured">
            <div className="plan-name">월간 멤버십</div>
            <div className="plan-price">
              4,900<em>원 / 월</em>
            </div>
            <div className="plan-note">언제든 해지 가능</div>
          </div>
          <div className="plan-card">
            <div className="plan-name">연간 멤버십</div>
            <div className="plan-price">
              39,000<em>원 / 년</em>
            </div>
            <div className="plan-note">월 3,250원 · 34% 할인</div>
          </div>
        </div>

        <div className="benefit-list">
          {BENEFITS.map((b) => (
            <div className="benefit" key={b}>
              <IconCheck size={15} className="tick" />
              <span>{b}</span>
            </div>
          ))}
        </div>

        <div className="free-note">
          <strong style={{ color: '#f2d89b' }}>Free 등급</strong>은 하루 2회 꿈 생성, 기본 화풍 1종, 기본 해몽을
          제공해요. 결제 연동 전이라 지금은 아래 문의로 Pro 이용을 도와드리고 있어요.
        </div>

        <a
          className="btn-primary"
          style={{ textDecoration: 'none' }}
          href="mailto:have323807@gmail.com?subject=%5B%EA%BF%88%ED%95%B4%EB%AA%BD%20AI%5D%20Pro%20%EB%A9%A4%EB%B2%84%EC%8B%AD%20%EC%8B%A0%EC%B2%AD&body=%EA%B0%80%EC%9E%85%20%ED%9D%AC%EB%A7%9D%20%ED%94%8C%EB%9E%9C(%EC%9B%94%EA%B0%84%2F%EC%97%B0%EA%B0%84)%EA%B3%BC%20%EA%B3%84%EC%A0%95%20%EC%9D%B4%EB%A9%94%EC%9D%BC%EC%9D%84%20%EC%A0%81%EC%96%B4%20%EB%B3%B4%EB%82%B4%EC%A3%BC%EC%84%B8%EC%9A%94.%0A"
        >
          <IconCrown size={17} /> Pro 구독 신청 안내 받기
        </a>
        <p className="hint" style={{ marginTop: 10 }}>
          {plan === 'free'
            ? '신청 후 계정 이메일로 Pro 등급이 적용됩니다.'
            : '이미 Pro 등급을 이용 중이에요.'}
        </p>
    </Sheet>
  );
}
