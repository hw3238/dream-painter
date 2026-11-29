import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  ApiError,
  isAdminEmail,
  koreanAuthError,
  type DreamApi,
  type Plan,
  type Profile,
  type Role,
  type SignUpInput,
} from './types';

export const SUPABASE_URL = 'https://tqizfektekneuuoyxobp.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_S7P3QAMsvZxS5fFLURA0Tg_NrtptwWV';

export const DATA_MODE: 'supabase' | 'stub' =
  typeof __DATA_MODE__ !== 'undefined' ? __DATA_MODE__ : 'supabase';

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storageKey: 'dream-painter-auth',
      },
    });
  }
  return client;
}

const PROFILE_COLUMNS =
  'id,email,nickname,role,plan,dream_count,last_dream_at,created_at,last_seen_at';

function normalize(row: Record<string, unknown>): Profile {
  return {
    id: String(row.id),
    email: String(row.email ?? ''),
    nickname: String(row.nickname ?? '꿈지기'),
    role: (row.role as Role) ?? 'user',
    plan: (row.plan as Plan) ?? 'free',
    dream_count: Number(row.dream_count ?? 0),
    last_dream_at: (row.last_dream_at as string) ?? null,
    created_at: String(row.created_at ?? new Date().toISOString()),
    last_seen_at: (row.last_seen_at as string) ?? null,
  };
}

async function fetchProfile(id: string): Promise<Profile | null> {
  const { data, error } = await supabase()
    .from('dream_profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', id)
    .maybeSingle();
  if (error) throw new ApiError(error.message, error.code);
  return data ? normalize(data) : null;
}

/**
 * 가입 직후 프로필을 보장한다.
 * - 관리자 이메일이면 role=admin, plan=pro 로 insert (DB 정책이 허용)
 * - 정책이 막는 환경에서는 user/free 로 재시도해 앱 진입을 보장하고,
 *   그 사실을 호출 쪽에서 role 로 확인할 수 있게 한다.
 */
async function ensureProfile(id: string, email: string, nickname: string): Promise<Profile> {
  const existing = await fetchProfile(id);
  if (existing) return existing;

  const wantAdmin = isAdminEmail(email);
  const desired = {
    id,
    email,
    nickname: nickname || (wantAdmin ? '꿈지기 관리자' : '꿈지기'),
    role: (wantAdmin ? 'admin' : 'user') as Role,
    plan: (wantAdmin ? 'pro' : 'free') as Plan,
  };

  const first = await supabase().from('dream_profiles').insert(desired).select(PROFILE_COLUMNS).single();
  if (!first.error && first.data) return normalize(first.data);

  const code = first.error?.code ?? '';
  if (code === '23505') {
    const again = await fetchProfile(id);
    if (again) return again;
  }

  if (code === '42501' || code === 'PGRST301') {
    const fallback = await supabase()
      .from('dream_profiles')
      .insert({ ...desired, role: 'user' as Role, plan: 'free' as Plan })
      .select(PROFILE_COLUMNS)
      .single();
    if (!fallback.error && fallback.data) return normalize(fallback.data);
    if (fallback.error?.code === '23505') {
      const again = await fetchProfile(id);
      if (again) return again;
    }
  }

  const after = await fetchProfile(id);
  if (after) return after;
  throw new ApiError(first.error?.message ?? '프로필을 만들지 못했어요.', code || 'profile');
}

export const supabaseApi: DreamApi = {
  async signUp({ email, password, nickname }: SignUpInput) {
    const { data, error } = await supabase().auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { nickname } },
    });
    if (error) throw new ApiError(koreanAuthError(error.message), error.status?.toString());

    if (!data.session) {
      const login = await supabase().auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (login.error || !login.data.user) {
        throw new ApiError('가입은 되었지만 로그인에 실패했어요. 다시 로그인해 주세요.', 'session');
      }
      return ensureProfile(login.data.user.id, email.trim().toLowerCase(), nickname);
    }
    if (!data.user) throw new ApiError('가입 정보를 받지 못했어요.', 'user');
    return ensureProfile(data.user.id, email.trim().toLowerCase(), nickname);
  },

  async signIn(email: string, password: string) {
    const { data, error } = await supabase().auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error || !data.user) throw new ApiError(koreanAuthError(error?.message ?? ''), 'auth');
    const profile = await ensureProfile(
      data.user.id,
      email.trim().toLowerCase(),
      String(data.user.user_metadata?.nickname ?? ''),
    );
    void supabaseApi.touch(profile.id);
    return profile;
  },

  async signOut() {
    await supabase().auth.signOut();
  },

  async restore() {
    const { data } = await supabase().auth.getSession();
    const user = data.session?.user;
    if (!user) return null;
    const profile = await fetchProfile(user.id);
    return profile;
  },

  async listProfiles() {
    const { data, error } = await supabase()
      .from('dream_profiles')
      .select(PROFILE_COLUMNS)
      .order('created_at', { ascending: false })
      .limit(500);
    if (error) throw new ApiError(error.message, error.code);
    return (data ?? []).map((r) => normalize(r as Record<string, unknown>));
  },

  async setPlan(id: string, plan: Plan) {
    const { data, error } = await supabase()
      .from('dream_profiles')
      .update({ plan })
      .eq('id', id)
      .select(PROFILE_COLUMNS)
      .single();
    if (error) throw new ApiError(error.message, error.code);
    return normalize(data as Record<string, unknown>);
  },

  async setRole(id: string, role: Role) {
    const { data, error } = await supabase()
      .from('dream_profiles')
      .update({ role })
      .eq('id', id)
      .select(PROFILE_COLUMNS)
      .single();
    if (error) throw new ApiError(error.message, error.code);
    return normalize(data as Record<string, unknown>);
  },

  async syncStats(id: string, dreamCount: number, lastDreamAt: string | null) {
    const { error } = await supabase()
      .from('dream_profiles')
      .update({ dream_count: dreamCount, last_dream_at: lastDreamAt, last_seen_at: new Date().toISOString() })
      .eq('id', id);
    if (error) throw new ApiError(error.message, error.code);
  },

  async touch(id: string) {
    const { error } = await supabase()
      .from('dream_profiles')
      .update({ last_seen_at: new Date().toISOString() })
      .eq('id', id);
    if (error) throw new ApiError(error.message, error.code);
  },
};

