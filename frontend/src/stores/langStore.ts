// SPDX-License-Identifier: AGPL-3.0-only

import { create } from 'zustand';
import i18n, { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../i18n';

interface LangState {
  lang: SupportedLanguage;
  setLang: (lang: SupportedLanguage) => void;
}

function resolveInitialLang(): SupportedLanguage {
  const current = (i18n.resolvedLanguage || i18n.language || 'ru').slice(0, 2);
  return (SUPPORTED_LANGUAGES as readonly string[]).includes(current)
    ? (current as SupportedLanguage)
    : 'ru';
}

export const useLangStore = create<LangState>((set) => ({
  lang: resolveInitialLang(),
  setLang: (lang) => {
    i18n.changeLanguage(lang);
    set({ lang });
  },
}));
