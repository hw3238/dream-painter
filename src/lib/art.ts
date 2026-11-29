import { ART_STYLES, STYLE_BY_ID, type Mood, type StyleId, symbolPromptWords } from './engine';

const MOOD_EN: Record<Mood, string> = {
  신비로움: 'mysterious mystical atmosphere',
  평온함: 'serene calm atmosphere, gentle light',
  설렘: 'romantic anticipation, sparkling warm light',
  불안: 'uneasy surreal atmosphere, long shadows',
  기이함: 'eerie surreal dream logic',
  행복: 'joyful warm golden atmosphere',
};

export interface ArtRequest {
  text: string;
  mood: Mood;
  style: StyleId;
  seed: number;
}

export function buildImagePrompt({ text, mood, style }: ArtRequest): string {
  const styleSpec = STYLE_BY_ID[style] ?? ART_STYLES[0];
  // 이미지 모델은 짧고 주제가 앞에 오는 프롬프트를 잘 따른다.
  // 상징 2개만 사용하고 화풍은 뒤에 붙인다.
  const words = symbolPromptWords(text).slice(0, 2);
  return [
    words.join(', '),
    MOOD_EN[mood],
    styleSpec.en,
    'vertical composition, cinematic wide shot, highly detailed, no text',
  ].join(', ');
}

export function buildImageUrl(req: ArtRequest, model = 'flux'): string {
  const prompt = buildImagePrompt(req);
  const params = new URLSearchParams({
    width: '768',
    height: '1024',
    nologo: 'true',
    seed: String(req.seed),
    model,
  });
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${params.toString()}`;
}

/**
 * 고품질 SVG 폴백 — 네트워크/생성 실패 시에도 화면이 비지 않도록
 * 상징 이름과 별빛 그라디언트로 카드를 그린다.
 */
export function fallbackSvg(title: string, seed: number): string {
  const hue = seed % 360;
  const hue2 = (hue + 48) % 360;
  const stars = Array.from({ length: 46 }, (_, i) => {
    const x = ((seed * (i + 7) * 37) % 768);
    const y = ((seed * (i + 13) * 53) % 1024);
    const r = ((i * 7 + seed) % 5) / 3 + 0.6;
    const o = 0.25 + (((i * 17 + seed) % 60) / 100);
    return `<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="#fff6d8" opacity="${o.toFixed(2)}"/>`;
  }).join('');
  const safeTitle = title.replace(/[<>&]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="1024" viewBox="0 0 768 1024">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0%" stop-color="#0b0a1e"/>
      <stop offset="45%" stop-color="hsl(${hue} 55% 22%)"/>
      <stop offset="100%" stop-color="hsl(${hue2} 65% 45%)"/>
    </linearGradient>
    <radialGradient id="moon" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stop-color="#fff8e2"/>
      <stop offset="70%" stop-color="#f6d98a" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#f6d98a" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stop-color="#c9b6ff" stop-opacity="0.75"/>
      <stop offset="100%" stop-color="#c9b6ff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="768" height="1024" fill="url(#sky)"/>
  <circle cx="540" cy="250" r="210" fill="url(#glow)"/>
  <circle cx="540" cy="250" r="96" fill="url(#moon)"/>
  <path d="M0 760 Q190 660 380 740 T768 700 L768 1024 L0 1024 Z" fill="hsl(${hue} 45% 12%)" opacity="0.85"/>
  <path d="M0 840 Q220 760 430 820 T768 790 L768 1024 L0 1024 Z" fill="hsl(${hue} 60% 8%)" opacity="0.9"/>
  ${stars}
  <text x="384" y="932" font-family="sans-serif" font-size="30" fill="#f3e6ff" text-anchor="middle" opacity="0.9">${safeTitle}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function svgToPngDataUrl(svgDataUrl: string, width = 768, height = 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('no canvas'));
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('svg load failed'));
    img.src = svgDataUrl;
  });
}

export interface GeneratedArt {
  url: string;
  dataUrl: string | null;
  fallback: boolean;
  /** fallback 원인 — UI 안내 문구 분기 */
  reason?: 'rate_limit' | 'busy' | 'error';
}

async function fetchImage(url: string, timeoutMs: number, outer?: AbortSignal): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  outer?.addEventListener('abort', onAbort);
  try {
    const res = await fetch(url, { signal: controller.signal, mode: 'cors' });
    if (!res.ok) {
      const err = new Error(`image ${res.status}`) as Error & { status?: number };
      err.status = res.status;
      throw err;
    }
    const blob = await res.blob();
    if (!blob.type.startsWith('image/') || blob.size < 2048) throw new Error('bad image');
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('read failed'));
      reader.readAsDataURL(blob);
    });
  } finally {
    clearTimeout(timer);
    outer?.removeEventListener('abort', onAbort);
  }
}

/**
 * pollinations.ai 에서 실제 AI 이미지를 받아온다.
 * 무료 등급은 서버가 자주 혼잡(503)하므로 flux → turbo 순으로 한 번 더 시도하고,
 * 그래도 실패하면 고품질 SVG 폴백을 돌려준다.
 * (402/429 = 45초당 1장 무료 한도 → 재시도 없이 바로 폴백)
 */
export async function generateArt(req: ArtRequest, opts?: { signal?: AbortSignal; timeoutMs?: number }): Promise<GeneratedArt> {
  const timeoutMs = opts?.timeoutMs ?? 40000;
  let lastReason: GeneratedArt['reason'] = 'error';

  for (const model of ['flux', 'turbo'] as const) {
    const url = buildImageUrl(req, model);
    try {
      const dataUrl = await fetchImage(url, timeoutMs, opts?.signal);
      return { url, dataUrl, fallback: false };
    } catch (err) {
      const status = (err as { status?: number }).status ?? 0;
      if (status === 402 || status === 429) {
        lastReason = 'rate_limit';
        break;
      }
      lastReason = status >= 500 ? 'busy' : 'error';
      if (opts?.signal?.aborted) break;
      await new Promise((r) => setTimeout(r, 2200));
    }
  }

  const svg = fallbackSvg('Dream Painter', req.seed);
  let dataUrl: string | null = null;
  try {
    dataUrl = await svgToPngDataUrl(svg);
  } catch {
    dataUrl = null;
  }
  return { url: svg, dataUrl, fallback: true, reason: lastReason };
}
