import { LocalStorageService } from '../storage/LocalStorageService';
import { Logger } from '../utils/Logger';

const logger = new Logger('I18nService');

export type SupportedLanguage = 'rw' | 'en';

export class I18nService {
  private static instance: I18nService;
  private currentLanguage: SupportedLanguage = 'rw';
  private readonly storage: LocalStorageService;
  private readonly dictionaries: Partial<Record<SupportedLanguage, Record<string, any>>> = {};
  private readonly loadingPromises: Partial<Record<SupportedLanguage, Promise<Record<string, any>>>> = {};
  private listeners: Array<(lang: SupportedLanguage) => void> = [];

  private constructor() {
    this.storage = LocalStorageService.getInstance();
    const stored = this.storage.getItem<SupportedLanguage>('sifo_language');
    if (stored === 'rw' || stored === 'en') {
      this.currentLanguage = stored;
    } else {
      // Default to Kinyarwanda as required
      this.currentLanguage = 'rw';
    }
    this.updateHtmlLangAttribute(this.currentLanguage);
  }

  public static getInstance(): I18nService {
    if (!I18nService.instance) {
      I18nService.instance = new I18nService();
    }
    return I18nService.instance;
  }

  /**
   * Lazily loads only the active locale chunk so both 95KB dictionaries are not
   * bundled eagerly into the initial entry chunk.
   */
  public async init(): Promise<void> {
    await this.loadDictionary(this.currentLanguage);
  }

  private async loadDictionary(lang: SupportedLanguage): Promise<Record<string, any>> {
    const existing = this.dictionaries[lang];
    if (existing) return existing;

    const inflight = this.loadingPromises[lang];
    if (inflight) return inflight;

    const promise = (
      lang === 'en'
        ? import('../../locales/en.json')
        : import('../../locales/rw.json')
    ).then((mod) => {
      const dict = (mod.default || mod) as Record<string, any>;
      this.dictionaries[lang] = dict;
      delete this.loadingPromises[lang];
      return dict;
    });

    this.loadingPromises[lang] = promise;
    return promise;
  }

  public getLanguage(): SupportedLanguage {
    return this.currentLanguage;
  }

  /**
   * Determine primary language based on user role.
   * Only SYSTEM_ADMIN uses English as their primary and only language.
   * All other roles (TRAINING_ADMIN, TUTOR, STUDENT, GUEST, AGENT, etc.)
   * have Kinyarwanda as their primary language.
   */
  public resolveLanguageForRole(role?: string): SupportedLanguage {
    if (role === 'SYSTEM_ADMIN') {
      return 'en';
    }
    return 'rw';
  }

  public setLanguage(lang: SupportedLanguage, isManualUserSelection = true): void {
    if (lang === this.currentLanguage) return;

    logger.info(`Switching platform language: ${this.currentLanguage} -> ${lang}`);
    this.currentLanguage = lang;
    if (isManualUserSelection) {
      this.storage.setItem('sifo_language', lang);
    }
    this.updateHtmlLangAttribute(lang);

    if (this.dictionaries[lang]) {
      this.listeners.forEach((listener) => listener(lang));
      return;
    }

    // Fetch requested locale chunk on demand, then notify subscribers once ready
    this.loadDictionary(lang)
      .then(() => {
        if (this.currentLanguage === lang) {
          this.listeners.forEach((listener) => listener(lang));
        }
      })
      .catch((err) => {
        logger.warn(`Failed to lazy-load locale '${lang}':`, err);
      });
  }

  public subscribe(listener: (lang: SupportedLanguage) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  /**
   * Translate a nested key (e.g. 'nav.courses') with optional parameters.
   */
  public t(key: string, params?: Record<string, string | number>): string {
    const dict = this.dictionaries[this.currentLanguage];
    const fallbackDict = this.dictionaries.rw || this.dictionaries.en;

    let value = dict ? this.getNestedValue(dict, key) : undefined;
    if (!value && fallbackDict && fallbackDict !== dict) {
      value = this.getNestedValue(fallbackDict, key);
    }

    if (typeof value !== 'string') {
      return key;
    }

    if (params) {
      return Object.entries(params).reduce((acc, [k, v]) => {
        return acc.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
      }, value);
    }

    return value;
  }

  private getNestedValue(obj: Record<string, any>, key: string): string | undefined {
    const keys = key.split('.');
    let current: any = obj;
    for (const k of keys) {
      if (current && typeof current === 'object' && k in current) {
        current = current[k];
      } else {
        return undefined;
      }
    }
    return typeof current === 'string' ? current : undefined;
  }

  private updateHtmlLangAttribute(lang: SupportedLanguage): void {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('lang', lang);
    }
  }
}
