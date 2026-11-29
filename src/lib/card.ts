import { STYLE_BY_ID, type DreamAnalysis, type StyleId } from './engine';

export const CARD_W = 1080;
export const CARD_H = 1620;

export interface CardInput {
  imageDataUrl: string | null;
  imageUrl: string;
  dateLabel: string;
  style: StyleId;
  analysis: DreamAnalysis;
  nickname: string;
  plan: 'free' | 'pro';
}

const GOLD = '#F2D89B';
const LAVENDER = '#C9B6FF';
const INK = '#0B0A1E';

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image load failed'));
    img.src = src;
  });
}

function drawStars(ctx: CanvasRenderingContext2D, seed: number, w: number, h: number) {
  for (let i = 0; i < 90; i += 1) {
    const x = (Math.sin(seed + i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(seed * +(i + 1) + i * 78.233) * 43758.5453) % 1;
    const r = ((i * 13 + seed) % 7) / 4 + 0.6;
    ctx.globalAlpha = 0.18 + (((i * 29 + seed) % 70) / 100) * 0.7;
    ctx.fillStyle = i % 5 === 0 ? GOLD : '#ffffff';
    ctx.beginPath();
    ctx.arc(Math.abs(x) * w, Math.abs(y) * h, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** 1080×1620 타로 카드 렌더 */
export async function renderDreamCard(input: CardInput): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');

  const seed = input.analysis.luck * 13 + input.analysis.title.length * 7;

  // 배경
  const bg = ctx.createLinearGradient(0, 0, CARD_W * 0.4, CARD_H);
  bg.addColorStop(0, '#0a0918');
  bg.addColorStop(0.45, '#191436');
  bg.addColorStop(1, '#2a1b4d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  drawStars(ctx, seed, CARD_W, CARD_H);

  // 외곽 프레임
  ctx.strokeStyle = 'rgba(242,216,155,0.55)';
  ctx.lineWidth = 3;
  roundRect(ctx, 36, 36, CARD_W - 72, CARD_H - 72, 46);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(201,182,255,0.22)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 54, 54, CARD_W - 108, CARD_H - 108, 36);
  ctx.stroke();

  // 상단 라벨
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '500 30px "Pretendard", "Apple SD Gothic Neo", sans-serif';
  ctx.fillText('D R E A M   P A I N T E R', CARD_W / 2, 118);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '400 24px "Pretendard", "Apple SD Gothic Neo", sans-serif';
  ctx.fillText(input.dateLabel, CARD_W / 2, 160);

  // 이미지 영역
  const imgX = 96;
  const imgY = 208;
  const imgW = CARD_W - 192;
  const imgH = 820;
  ctx.save();
  roundRect(ctx, imgX, imgY, imgW, imgH, 34);
  ctx.clip();
  let drawn = false;
  try {
    const src = input.imageDataUrl ?? input.imageUrl;
    const img = await loadImage(src);
    const scale = Math.max(imgW / img.width, imgH / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, imgX + (imgW - dw) / 2, imgY + (imgH - dh) / 2, dw, dh);
    drawn = true;
  } catch {
    drawn = false;
  }
  if (!drawn) {
    const g = ctx.createLinearGradient(imgX, imgY, imgX + imgW, imgY + imgH);
    g.addColorStop(0, '#241a4a');
    g.addColorStop(0.6, '#3b2a6b');
    g.addColorStop(1, '#6a4b9c');
    ctx.fillStyle = g;
    ctx.fillRect(imgX, imgY, imgW, imgH);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '600 46px "Pretendard", "Apple SD Gothic Neo", sans-serif';
    const lines = wrapText(ctx, input.analysis.symbols.join(' · ') || '꿈의 풍경', imgW - 120);
    lines.slice(0, 3).forEach((l, i) => ctx.fillText(l, CARD_W / 2, imgY + imgH / 2 + i * 58));
  }
  // 이미지 하단 그라디언트
  const shade = ctx.createLinearGradient(0, imgY + imgH - 220, 0, imgY + imgH);
  shade.addColorStop(0, 'rgba(10,9,24,0)');
  shade.addColorStop(1, 'rgba(10,9,24,0.92)');
  ctx.fillStyle = shade;
  ctx.fillRect(imgX, imgY + imgH - 220, imgW, 220);
  ctx.restore();

  // 스타일 배지
  const styleName = STYLE_BY_ID[input.style]?.name ?? '몽환 일러스트';
  ctx.font = '500 24px "Pretendard", "Apple SD Gothic Neo", sans-serif';
  const badgeW = ctx.measureText(styleName).width + 56;
  ctx.fillStyle = 'rgba(11,10,30,0.55)';
  roundRect(ctx, imgX + 24, imgY + 24, badgeW, 52, 26);
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,216,155,0.5)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, imgX + 24, imgY + 24, badgeW, 52, 26);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.fillText(styleName, imgX + 24 + badgeW / 2, imgY + 58);

  // 제목
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 56px "Pretendard", "Apple SD Gothic Neo", sans-serif';
  const titleLines = wrapText(ctx, input.analysis.title, CARD_W - 220).slice(0, 2);
  let ty = 1120;
  titleLines.forEach((l) => {
    ctx.fillText(l, CARD_W / 2, ty);
    ty += 70;
  });

  // 한 줄 요약
  ctx.fillStyle = 'rgba(233,225,255,0.82)';
  ctx.font = '400 30px "Pretendard", "Apple SD Gothic Neo", sans-serif';
  const oneLines = wrapText(ctx, input.analysis.oneLine, CARD_W - 260).slice(0, 2);
  oneLines.forEach((l) => {
    ctx.fillText(l, CARD_W / 2, ty + 6);
    ty += 44;
  });

  // 운 점수 원형 게이지
  const cx = CARD_W / 2;
  const cy = 1400;
  const r = 74;
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(255,255,255,0.13)';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  const grd = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  grd.addColorStop(0, LAVENDER);
  grd.addColorStop(1, GOLD);
  ctx.strokeStyle = grd;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * input.analysis.luck) / 100);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 58px "Pretendard", "Apple SD Gothic Neo", sans-serif';
  ctx.fillText(String(input.analysis.luck), cx, cy + 20);
  ctx.fillStyle = 'rgba(233,225,255,0.7)';
  ctx.font = '500 22px "Pretendard", "Apple SD Gothic Neo", sans-serif';
  ctx.fillText(input.analysis.luckLabel, cx, cy + r + 42);

  // 태그
  ctx.font = '500 24px "Pretendard", "Apple SD Gothic Neo", sans-serif';
  const tags = input.analysis.tags.slice(0, 4).map((t) => `#${t}`).join('  ');
  ctx.fillStyle = 'rgba(201,182,255,0.9)';
  ctx.fillText(tags, cx, 1548);

  // 브랜드 / 워터마크
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = '500 22px "Pretendard", "Apple SD Gothic Neo", sans-serif';
  ctx.fillText(`꿈해몽 AI · @${input.nickname}`, cx, 1588);
  if (input.plan !== 'pro') {
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.translate(CARD_W / 2, CARD_H / 2);
    ctx.rotate(-Math.PI / 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 84px "Pretendard", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('DREAM PAINTER', 0, 0);
    ctx.restore();
  }

  return canvas.toDataURL('image/png');
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function shareCard(dataUrl: string, title: string): Promise<'shared' | 'downloaded'> {
  try {
    const blob = await (await fetch(dataUrl)).blob();
    const file = new File([blob], 'dream-painter-card.png', { type: 'image/png' });
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (nav.share && nav.canShare?.({ files: [file] })) {
      await nav.share({ files: [file], title: '꿈해몽 AI', text: title });
      return 'shared';
    }
  } catch {
    /* fall through */
  }
  downloadDataUrl(dataUrl, 'dream-painter-card.png');
  return 'downloaded';
}

export const CARD_COLORS = { INK, GOLD, LAVENDER };
export type { DreamAnalysis };
