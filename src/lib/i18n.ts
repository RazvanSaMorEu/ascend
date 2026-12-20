import { RO } from './i18n-ro';

export type Lang = 'en' | 'ro';

let current: Lang = 'en';

/** The phone's language, used until the person picks one in Settings. */
export function deviceLang(): Lang {
  try {
    const loc = Intl.DateTimeFormat().resolvedOptions().locale ?? '';
    return loc.toLowerCase().startsWith('ro') ? 'ro' : 'en';
  } catch {
    return 'en';
  }
}

export function setLang(l: Lang) {
  current = l;
}

export function getLang(): Lang {
  return current;
}

/** Locale for dates and numbers: Romanian formats in Romanian, else the phone's own. */
export function uiLocale(): string | undefined {
  return current === 'ro' ? 'ro-RO' : undefined;
}

/**
 * Translate an English UI string. The English text is the key, so untranslated
 * strings fall back to English. `{name}` placeholders are filled from `vars`.
 */
export function tr(en: string, vars?: Record<string, string | number>): string {
  let s = current === 'ro' ? (RO[en] ?? en) : en;
  const n = vars?.n;
  // Count strings hold three Romanian forms, "one|few|many". A range like "6–10" takes "few".
  if (s.includes('|')) s = s.split('|')[typeof n === 'number' ? roForm(n) : 1] ?? s;
  else if (current !== 'ro' && n === 1 && EN_ONE[en]) s = EN_ONE[en];
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

/** English singulars for count strings ("1 set", not "1 sets"). */
const EN_ONE: Record<string, string> = {
  '{n} sets': '{n} set',
  '{n} reps': '{n} rep',
  '{n} exercises': '{n} exercise',
  '{n} sets × {a}–{b}, rest {r}s': '{n} set × {a}–{b}, rest {r}s',
  '{n} wk': '{n} wk',
  'Imported {n} workouts.': 'Imported {n} workout.',
};

/** Which Romanian form: 0 = one (1 set), 1 = few (0, 2–19: 5 seturi), 2 = many (20+: 20 de seturi). */
function roForm(n: number): 0 | 1 | 2 {
  if (n === 1) return 0;
  const r = Math.abs(n) % 100;
  return n === 0 || !Number.isInteger(n) || (r >= 1 && r <= 19) ? 1 : 2;
}

/** Romanian plural: 1 zi, 2–19 zile, 20+ de zile. English: 1 day, 2 days. */
export function plural(n: number, en: [string, string], ro: [string, string, string]): string {
  if (current === 'ro') return `${n} ${ro[roForm(n)]}`;
  return `${n} ${n === 1 ? en[0] : en[1]}`;
}

/** A label map that reads through `tr`, so module-level constants follow the language. */
export function translated<K extends string>(en: Record<K, string>, ns: string): Record<K, string> {
  return new Proxy(en, {
    get: (t, k) => {
      if (typeof k !== 'string' || !(k in t)) return Reflect.get(t, k);
      // Namespaced key, so "Back" the muscle never turns a "Back" button into "Spate".
      const key = `${ns}:${t[k as K]}`;
      const v = tr(key);
      return v === key ? t[k as K] : v;
    },
  });
}
