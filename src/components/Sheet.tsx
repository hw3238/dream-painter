import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface Props {
  onClose: () => void;
  children: ReactNode;
  label: string;
  /** 모달 본문 스크롤 시 배경 스크롤 잠금 */
  className?: string;
}

/**
 * 화면 하단에서 올라오는 시트. body 로 포탈해 fixed 위치가
 * 페이지 애니메이션(transform)에 갇히지 않게 한다.
 */
export function Sheet({ onClose, children, label, className }: Props) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return createPortal(
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={label} onClick={onClose}>
      <div className={`modal ${className ?? ''}`} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>,
    document.body,
  );
}
