import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import type { Profile } from '../lib/types';
import { IconChart, IconRefresh, IconShield, IconStar } from './Icons';

interface Props {
  onToast: (msg: string) => void;
}

export function AdminDashboard({ onToast }: Props) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'pro' | 'free'>('all');
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.listProfiles();
      setProfiles(list);
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message} — 관리자 조회 권한(RLS)을 확인해 주세요.`
          : '회원 목록을 불러오지 못했어요.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(() => {
    const total = profiles.length;
    const pro = profiles.filter((p) => p.plan === 'pro').length;
    const admins = profiles.filter((p) => p.role === 'admin').length;
    const dreams = profiles.reduce((acc, p) => acc + p.dream_count, 0);
    return { total, pro, free: total - pro, admins, dreams };
  }, [profiles]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return profiles
      .filter((p) => (filter === 'all' ? true : p.plan === filter))
      .filter((p) =>
        needle
          ? p.email.toLowerCase().includes(needle) || (p.nickname ?? '').toLowerCase().includes(needle)
          : true,
      );
  }, [profiles, q, filter]);

  async function togglePlan(p: Profile) {
    const next = p.plan === 'pro' ? 'free' : 'pro';
    setSavingId(p.id);
    const before = profiles;
    setProfiles((list) => list.map((x) => (x.id === p.id ? { ...x, plan: next } : x)));
    try {
      const updated = await api.setPlan(p.id, next);
      setProfiles((list) => list.map((x) => (x.id === p.id ? { ...x, ...updated } : x)));
      onToast(`${p.nickname || p.email} 님을 ${next === 'pro' ? 'Pro' : 'Free'} 등급으로 변경했어요`);
    } catch (err) {
      setProfiles(before);
      onToast(err instanceof Error ? `등급 변경 실패: ${err.message}` : '등급 변경에 실패했어요');
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="admin-head">
        <h2>
          <IconShield size={18} /> 관리자 대시보드
        </h2>
        <p>실시간 dream_profiles 연동 · 등급 변경은 즉시 저장됩니다</p>
        <div className="admin-stats">
          <div className="admin-stat">
            <div className="n">{stats.total}</div>
            <div className="l">총 회원</div>
          </div>
          <div className="admin-stat">
            <div className="n" style={{ color: '#f4d896' }}>
              {stats.pro}
            </div>
            <div className="l">Pro 회원</div>
          </div>
          <div className="admin-stat">
            <div className="n">{stats.free}</div>
            <div className="l">Free 회원</div>
          </div>
          <div className="admin-stat">
            <div className="n">{stats.dreams}</div>
            <div className="l">누적 꿈 수</div>
          </div>
        </div>
      </div>

      <div className="admin-search">
        <input
          type="search"
          placeholder="이메일 또는 닉네임 검색"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="회원 검색"
          data-testid="admin-search"
        />
        <button className="icon-btn" onClick={() => void load()} aria-label="새로고침">
          <IconRefresh size={17} className={loading ? 'spin' : ''} />
        </button>
      </div>

      <div className="chip-row">
        {(
          [
            ['all', `전체 ${stats.total}`],
            ['pro', `Pro ${stats.pro}`],
            ['free', `Free ${stats.free}`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            className={`chip ${filter === key ? 'active' : ''}`}
            onClick={() => setFilter(key)}
            aria-pressed={filter === key}
          >
            {label}
          </button>
        ))}
        <span className="chip" style={{ pointerEvents: 'none' }}>
          <IconStar size={11} /> 관리자 {stats.admins}
        </span>
      </div>

      {error && (
        <div className="form-error" role="alert">
          {error}
        </div>
      )}

      {loading && !profiles.length && (
        <div className="panel">
          <div className="panel-body muted">회원 목록을 불러오는 중…</div>
        </div>
      )}

      <div data-testid="admin-user-list">
        {filtered.map((p) => (
          <div className="user-row" key={p.id}>
            <div className="u-main">
              <div className="u-name">
                {p.nickname || '이름 없음'}
                {p.role === 'admin' && <span className="pill admin">ADMIN</span>}
                {p.plan === 'pro' && <span className="pill pro">PRO</span>}
              </div>
              <div className="u-email">{p.email}</div>
              <div className="u-meta">
                꿈 {p.dream_count}개 · 가입 {p.created_at.slice(0, 10)}
              </div>
            </div>
            <button
              className={`u-action ${p.plan === 'pro' ? 'revoke' : ''}`}
              onClick={() => togglePlan(p)}
              disabled={savingId === p.id}
              data-testid={`toggle-plan-${p.email}`}
            >
              {savingId === p.id ? '저장 중…' : p.plan === 'pro' ? 'Pro 해제' : 'Pro 승격'}
            </button>
          </div>
        ))}
        {!loading && !filtered.length && (
          <div className="empty-state" style={{ padding: '28px 10px' }}>
            <span className="emoji">
              <IconChart size={26} />
            </span>
            조건에 맞는 회원이 없어요.
          </div>
        )}
      </div>
    </div>
  );
}
