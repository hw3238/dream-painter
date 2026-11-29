import { describe, expect, it } from 'vitest';
import { buildImagePrompt, buildImageUrl, fallbackSvg } from './art';
import { dreamsOnDay, localDateKey, monthMatrix, streakDays, todayCount, type DreamRecord } from './records';
import { koreanAuthError } from './types';

const base = {
  text: '바다 위로 고래가 날아올랐다',
  mood: '신비로움' as const,
  style: 'tarot' as const,
  seed: 1234,
};

describe('그림 생성 URL', () => {
  it('pollinations 엔드포인트와 파라미터를 만든다', () => {
    const url = buildImageUrl(base);
    expect(url.startsWith('https://image.pollinations.ai/prompt/')).toBe(true);
    expect(url).toContain('width=768');
    expect(url).toContain('height=1024');
    expect(url).toContain('nologo=true');
    expect(url).toContain('seed=1234');
  });

  it('한국어 상징을 영문 프롬프트로 바꾸고 화풍을 반영한다', () => {
    const prompt = buildImagePrompt(base);
    expect(prompt).toContain('whale');
    expect(prompt.toLowerCase()).toContain('tarot');
    expect(prompt).not.toMatch(/[가-힣]/);
  });

  it('폴백 SVG 는 data URI 이고 제목을 담는다', () => {
    const svg = fallbackSvg('고래의 꿈', 7);
    expect(svg.startsWith('data:image/svg+xml')).toBe(true);
    expect(decodeURIComponent(svg)).toContain('고래의 꿈');
  });
});

function rec(dateKey: string, id = dateKey): DreamRecord {
  return {
    id,
    userId: 'u1',
    dateKey,
    createdAt: `${dateKey}T08:00:00.000Z`,
    text: 'dream',
    mood: '평온함',
    style: 'dream',
    seed: 1,
    imageUrl: 'x',
    usedFallback: false,
    analysis: {
      title: 't',
      oneLine: 'o',
      psychology: 'p',
      fortune: 'f',
      luck: 50,
      luckLabel: '무난한 하루',
      tags: [],
      advice: 'a',
      symbols: [],
      mood: '평온함',
      deep: { unconscious: '', wealth: '', relation: '', action: '' },
    },
  };
}

describe('꿈 달력 데이터', () => {
  it('날짜별 필터와 오늘 개수를 센다', () => {
    const now = new Date(2026, 10, 29, 9, 0, 0);
    const dreams = [rec('2026-11-29'), rec('2026-11-29', 'b'), rec('2026-11-28')];
    expect(todayCount(dreams, now)).toBe(2);
    expect(dreamsOnDay(dreams, '2026-11-28')).toHaveLength(1);
    expect(localDateKey(now)).toBe('2026-11-29');
  });

  it('연속 기록은 오늘/어제부터 이어진 날짜 수', () => {
    const now = new Date(2026, 10, 29, 9, 0, 0);
    expect(streakDays([rec('2026-11-29'), rec('2026-11-28'), rec('2026-11-27')], now)).toBe(3);
    expect(streakDays([rec('2026-11-27')], now)).toBe(0);
    expect(streakDays([rec('2026-11-28'), rec('2026-11-27')], now)).toBe(2);
  });

  it('월 행렬은 7열이고 날짜가 순서대로 들어간다', () => {
    const rows = monthMatrix(2026, 10); // 2026-11
    expect(rows.every((r) => r.length === 7)).toBe(true);
    const flat = rows.flat().filter(Boolean);
    expect(flat[0]).toBe('2026-11-01');
    expect(flat[flat.length - 1]).toBe('2026-11-30');
  });
});

describe('인증 오류 한글화', () => {
  it('주요 오류를 한국어로 안내한다', () => {
    expect(koreanAuthError('Invalid login credentials')).toContain('비밀번호');
    expect(koreanAuthError('User already registered')).toContain('이미 가입');
    expect(koreanAuthError('Password should be at least 6 characters')).toContain('6자');
    expect(koreanAuthError('row-level security')).toContain('권한');
  });
});
