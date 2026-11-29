import { SYMBOLS, type DreamSymbol, type SymbolCategory } from './symbols';

export type Mood = '신비로움' | '평온함' | '설렘' | '불안' | '기이함' | '행복';
export const MOODS: Mood[] = ['신비로움', '평온함', '설렘', '불안', '기이함', '행복'];

export type StyleId = 'dream' | 'tarot' | 'ghibli' | 'dark' | 'neon';

export interface ArtStyle {
  id: StyleId;
  name: string;
  short: string;
  pro: boolean;
  en: string;
  desc: string;
}

export const ART_STYLES: ArtStyle[] = [
  {
    id: 'dream',
    name: '몽환 일러스트',
    short: '기본',
    pro: false,
    en: 'ethereal luminous dreamlike digital illustration, glowing magical light, twilight purple and midnight indigo palette, sparkling golden starlight, celestial clouds, vibrant, intricate detail, no text',
    desc: '꿈결 같은 보랏빛 일러스트',
  },
  {
    id: 'tarot',
    name: '타로 골드',
    short: '타로',
    pro: true,
    en: 'ornate tarot card art, gold leaf filigree, mystical glowing symbols, art nouveau ornament, deep royal indigo background, luminous gold accents, intricate painting, no text',
    desc: '황금빛 타로카드 화풍',
  },
  {
    id: 'ghibli',
    name: '지브리 수채화',
    short: '수채화',
    pro: true,
    en: 'hand painted watercolor anime scenery, soft pastel sky, Studio Ghibli inspired, gentle magical light, warm nostalgic mood, delicate brush texture, no text',
    desc: '따뜻한 수채화 애니메이션',
  },
  {
    id: 'dark',
    name: '다크 판타지',
    short: '다크',
    pro: true,
    en: 'dark fantasy oil painting, gothic atmosphere, dramatic chiaroscuro, deep violet shadows, moonlit mist, epic luminous focal light, painterly detail, no text',
    desc: '고딕 다크 판타지 유화',
  },
  {
    id: 'neon',
    name: '네온 사이버',
    short: '네온',
    pro: true,
    en: 'neon cyberpunk dreamscape, glowing magenta and cyan lights, holographic haze, futuristic surreal dream city, reflective surfaces, vibrant cinematic glow, no text',
    desc: '네온 빛의 사이버 꿈',
  },
];

export const STYLE_BY_ID: Record<StyleId, ArtStyle> = Object.fromEntries(
  ART_STYLES.map((s) => [s.id, s]),
) as Record<StyleId, ArtStyle>;

export interface DeepReport {
  unconscious: string;
  wealth: string;
  relation: string;
  action: string;
}

export interface DreamAnalysis {
  title: string;
  /** 꿈 한 줄 요약 */
  oneLine: string;
  psychology: string;
  fortune: string;
  luck: number;
  luckLabel: string;
  tags: string[];
  advice: string;
  symbols: string[];
  mood: Mood;
  deep: DeepReport;
}

export interface AnalyzeInput {
  text: string;
  mood: Mood;
  style: StyleId;
}

const MOOD_LUCK: Record<Mood, number> = {
  신비로움: 2,
  평온함: 3,
  설렘: 4,
  불안: -6,
  기이함: -1,
  행복: 5,
};

const MOOD_PSYCH: Record<Mood, string> = {
  신비로움: '꿈에서 느낀 신비로움은 익숙한 세계 너머의 무언가를 알고 싶어 하는 마음에서 옵니다.',
  평온함: '꿈속의 평온함은 지금 당신의 내면이 스스로를 안정시키고 있다는 신호입니다.',
  설렘: '설렘은 아직 일어나지 않은 좋은 일을 미리 기대하는 마음의 떨림입니다.',
  불안: '꿈에서 느낀 불안은 현실에서 아직 정리되지 않은 긴장이 잠든 사이 표면으로 올라온 것입니다.',
  기이함: '기이함은 논리로 설명되지 않는 자신의 일부를 마주했을 때 생기는 감각입니다.',
  행복: '꿈속의 행복은 당신이 지금 무엇을 소중히 여기는지 정확히 알고 있다는 증거입니다.',
};

const MOOD_ADVICE: Record<Mood, string> = {
  신비로움: '오늘은 답을 서두르지 말고, 마음이 끌리는 쪽으로 한 걸음만 움직여 보세요.',
  평온함: '지금의 좋은 흐름을 기록해 두세요. 평온은 반복할 수 있는 습관에서 옵니다.',
  설렘: '그 설렘을 미루지 말고 작게라도 실행해 보세요. 시작이 기대를 현실로 바꿉니다.',
  불안: '불안을 없애려 하기보다 이름을 붙여 보세요. 이름이 붙으면 크기가 줄어듭니다.',
  기이함: '낯선 감정을 판단하지 말고 적어 보세요. 기록이 이해의 시작입니다.',
  행복: '그 행복을 나눌 사람에게 먼저 연락해 보세요. 오늘의 운이 사람에게서 옵니다.',
};

