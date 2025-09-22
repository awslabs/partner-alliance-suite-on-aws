/**
 * Système de chargement paresseux des traductions par domaine
 * Permet de charger uniquement les traductions nécessaires à la demande
 */

import { writable, derived, get } from 'svelte/store';
import { locale, addMessages, register } from 'svelte-i18n';
import { translationCache as advancedCache, updateCacheStats } from './translation-cache';

/**
 * Fonction utilitaire pour aplatir les traductions imbriquées
 * Transforme { setup: { title: "Titre" } } en { "domains.enterprise.setup.title": "Titre" }
 */
function flattenTranslations(obj: any, prefix: string = ''): Record<string, string> {
  const flattened: Record<string, string> = {};
  
  function flatten(current: any, currentPrefix: string) {
    if (typeof current === 'string') {
      flattened[currentPrefix] = current;
    } else if (typeof current === 'object' && current !== null) {
      for (const [key, value] of Object.entries(current)) {
        // Ignorer les métadonnées
        if (key === '_metadata') continue;
        
        const newPrefix = currentPrefix ? `${currentPrefix}.${key}` : key;
        flatten(value, newPrefix);
      }
    }
  }
  
  flatten(obj, prefix);
  return flattened;
}

/**
 * Domaines métier disponibles pour le lazy loading
 */
export enum TranslationDomain {
  COMMON = 'common',
  NAVIGATION = 'navigation',
  DASHBOARD = 'dashboard',
  BUSINESS_PLAN = 'businessPlan',
  SWOT = 'swot',
  CVP = 'cvp',
  SOLUTION_MATRIX = 'solutionMatrix',
  CUSTOMER_REFERENCES = 'customerReferences',
  PACKAGED_OFFERINGS = 'packagedOfferings',
  APN_DESIGNATIONS = 'apnDesignations',
  ENTERPRISE = 'enterprise'
}

/**
 * Interface pour les traductions d'un domaine
 */
export interface DomainTranslations {
  [key: string]: any;
}

/**
 * Cache des traductions chargées par domaine et langue
 */
interface TranslationCache {
  [locale: string]: {
    [domain: string]: DomainTranslations;
  };
}

/**
 * Store pour le cache des traductions
 */
export const translationCache = writable<TranslationCache>({});

/**
 * Store pour les domaines en cours de chargement
 */
export const loadingDomains = writable<Set<string>>(new Set());

/**
 * Store pour les domaines chargés
 */
export const loadedDomains = writable<Set<string>>(new Set());

/**
 * Store dérivé pour vérifier si un domaine est chargé
 */
export const isDomainLoaded = derived(
  [loadedDomains],
  ([$loadedDomains]) => (domain: TranslationDomain, targetLocale?: string) => {
    const currentLocale = targetLocale || get(locale) || 'fr';
    const domainKey = `${currentLocale}-${domain}`;
    return $loadedDomains.has(domainKey);
  }
);

/**
 * Store dérivé pour vérifier si un domaine est en cours de chargement
 */
export const isDomainLoading = derived(
  [loadingDomains],
  ([$loadingDomains]) => (domain: TranslationDomain, targetLocale?: string) => {
    const currentLocale = targetLocale || get(locale) || 'fr';
    const domainKey = `${currentLocale}-${domain}`;
    return $loadingDomains.has(domainKey);
  }
);

/**
 * Mapping des domaines vers leurs chemins de fichiers
 */
const DOMAIN_FILE_MAPPING: Record<TranslationDomain, string> = {
  [TranslationDomain.COMMON]: 'common',
  [TranslationDomain.NAVIGATION]: 'navigation',
  [TranslationDomain.DASHBOARD]: 'dashboard',
  [TranslationDomain.BUSINESS_PLAN]: 'business-plan',
  [TranslationDomain.SWOT]: 'swot',
  [TranslationDomain.CVP]: 'cvp',
  [TranslationDomain.SOLUTION_MATRIX]: 'solution-matrix',
  [TranslationDomain.CUSTOMER_REFERENCES]: 'customer-references',
  [TranslationDomain.PACKAGED_OFFERINGS]: 'packaged-offerings',
  [TranslationDomain.APN_DESIGNATIONS]: 'apn-designations',
  [TranslationDomain.ENTERPRISE]: 'enterprise'
};

/**
 * Charge les traductions d'un domaine spécifique
 */
