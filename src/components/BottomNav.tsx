import { IconCalendar, IconCards, IconHome, IconUser } from './Icons';

export type Tab = 'home' | 'calendar' | 'cards' | 'my';

const TABS: { id: Tab; label: string; icon: (p: { size?: number }) => JSX.Element }[] = [
  { id: 'home', label: '홈 · 해몽', icon: IconHome },
  { id: 'calendar', label: '꿈 달력', icon: IconCalendar },
  { id: 'cards', label: '꿈 카드', icon: IconCards },
  { id: 'my', label: '마이', icon: IconUser },
];

export function BottomNav({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav className="bottom-nav" aria-label="주요 메뉴">
      {TABS.map((t) => {
        const Icon = t.icon;
        const active = tab === t.id;
        return (
          <button
            key={t.id}
            className={`nav-item ${active ? 'active' : ''}`}
            onClick={() => onChange(t.id)}
            aria-current={active ? 'page' : undefined}
            data-testid={`nav-${t.id}`}
            aria-label={t.label}
          >
            <Icon size={21} />
            <span>{t.label.split(' · ')[0]}</span>
          </button>
        );
      })}
    </nav>
  );
}