const CATEGORY_ADVICE: Record<SymbolCategory, string> = {
  재물: '돈에 관한 결정은 오늘 하루만 미루고 숫자를 다시 확인하면 좋습니다.',
  관계: '관계에서는 먼저 마음을 표현할 때 흐름이 열립니다.',
  성장: '배움과 성장에 쓰는 시간이 가장 남는 투자입니다.',
  감정: '감정을 억누르지 말고 안전한 방식으로 흘려보내세요.',
  여정: '이동·변화를 앞둔 일이 있다면 오늘 준비물을 미리 챙겨 두세요.',
  위험: '큰 결정은 하루 쉬었다가 하세요. 서두르면 놓치는 것이 생깁니다.',
};

/** 텍스트에서 상징을 감지 (겹치지 않는 최고 점수 항목만) */
export function detectSymbols(text: string, limit = 6): DreamSymbol[] {
  const normalized = text.replace(/\s+/g, ' ');
  const candidates: { symbol: DreamSymbol; index: number; matched: string }[] = [];

  // 모든 키워드 등장 위치를 모은 뒤, 긴 키워드부터 자리를 차지시킨다.
  // ("보름달"이 "달"보다, "물고기"가 "물"보다 우선)
  for (const symbol of SYMBOLS) {
    for (const kw of symbol.keywords) {
      let idx = normalized.indexOf(kw);
      while (idx !== -1) {
        candidates.push({ symbol, index: idx, matched: kw });
        idx = normalized.indexOf(kw, idx + 1);
      }
    }
  }

  candidates.sort((a, b) => {
    if (b.matched.length !== a.matched.length) return b.matched.length - a.matched.length;
    return a.index - b.index;
  });

  const claimed: [number, number][] = [];
  const chosen: { symbol: DreamSymbol; index: number; matched: string }[] = [];
  const seen = new Set<string>();

  for (const c of candidates) {
    const end = c.index + c.matched.length;
    if (claimed.some(([s, e]) => c.index < e && end > s)) continue;
    claimed.push([c.index, end]);
    if (seen.has(c.symbol.id)) continue;
    seen.add(c.symbol.id);
    chosen.push(c);
  }

  chosen.sort((a, b) => {
    const freqA = normalized.split(a.matched).length - 1;
    const freqB = normalized.split(b.matched).length - 1;
    if (freqB !== freqA) return freqB - freqA;
    // 꿈의 정서를 강하게 끄는 상징(|luck| 큰)을 앞세운다.
    // ("밤바다 위로 고래가" → 배경인 바다보다 주인공인 고래가 먼저)
    const strengthA = Math.abs(a.symbol.luck);
    const strengthB = Math.abs(b.symbol.luck);
    if (strengthB !== strengthA) return strengthB - strengthA;
    return a.index - b.index;
  });

  return chosen.slice(0, limit).map((h) => h.symbol);
}

export function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % 2147483647;
}

