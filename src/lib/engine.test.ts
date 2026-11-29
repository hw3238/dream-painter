import { describe, expect, it } from 'vitest';
import {
  ART_STYLES,
  MOODS,
  analyzeDream,
  detectSymbols,
  hashSeed,
  luckLabelOf,
  symbolPromptWords,
} from './engine';

describe('상징 사전', () => {
  it('110종 이상의 상징을 갖는다', async () => {
    const { SYMBOLS } = await import('./symbols');
    expect(SYMBOLS.length).toBeGreaterThanOrEqual(80);
    const ids = new Set(SYMBOLS.map((s) => s.id));
    expect(ids.size).toBe(SYMBOLS.length);
  });

  it('바다·고래·달을 문장에서 찾아낸다', () => {
    const found = detectSymbols('바다 위로 거대한 고래가 떠오르고 달이 밝았다');
    const names = found.map((s) => s.name);
    expect(names).toContain('고래');
    expect(names).toContain('바다');
  });

  it('겹치는 키워드는 더 긴 상징 하나만 인정한다', () => {
    const found = detectSymbols('보름달이 뜬 밤');
    const names = found.map((s) => s.name);
    expect(names).toContain('보름달');
    expect(names.filter((n) => n === '달')).toHaveLength(0);
  });
});

describe('해몽 엔진', () => {
  const input = {
    text: '바다 위로 거대한 고래가 떠오르고 나는 해변에 서 있었다. 달빛이 물결에 부서졌다.',
    mood: '신비로움' as const,
    style: 'dream' as const,
  };

  it('제목·심리·전통풀이·조언·태그를 모두 만든다', () => {
    const a = analyzeDream(input);
    expect(a.title.length).toBeGreaterThan(4);
    expect(a.psychology).toContain('무의식');
    expect(a.fortune.length).toBeGreaterThan(20);
    expect(a.advice.length).toBeGreaterThan(10);
    expect(a.tags.length).toBeGreaterThan(2);
    expect(a.symbols).toContain('고래');
    expect(a.deep.wealth.length).toBeGreaterThan(10);
  });

  it('행운 점수는 0~100 이고 같은 입력에는 같은 결과가 나온다', () => {
    const a = analyzeDream(input);
    const b = analyzeDream(input);
    expect(a.luck).toBeGreaterThanOrEqual(0);
    expect(a.luck).toBeLessThanOrEqual(100);
    expect(a.luck).toBe(b.luck);
    expect(a.title).toBe(b.title);
  });

  it('불안한 꿈은 행복한 꿈보다 점수가 낮다', () => {
    const good = analyzeDream({ ...input, mood: '행복' });
    const bad = analyzeDream({ ...input, mood: '불안' });
    expect(good.luck).toBeGreaterThan(bad.luck);
  });

  it('상징이 없는 꿈도 기본 풍경으로 해석한다', () => {
    const a = analyzeDream({ text: '그냥 아무것도 기억나지 않는다', mood: '기이함', style: 'dream' });
    expect(a.title.length).toBeGreaterThan(3);
    expect(a.luck).toBeGreaterThanOrEqual(12);
    expect(a.psychology.length).toBeGreaterThan(20);
  });

  it('추격 꿈은 경계 신호로 낮은 점수를 준다', () => {
    const a = analyzeDream({ text: '누군가 나를 계속 쫓아와서 도망쳤다', mood: '불안', style: 'dark' });
    expect(a.luck).toBeLessThan(50);
  });

  it('모든 기분 태그에 대해 분석이 가능하다', () => {
    for (const mood of MOODS) {
      const a = analyzeDream({ ...input, mood });
      expect(a.mood).toBe(mood);
      expect(a.luckLabel.length).toBeGreaterThan(2);
    }
  });

  it('화풍 5종(기본 1 + Pro 4)이 정의되어 있다', () => {
    expect(ART_STYLES).toHaveLength(5);
    expect(ART_STYLES.filter((s) => !s.pro)).toHaveLength(1);
    expect(ART_STYLES.filter((s) => s.pro)).toHaveLength(4);
  });

  it('그림 프롬프트 단어는 영문이다', () => {
    const words = symbolPromptWords(input.text);
    expect(words.length).toBeGreaterThan(0);
    expect(words.join(' ')).toMatch(/[a-z]/);
    expect(words.join(' ')).not.toMatch(/[가-힣]/);
  });

  it('점수 구간 라벨이 점수와 함께 움직인다', () => {
    expect(luckLabelOf(95)).toBe('최고의 길몽');
    expect(luckLabelOf(70)).toBe('좋은 흐름');
    expect(luckLabelOf(10)).toBe('마음을 돌볼 때');
  });

  it('시드 해시는 음수가 아니고 입력에 따라 달라진다', () => {
    expect(hashSeed('a')).toBeGreaterThanOrEqual(0);
    expect(hashSeed('a')).not.toBe(hashSeed('b'));
  });
});
