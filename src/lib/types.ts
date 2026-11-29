export type Role = 'user' | 'admin';
export type Plan = 'free' | 'pro';

export interface Profile {
  id: string;
  email: string;
  nickname: string;
  role: Role;
  plan: Plan;
  dream_count: number;
  last_dream_at: string | null;
  created_at: string;
  last_seen_at: string | null;
}

export interface SignUpInput {
  email: string;
  password: string;
  nickname: string;
}

export interface DreamApi {
  signUp(input: SignUpInput): Promise<Profile>;
  signIn(email: string, password: string): Promise<Profile>;
  signOut(): Promise<void>;
  /** 새로고침 후 세션 복원 */
  restore(): Promise<Profile | null>;
  listProfiles(): Promise<Profile[]>;
  setPlan(id: string, plan: Plan): Promise<Profile>;
  setRole(id: string, role: Role): Promise<Profile>;
  syncStats(id: string, dreamCount: number, lastDreamAt: string | null): Promise<void>;
  touch(id: string): Promise<void>;
}

export const ADMIN_EMAIL = 'have323807@gmail.com';

export class ApiError extends Error {
  code: string;
  constructor(message: string, code = 'unknown') {
    super(message);
    this.code = code;
    this.name = 'ApiError';
  }
}

export function isAdminEmail(email: string | null | undefined): boolean {
  return (email ?? '').trim().toLowerCase() === ADMIN_EMAIL;
}

export function koreanAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return '이메일 또는 비밀번호가 올바르지 않아요.';
  if (m.includes('user already registered') || m.includes('already registered'))
    return '이미 가입된 이메일이에요. 로그인해 주세요.';
  if (m.includes('password should be at least'))
    return '비밀번호는 6자 이상이어야 해요.';
  if (m.includes('unable to validate email') || m.includes('invalid email'))
    return '이메일 형식을 확인해 주세요.';
  if (m.includes('email not confirmed')) return '이메일 인증이 필요해요. 메일함을 확인해 주세요.';
  if (m.includes('rate limit') || m.includes('too many'))
    return '요청이 너무 잦아요. 잠시 후 다시 시도해 주세요.';
  if (m.includes('row-level security') || m.includes('permission'))
    return '프로필 저장 권한이 없어요. 관리자에게 문의해 주세요.';
  return '잠시 문제가 생겼어요. 다시 시도해 주세요.';
}