function pick<T>(arr: T[], seed: number): T {
  return arr[seed % arr.length];
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function luckLabelOf(score: number): string {
  if (score >= 90) return '최고의 길몽';
  if (score >= 78) return '아주 좋은 운세';
  if (score >= 65) return '좋은 흐름';
  if (score >= 50) return '무난한 하루';
  if (score >= 35) return '잠시 쉬어갈 때';
  return '마음을 돌볼 때';
}

const TITLE_TEMPLATES = [
  (s: string, m: string) => `${s}가 이끄는 꿈, ${m}의 밤`,
  (s: string) => `${s}의 기억이 남긴 꿈`,
  (s: string) => `${s} 너머에서 온 메시지`,
  (s: string) => `${s}와 마주한 밤의 기록`,
  (s: string, m: string) => `${m}으로 물든 ${s}의 꿈`,
  (s: string) => `${s}가 전하는 무의식의 속삭임`,
];

const SYMBOL_FALLBACK: DreamSymbol = {
  id: 'unknown',
  name: '낯선 풍경',
  keywords: [],
  en: 'surreal dreamlike landscape',
  tags: ['무의식', '탐색'],
  luck: 0,
  category: '감정',
  psych: '이름 붙지 않은 풍경은 아직 언어가 되지 않은 감정의 조각들입니다.',
  omen: '낯선 풍경 속에서 길을 찾는 꿈은 새로운 국면의 시작을 뜻합니다.',
};

export function analyzeDream(input: AnalyzeInput): DreamAnalysis {
  const text = input.text.trim();
  const seed = hashSeed(`${text}|${input.mood}|${input.style}`);
  const found = detectSymbols(text);
  const symbols = found.length ? found : [SYMBOL_FALLBACK];

  const luckRaw =
    44 +
    symbols.reduce((acc, s) => acc + s.luck * 5, 0) +
    MOOD_LUCK[input.mood] +
    (text.length > 60 ? 2 : 0);
  const luck = clamp(Math.round(luckRaw), 15, 97);

  const top = symbols[0];
  const second = symbols[1] ?? symbols[0];
  const title = pick(TITLE_TEMPLATES, seed)(top.name, input.mood);

  const oneLine = `"${top.name}"과(와) "${second.name}"이(가) ${input.mood}의 감정과 만나 ${luck >= 65 ? '길한' : luck >= 45 ? '잔잔한' : '돌아볼'} 흐름을 만들었어요.`;

  const psychology = [
    `당신의 무의식이 전하는 메시지`,
    `${top.psych} ${second.id !== top.id ? second.psych : ''}`.trim(),
    MOOD_PSYCH[input.mood],
    `이 꿈은 ${top.category}의 영역에서 지금의 당신이 무엇을 원하고 무엇을 경계하는지 보여줍니다. ${oneLine}`,
  ].join('\n\n');

  const fortune =
    `${luck >= 65 ? '길몽(吉夢)' : luck >= 45 ? '평몽(平夢)' : '경계몽'}. ` +
    `${top.omen} ${second.id !== top.id ? second.omen : ''}`.trim() +
    ` 오늘의 기운은 ${luckLabelOf(luck)}에 해당합니다.`;

  const tags = Array.from(
    new Set([...symbols.flatMap((s) => s.tags), input.mood, top.category]),
  ).slice(0, 6);

  const advice = `${CATEGORY_ADVICE[top.category]} ${MOOD_ADVICE[input.mood]}`;

  const deep: DeepReport = {
    unconscious:
      `깊은 층에서는 "${top.name}"이(가) ${top.category} 영역의 미해결 과제를 상징합니다. ` +
      `${second.id !== top.id ? `"${second.name}"이(가) 이를 ${luck >= 60 ? '지지하고 밀어주는' : '흔들고 있는'} 배경으로 나타났습니다. ` : ''}` +
      `지금의 반복되는 감정 패턴을 한 문장으로 적어본다면, 그것이 이 꿈의 진짜 질문입니다.`,
    wealth:
      luck >= 70
        ? `재물운 상승 구간입니다. 미뤄둔 수입·정산을 확인하면 예상보다 좋은 숫자를 만날 수 있어요. 작은 지출을 정리하는 것만으로도 흐름이 살아납니다.`
        : luck >= 45
          ? `재물운은 평이합니다. 큰 지출보다는 현금 흐름을 정돈하는 데 집중하세요. 들어오는 돈보다 새는 돈을 막는 것이 이득입니다.`
          : `재물운은 잠시 숨 고르는 구간입니다. 충동 구매와 보증·대출 결정은 미루고, 이미 가진 것을 지키는 데 집중하세요.`,
    relation:
      luck >= 65
        ? `관계운이 부드럽습니다. 먼저 연락하는 쪽이 유리하고, 오래 미뤄둔 대화가 자연스럽게 풀립니다.`
        : `관계에서는 한 박자 쉬어가는 것이 좋습니다. 상대의 말을 끝까지 듣는 것만으로도 오해가 줄어듭니다.`,
    action:
      `오늘 바로 할 수 있는 한 가지: ${CATEGORY_ADVICE[top.category]} 그리고 잠들기 전 이 꿈에서 가장 마음에 남은 장면을 한 줄로 적어보세요.`,
  };

  return {
    title,
    oneLine,
    psychology,
    fortune,
    luck,
    luckLabel: luckLabelOf(luck),
    tags,
    advice,
    symbols: symbols.filter((s) => s.id !== 'unknown').map((s) => s.name),
    mood: input.mood,
    deep,
  };
}

/** 그림 프롬프트용 영문 상징 목록 */
export function symbolPromptWords(text: string): string[] {
  const found = detectSymbols(text, 4);
  const words = found.map((s) => s.en);
  if (!words.length) words.push('surreal dreamlike landscape', 'floating lanterns', 'starlit sky');
  return words;
}