export async function loadDomainTranslations(
  domain: TranslationDomain,
  targetLocale?: string
): Promise<DomainTranslations> {
  const currentLocale = targetLocale || get(locale) || 'fr';
  const domainKey = `${currentLocale}-${domain}`;
  
  // Vérifier si déjà chargé dans le cache avancé
  try {
    const cachedTranslations = advancedCache.get(domain, currentLocale);
    if (cachedTranslations) {
      updateCacheStats();
      // S'assurer que les traductions sont enregistrées avec svelte-i18n même depuis le cache
      const flattenedMessages = flattenTranslations(cachedTranslations, `domains.${domain}`);
      addMessages(currentLocale, flattenedMessages);
      console.log(`✅ Traductions ${domain} récupérées du cache et enregistrées avec svelte-i18n`);
      return cachedTranslations;
    }
  } catch (error) {
    console.warn(`Erreur lors de l'accès au cache avancé pour ${domain}-${currentLocale}:`, error);
    // Continuer avec le cache simple en cas d'erreur
  }

  // Vérifier si déjà chargé dans le cache simple (fallback)
  const cache = get(translationCache);
  if (cache[currentLocale]?.[domain]) {
    // S'assurer que les traductions sont enregistrées avec svelte-i18n même depuis le cache
    const flattenedMessages = flattenTranslations(cache[currentLocale][domain], `domains.${domain}`);
    addMessages(currentLocale, flattenedMessages);
    console.log(`✅ Traductions ${domain} récupérées du cache simple et enregistrées avec svelte-i18n`);
    return cache[currentLocale][domain];
  }
  
  // Vérifier si déjà en cours de chargement
  const loading = get(loadingDomains);
  if (loading.has(domainKey)) {
    // Attendre que le chargement en cours se termine
    return new Promise((resolve, reject) => {
      const unsubscribe = loadingDomains.subscribe(($loading: any) => {
        if (!$loading.has(domainKey)) {
          unsubscribe();
          const updatedCache = get(translationCache);
          if (updatedCache[currentLocale]?.[domain]) {
            resolve(updatedCache[currentLocale][domain]);
          } else {
            reject(new Error(`Failed to load domain ${domain} for locale ${currentLocale}`));
          }
        }
      });
    });
  }
  
  // Marquer comme en cours de chargement
  loadingDomains.update(domains => {
    domains.add(domainKey);
    return domains;
  });
  
  try {
    const fileName = DOMAIN_FILE_MAPPING[domain];
    const translations = await import(`./locales/domains/${currentLocale}/${fileName}.json`);
    
    const translationData = translations.default || translations;

    // Mettre à jour le cache avancé
    try {
      advancedCache.set(domain, currentLocale, translationData);
      updateCacheStats();
    } catch (error) {
      console.warn(`Erreur lors de la mise à jour du cache avancé pour ${domain}-${currentLocale}:`, error);
      // Continuer sans le cache avancé
    }

    // Mettre à jour le cache simple (pour compatibilité)
    translationCache.update(cache => {
      if (!cache[currentLocale]) {
        cache[currentLocale] = {};
      }
      cache[currentLocale][domain] = translationData;
      return cache;
    });
    
    // Enregistrer les traductions du domaine avec svelte-i18n
    // Transformer la structure pour que domains.enterprise.setup.title pointe vers translationData.setup.title
    const flattenedMessages = flattenTranslations(translationData, `domains.${domain}`);
    console.log(`📝 Enregistrement des traductions ${domain} pour ${currentLocale}:`, Object.keys(flattenedMessages));
    addMessages(currentLocale, flattenedMessages);
    
    // Pour les domaines essentiels (common, navigation), enregistrer aussi sans préfixe pour compatibilité
    if (domain === 'common' || domain === 'navigation') {
      const flattenedWithoutPrefix = flattenTranslations(translationData, domain);
      addMessages(currentLocale, flattenedWithoutPrefix);
      console.log(`✅ Traductions ${domain} enregistrées avec et sans préfixe domains.`);
    } else {
      console.log(`✅ Traductions ${domain} enregistrées avec svelte-i18n`);
    }
    
    // Marquer comme chargé
    loadedDomains.update(domains => {
      domains.add(domainKey);
      return domains;
    });
    
    console.log(`✅ Domaine ${domain} chargé et enregistré pour ${currentLocale}`);
    return translationData;
    
  } catch (error) {
    console.error(`❌ Erreur lors du chargement du domaine ${domain} pour ${currentLocale}:`, error);
    throw error;
  } finally {
    // Retirer du chargement en cours
    loadingDomains.update(domains => {
      domains.delete(domainKey);
      return domains;
    });
  }
}

/**
 * Charge plusieurs domaines en parallèle
 */
export async function loadMultipleDomains(
  domains: TranslationDomain[],
  targetLocale?: string
): Promise<Record<TranslationDomain, DomainTranslations>> {
  const currentLocale = targetLocale || get(locale) || 'fr';
  
  try {
    const loadPromises = domains.map(async (domain: any) => {
      const translations = await loadDomainTranslations(domain, currentLocale);
      return { domain, translations };
    });
    
    const results = await Promise.all(loadPromises);
    
    const domainTranslations: Record<TranslationDomain, DomainTranslations> = {} as any;
    results.forEach(({ domain, translations }) => {
      domainTranslations[domain as keyof typeof domainTranslations] = translations;
    });
    
    return domainTranslations;
  } catch (error) {
    console.error(`❌ Erreur lors du chargement multiple des domaines:`, error);
    throw error;
  }
}

