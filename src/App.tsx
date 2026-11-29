import { useCallback, useEffect, useRef, useState } from 'react';
import { AuthProvider, useAuth } from './lib/auth';
import { api } from './lib/api';
import { loadDreams, upsertDream, type DreamRecord } from './lib/records';
import type { Profile } from './lib/types';
import { AuthGate } from './components/AuthGate';
import { BottomNav, type Tab } from './components/BottomNav';
import { CalendarTab } from './components/CalendarTab';
import { CardStudio } from './components/CardStudio';
import { CardsTab } from './components/CardsTab';
import { HomeTab } from './components/HomeTab';
import { MyTab } from './components/MyTab';
import { ProModal } from './components/ProModal';
import { StarField } from './components/StarField';
import { IconSparkle } from './components/Icons';

function Splash() {
  return (
    <div className="gate">
      <div className="gate-inner center">
        <div className="skeleton-stars" style={{ fontSize: 26, letterSpacing: 8 }}>
          ✦ ✧ ✦
        </div>
        <p className="hint" style={{ marginTop: 14 }}>
          꿈의 기록을 불러오고 있어요…
        </p>
      </div>
    </div>
  );
}

function Shell() {
  const { profile, loading, refresh } = useAuth();
  const [tab, setTab] = useState<Tab>('home');
  const [dreams, setDreams] = useState<DreamRecord[]>([]);
  const [proOpen, setProOpen] = useState(false);
  const [proReason, setProReason] = useState<string | undefined>(undefined);
  const [cardRecord, setCardRecord] = useState<DreamRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3400);
  }, []);

  useEffect(() => {
    if (!profile) {
      setDreams([]);
      return;
    }
    setDreams(loadDreams(profile.id));
    void api.touch(profile.id).catch(() => undefined);
  }, [profile]);

  useEffect(() => () => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
  }, []);

  const openPro = useCallback((reason?: string) => {
    setProReason(reason);
    setProOpen(true);
  }, []);

  const handleSaved = useCallback(
    (record: DreamRecord) => {
      if (!profile) return;
      const next = upsertDream(profile.id, record);
      setDreams(next);
      api
        .syncStats(profile.id, next.length, record.createdAt)
        .then(() => refresh())
        .catch(() => undefined);
    },
    [profile, refresh],
  );

  if (loading) return <Splash />;
  if (!profile) return <AuthGate />;

  return (
    <>
      <StarField />
      <main className="app-shell" data-testid="app-shell">
        {tab === 'home' && (
          <HomeTab
            profile={profile as Profile}
            dreams={dreams}
            onSaved={handleSaved}
            onOpenPro={openPro}
            onMakeCard={setCardRecord}
            onToast={showToast}
          />
        )}
        {tab === 'calendar' && (
          <CalendarTab dreams={dreams} onMakeCard={setCardRecord} onGoCapture={() => setTab('home')} />
        )}
        {tab === 'cards' && (
          <CardsTab
            dreams={dreams}
            plan={profile.plan}
            onOpenPro={openPro}
            onMakeCard={setCardRecord}
            onGoCapture={() => setTab('home')}
          />
        )}
        {tab === 'my' && <MyTab profile={profile} dreams={dreams} onOpenPro={openPro} onToast={showToast} />}
      </main>
      <BottomNav tab={tab} onChange={setTab} />

      <ProModal open={proOpen} reason={proReason} plan={profile.plan} onClose={() => setProOpen(false)} />
      {cardRecord && (
        <CardStudio
          record={cardRecord}
          nickname={profile.nickname || '꿈지기'}
          plan={profile.plan}
          onClose={() => setCardRecord(null)}
          onToast={showToast}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          <IconSparkle size={12} /> {toast}
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
