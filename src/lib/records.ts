import type { DreamAnalysis, Mood, StyleId } from './engine';

export interface DreamRecord {
  id: string;
  userId: string;
  /** YYYY-MM-DD (로컬 기준) */
  dateKey: string;
  createdAt: string;
  text: string;
  mood: Mood;
  style: StyleId;
  seed: number;
  imageUrl: string;
  usedFallback: boolean;
  /** 달력/목록용 작은 썸네일 (data URL) */
  thumb?: string;
  analysis: DreamAnalysis;
}

const key = (userId: string) => `dp_dreams_${userId}`;
const MAX_RECORDS = 400;

export function loadDreams(userId: string): DreamRecord[] {
  try {
    const raw = localStorage.getItem(key(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as DreamRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDreams(userId: string, dreams: DreamRecord[]): void {
  const trimmed = [...dreams].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, MAX_RECORDS);
  localStorage.setItem(key(userId), JSON.stringify(trimmed));
}

export function upsertDream(userId: string, record: DreamRecord): DreamRecord[] {
  const all = loadDreams(userId).filter((d) => d.id !== record.id);
  const next = [record, ...all];
  saveDreams(userId, next);
  return next;
}

export function removeDream(userId: string, id: string): DreamRecord[] {
  const next = loadDreams(userId).filter((d) => d.id !== id);
  saveDreams(userId, next);
  return next;
}

export function localDateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function dreamsOnDay(dreams: DreamRecord[], dateKey: string): DreamRecord[] {
  return dreams.filter((d) => d.dateKey === dateKey);
}

export function todayCount(dreams: DreamRecord[], now = new Date()): number {
  const today = localDateKey(now);
  return dreams.filter((d) => d.dateKey === today).length;
}

/** 연속 기록 일수 (오늘 또는 어제부터 이어지는 날짜 수) */
export function streakDays(dreams: DreamRecord[], now = new Date()): number {
  const days = new Set(dreams.map((d) => d.dateKey));
  if (!days.size) return 0;
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(localDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!days.has(localDateKey(cursor))) return 0;
  }
  let count = 0;
  while (days.has(localDateKey(cursor))) {
    count += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}

export function monthMatrix(year: number, month: number): (string | null)[][] {
  // month: 0-11, 일요일 시작
  const first = new Date(year, month, 1);
  const startDow = first.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = [];
  for (let i = 0; i < startDow; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push(`${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  const rows: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  return rows;
}