/**
 * Précharge les domaines essentiels (common, navigation)
 */
export async function preloadEssentialDomains(targetLocale?: string): Promise<void> {
  const essentialDomains = [
    TranslationDomain.COMMON,
    TranslationDomain.NAVIGATION
  ];
  
  try {
    await loadMultipleDomains(essentialDomains, targetLocale);
    console.log('✅ Domaines essentiels préchargés');
  } catch (error) {
    console.error('❌ Erreur lors du préchargement des domaines essentiels:', error);
    throw error;
  }
}

/**
 * Charge automatiquement les traductions nécessaires pour une route
 */
export async function loadTranslationsForRoute(
  routePath: string,
  targetLocale?: string
): Promise<void> {
  const routeDomainMapping: Record<string, TranslationDomain[]> = {
    '/dashboard': [TranslationDomain.DASHBOARD],
    '/dashboard/business-plan': [TranslationDomain.BUSINESS_PLAN, TranslationDomain.SWOT],
    '/dashboard/swot': [TranslationDomain.SWOT],
    '/dashboard/cvp': [TranslationDomain.CVP],
    '/dashboard/solution-matrix': [TranslationDomain.SOLUTION_MATRIX],
    '/dashboard/customer-references': [TranslationDomain.CUSTOMER_REFERENCES],
    '/dashboard/packaged-offerings': [TranslationDomain.PACKAGED_OFFERINGS],
    '/dashboard/apn-designations': [TranslationDomain.APN_DESIGNATIONS],
    '/dashboard/enterprise': [TranslationDomain.ENTERPRISE]
  };
  
  // Trouver les domaines nécessaires pour cette route
  const domainsToLoad: TranslationDomain[] = [];
  
  for (const [route, domains] of Object.entries(routeDomainMapping)) {
    if (routePath.startsWith(route)) {
      domainsToLoad.push(...domains);
    }
  }
  
  // Toujours charger les domaines essentiels
  domainsToLoad.unshift(TranslationDomain.COMMON, TranslationDomain.NAVIGATION);
  
  // Supprimer les doublons
  const uniqueDomains = Array.from(new Set(domainsToLoad));
  
  try {
    await loadMultipleDomains(uniqueDomains, targetLocale);
    console.log(`✅ Traductions chargées pour la route ${routePath}:`, uniqueDomains);
  } catch (error) {
    console.error(`❌ Erreur lors du chargement des traductions pour ${routePath}:`, error);
    throw error;
  }
}

/**
 * Vide le cache des traductions
 */
export function clearTranslationCache(): void {
  // Vider le cache avancé
  advancedCache.clear();
  updateCacheStats();
  
  // Vider le cache simple
  translationCache.set({});
  loadedDomains.set(new Set());
  console.log('🗑️ Cache des traductions vidé');
}

/**
 * Obtient les statistiques du cache
 */
export function getCacheStats(): {
  totalDomains: number;
  loadedDomains: number;
  cacheSize: number;
  domainsByLocale: Record<string, string[]>;
} {
  const cache = get(translationCache);
  const loaded = get(loadedDomains);
  
  const domainsByLocale: Record<string, string[]> = {};
  let totalSize: number = 0;
  
  for (const [locale, domains] of Object.entries(cache)) {
    domainsByLocale[locale] = Object.keys(domains);
    totalSize += Object.keys(domains).length;
  }
  
  return {
    totalDomains: Object.keys(TranslationDomain).length,
    loadedDomains: loaded.size,
    cacheSize: totalSize,
    domainsByLocale
  };
}

/**
 * Fonction utilitaire pour obtenir une traduction d'un domaine spécifique
 */
export function getDomainTranslation(
  domain: TranslationDomain,
  key: string,
  targetLocale?: string
): string | null {
  const currentLocale = targetLocale || get(locale) || 'fr';
  
  // Essayer d'abord le cache avancé
  const cachedTranslations = advancedCache.get(domain, currentLocale);
  let domainTranslations = cachedTranslations;
  
  // Fallback vers le cache simple
  if (!domainTranslations) {
    const cache = get(translationCache);
    domainTranslations = cache[currentLocale]?.[domain];
  }
  
  if (!domainTranslations) {
    return null;
  }
  
  // Navigation dans l'objet avec la clé (ex: "fields.title")
  const keys = key.split('.');
  let value = domainTranslations;
  
  for (const k of keys) {
    if (value && typeof value === 'object' && k in value) {
      value = value[k];
    } else {
      return null;
    }
  }
  
  return typeof value === 'string' ? value : null;
}