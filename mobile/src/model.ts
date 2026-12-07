/** steps: أزرار الإضافة السريعة — quran: عدّاد للقرآن (لا يدخل في مجموع الأذكار) */
export const WORSHIPS = [
  { key: 'istighfar', name: 'الاستغفار', phrase: 'أستغفر الله وأتوب إليه' },
  { key: 'salat', name: 'الصلاة على النبي', phrase: 'اللهم صلِّ وسلِّم على نبينا محمد' },
  { key: 'hawqala', name: 'الحوقلة', phrase: 'لا حول ولا قوة إلا بالله' },
  { key: 'tasbih', name: 'التسبيح', phrase: 'سبحان الله وبحمده' },
  { key: 'tahlil', name: 'التهليل', phrase: 'لا إله إلا الله' },
  { key: 'takbir', name: 'التكبير', phrase: 'الله أكبر' },
  { key: 'tahmid', name: 'التحميد', phrase: 'الحمد لله' },
  { key: 'istirja', name: 'الاسترجاع', phrase: 'إنا لله وإنا إليه راجعون' },
  { key: 'hasbala', name: 'الحسبلة', phrase: 'حسبي الله ونعم الوكيل' },
  { key: 'quranJuz', name: 'قراءة القرآن', phrase: 'عدد الأجزاء المقروءة', unit: 'جزء', quran: true, steps: [1, 5, 10] },
  { key: 'quranKhatma', name: 'ختمات القرآن', phrase: 'عدد الختمات الكاملة', unit: 'ختمة', quran: true, steps: [1] },
] as const;

type W = (typeof WORSHIPS)[number];
export const isQuran = (w: W) => 'quran' in w && w.quran === true;
export const DHIKR = WORSHIPS.filter((w) => !isQuran(w));
export const QURAN = WORSHIPS.filter(isQuran);
export const stepsOf = (w: W): readonly number[] => ('steps' in w ? w.steps : [1, 100, 1000]);

export type WorshipKey = (typeof WORSHIPS)[number]['key'];
export type Counts = Partial<Record<WorshipKey, number>>;

export interface Person {
  id: string;
  name: string;
  isDeleted: boolean;
  updatedAt: string; // ISO UTC
  dirty?: boolean;   // تغيّر محليًا ولم يُرفع بعد
}

export interface Entry {
  id: string;
  personId: string;
  date: string; // YYYY-MM-DD
  counts: Counts;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  dirty?: boolean;
}

export interface Auth {
  token: string;
  userId: string;
  name: string;
  email: string;
  /** انتهت الجلسة (مثلًا تغيّرت كلمة المرور من جهاز آخر): البيانات باقية حتى يُعاد الدخول */
  expired?: boolean;
}

export type Period = 'day' | 'week' | 'month' | 'all';

export const MAX_PER_ENTRY = 10_000_000;

// ---------- أدوات ----------
const nf = (() => {
  try { return new Intl.NumberFormat('ar-SA'); } catch { return null; }
})();
export const fmt = (n: number | undefined) => (nf ? nf.format(n || 0) : String(n || 0));

const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseYmd = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (s: string, n: number) => {
  const d = parseYmd(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
};
export const today = () => ymd(new Date());

export function gregorianLabel(s: string) {
  try {
    return parseYmd(s).toLocaleDateString('ar-SA-u-ca-gregory', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  } catch { return s; }
}
export function hijriLabel(s: string) {
  try {
    const t = parseYmd(s).toLocaleDateString('ar-SA-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' });
    return /[؀-ۿ]/.test(t) ? t : '';
  } catch { return ''; }
}

/** يقبل الأرقام العربية والإنجليزية: "١٠٠٠٠" أو "10000" */
export function parseCount(text: string) {
  const western = text.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0))
    .replace(/[^0-9]/g, '');
  const n = parseInt(western, 10);
  return Number.isFinite(n) ? Math.min(n, MAX_PER_ENTRY) : 0;
}

export function uuid() {
  const g = globalThis as { crypto?: { randomUUID?: () => string } };
  if (g.crypto?.randomUUID) return g.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/** مجموع الأذكار فقط (القرآن يُحسب بالأجزاء والختمات منفصلًا) */
export const sumCounts = (c: Counts) => DHIKR.reduce((a, w) => a + (c[w.key] || 0), 0);
/** هل في القراءة أي عدد (ذكر أو قرآن) */
export const hasAny = (c: Counts) => WORSHIPS.some((w) => (c[w.key] || 0) > 0);

export function inPeriod(date: string, period: Period, anchor: string) {
  if (period === 'all') return true;
  if (period === 'day') return date === anchor;
  if (period === 'month') return date.slice(0, 7) === anchor.slice(0, 7);
  return date <= anchor && date >= addDays(anchor, -6);
}

export function totals(entries: Entry[]) {
  const t: Record<string, number> = {};
  let all = 0;
  for (const e of entries) for (const w of WORSHIPS) {
    const v = e.counts[w.key] || 0;
    t[w.key] = (t[w.key] || 0) + v;
    if (!isQuran(w)) all += v;
  }
  return { t: t as Record<WorshipKey, number>, all };
}
