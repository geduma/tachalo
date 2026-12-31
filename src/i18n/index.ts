import { es } from './es'
import { en } from './en'
import type { TranslationShape } from './es'

// `es` is the source of truth. `en` is typed against `es` (TranslationShape),
// so `tsc -b` fails if a key added to `es` is missing from `en`.
export type Lang = 'es' | 'en'

export const dictionaries: Record<Lang, TranslationShape> = { es, en }

const LANG_STORAGE_KEY = 'geduma_kids_language'

export function getStoredLang(): Lang {
  if (typeof localStorage === 'undefined') return 'es'
  const raw = localStorage.getItem(LANG_STORAGE_KEY)
  return raw === 'es' || raw === 'en' ? raw : 'es'
}

export function setStoredLang(lang: Lang): void {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(LANG_STORAGE_KEY, lang)
}

export function t(key: string, lang: Lang = 'es'): string {
  const dict: TranslationShape = dictionaries[lang] ?? dictionaries.es
  const parts = key.split('.')
  let node: unknown = dict
  for (const part of parts) {
    if (node === null || node === undefined || typeof node !== 'object') {
      return key
    }
    node = (node as Record<string, unknown>)[part]
  }
  return typeof node === 'string' ? node : key
}