/* ------------------------------------------------------------------ */
/* E2E 스텁 — 실제 DB를 건드리지 않고 인증/권한 흐름만 재현한다.        */
/* (vite build --mode e2e 로만 번들에 포함되는 별도 빌드에서 동작)      */
/* ------------------------------------------------------------------ */

interface StubUser extends Profile {
  password: string;
}

const STUB_USERS = 'dp_stub_users_v1';
const STUB_SESSION = 'dp_stub_session_v1';

function readUsers(): StubUser[] {
  try {
    const raw = localStorage.getItem(STUB_USERS);
    if (raw) return JSON.parse(raw) as StubUser[];
  } catch {
    /* ignore */
  }
  const now = Date.now();
  const seed: StubUser[] = [
    {
      id: 'seed-1',
      email: 'moon@example.com',
      nickname: '달빛수집가',
      role: 'user',
      plan: 'pro',
      dream_count: 17,
      last_dream_at: new Date(now - 86400000 * 2).toISOString(),
      created_at: new Date(now - 86400000 * 9).toISOString(),
      last_seen_at: new Date(now - 86400000 * 2).toISOString(),
      password: 'seed-password',
    },
    {
      id: 'seed-2',
      email: 'whale@example.com',
      nickname: '고래꿈',
      role: 'user',
      plan: 'free',
      dream_count: 4,
      last_dream_at: new Date(now - 86400000 * 3).toISOString(),
      created_at: new Date(now - 86400000 * 5).toISOString(),
      last_seen_at: new Date(now - 86400000 * 3).toISOString(),
      password: 'seed-password',
    },
  ];
  localStorage.setItem(STUB_USERS, JSON.stringify(seed));
  return seed;
}

function writeUsers(users: StubUser[]) {
  localStorage.setItem(STUB_USERS, JSON.stringify(users));
}

function strip(u: StubUser): Profile {
  const { password: _pw, ...rest } = u;
  void _pw;
  return rest;
}

function currentStubId(): string | null {
  return localStorage.getItem(STUB_SESSION);
}

export const stubApi: DreamApi = {
  async signUp({ email, password, nickname }) {
    const users = readUsers();
    const normalized = email.trim().toLowerCase();
    if (users.some((u) => u.email === normalized)) {
      throw new ApiError('이미 가입된 이메일이에요. 로그인해 주세요.', '23505');
    }
    const admin = isAdminEmail(normalized);
    const user: StubUser = {
      id: `stub-${Date.now()}`,
      email: normalized,
      nickname: nickname.trim() || '꿈지기',
      role: admin ? 'admin' : 'user',
      plan: admin ? 'pro' : 'free',
      dream_count: 0,
      last_dream_at: null,
      created_at: new Date().toISOString(),
      last_seen_at: new Date().toISOString(),
      password,
    };
    writeUsers([user, ...users]);
    localStorage.setItem(STUB_SESSION, user.id);
    return strip(user);
  },

  async signIn(email, password) {
    const normalized = email.trim().toLowerCase();
    const user = readUsers().find((u) => u.email === normalized && u.password === password);
    if (!user) throw new ApiError('이메일 또는 비밀번호가 올바르지 않아요.', 'auth');
    localStorage.setItem(STUB_SESSION, user.id);
    return strip(user);
  },

  async signOut() {
    localStorage.removeItem(STUB_SESSION);
  },

  async restore() {
    const id = currentStubId();
    if (!id) return null;
    const user = readUsers().find((u) => u.id === id);
    return user ? strip(user) : null;
  },

  async listProfiles() {
    return readUsers().map(strip);
  },

  async setPlan(id, plan) {
    const users = readUsers();
    const idx = users.findIndex((u) => u.id === id);
    if (idx < 0) throw new ApiError('사용자를 찾을 수 없어요.', '404');
    users[idx] = { ...users[idx], plan };
    writeUsers(users);
    return strip(users[idx]);
  },

  async setRole(id, role) {
    const users = readUsers();
    const idx = users.findIndex((u) => u.id === id);
    if (idx < 0) throw new ApiError('사용자를 찾을 수 없어요.', '404');
    users[idx] = { ...users[idx], role };
    writeUsers(users);
    return strip(users[idx]);
  },

  async syncStats(id, dreamCount, lastDreamAt) {
    const users = readUsers();
    const idx = users.findIndex((u) => u.id === id);
    if (idx < 0) return;
    users[idx] = {
      ...users[idx],
      dream_count: dreamCount,
      last_dream_at: lastDreamAt,
      last_seen_at: new Date().toISOString(),
    };
    writeUsers(users);
  },

  async touch(id) {
    const users = readUsers();
    const idx = users.findIndex((u) => u.id === id);
    if (idx < 0) return;
    users[idx] = { ...users[idx], last_seen_at: new Date().toISOString() };
    writeUsers(users);
  },
};

export const api: DreamApi = DATA_MODE === 'stub' ? stubApi : supabaseApi;
