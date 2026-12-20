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

/**
 * Translate an English UI string. The English text is the key, so untranslated
 * strings fall back to English. `{name}` placeholders are filled from `vars`.
 */
export function tr(en: string, vars?: Record<string, string | number>): string {
  let s = current === 'ro' ? (RO[en] ?? en) : en;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

/** Romanian plural: 1 zi, 2–19 zile, 20+ de zile. English: 1 day, 2 days. */
export function plural(n: number, en: [string, string], ro: [string, string, string]): string {
  if (current === 'ro') {
    if (n === 1) return `${n} ${ro[0]}`;
    const r = n % 100;
    return n === 0 || (r >= 1 && r <= 19) ? `${n} ${ro[1]}` : `${n} ${ro[2]}`;
  }
  return `${n} ${n === 1 ? en[0] : en[1]}`;
}

/** A label map that reads through `tr`, so module-level constants follow the language. */
export function translated<K extends string>(en: Record<K, string>): Record<K, string> {
  return new Proxy(en, { get: (t, k) => (typeof k === 'string' && k in t ? tr(t[k as K]) : Reflect.get(t, k)) });
}
