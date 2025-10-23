export interface LocaleConfig {
  code: string;
  name: string;
  flag: string;
}

export interface LanguageChangeEvent {
  from: string;
  to: string;
  timestamp: number;
  success: boolean;
}

export interface TranslationError {
  key: string;
  message: string;
  locale: string;
}

export interface I18nStats {
  totalKeys: number;
  loadedKeys: number;
  missingKeys: string[];
  errors: TranslationError[];
}