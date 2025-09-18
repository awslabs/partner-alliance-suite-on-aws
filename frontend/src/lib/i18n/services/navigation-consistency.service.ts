/**
 * Service de validation de la cohérence de navigation
 * S'assure que la langue reste cohérente lors de la navigation
 */

import { writable, derived, get } from 'svelte/store';
import { page } from '$app/stores';
import { goto } from '$app/navigation';
import { browser } from '$app/environment';
import { locale, getCurrentLocale } from '$lib/i18n';
import { languagePreferenceService, type LanguageChangeEvent } from './language-preference.service';

// Types
export interface NavigationState {
  currentRoute: string;
  currentLocale: string;
  previousRoute?: string;
  previousLocale?: string;
  timestamp: string;
  consistent: boolean;
}

export interface InconsistencyEvent {
  route: string;
  expectedLocale: string;
  actualLocale: string;
  timestamp: string;
  resolved: boolean;
  resolutionMethod?: 'redirect' | 'locale_change' | 'user_choice';
}

export interface NavigationRule {
  pattern: string | RegExp;
  requiredLocale?: string;
  allowedLocales?: string[];
  redirectOnMismatch?: boolean;
  priority: number;
}

// Stores
export const navigationState = writable<NavigationState>({
  currentRoute: '/',
  currentLocale: 'fr',
  timestamp: new Date().toISOString(),
  consistent: true
});

export const inconsistencyEvents = writable<InconsistencyEvent[]>([]);
export const navigationRules = writable<NavigationRule[]>([]);
export const isNavigationConsistent = derived(navigationState, ($state) => $state.consistent);

/**
 * Service de validation de la cohérence de navigation
 */
export class NavigationConsistencyService {
  private static instance: NavigationConsistencyService;
  private initialized = false;
  private rules: NavigationRule[] = [];
  private lastKnownRoute = '/';
  private lastKnownLocale = 'fr';
  private checkInterval: number | null = null;

  static getInstance(): NavigationConsistencyService {
    if (!NavigationConsistencyService.instance) {
      NavigationConsistencyService.instance = new NavigationConsistencyService();
    }
    return NavigationConsistencyService.instance;
  }

  /**
   * Initialise le service de cohérence de navigation
   */
  async initialize(): Promise<void> {
    if (this.initialized || !browser) return;

    try {
      // Initialiser les règles par défaut
      this.initializeDefaultRules();
      
      // Écouter les changements de page
      this.setupPageListener();
      
      // Écouter les changements de locale
      this.setupLocaleListener();
      
      // Écouter les changements de langue
      this.setupLanguageChangeListener();
      
      // Démarrer la vérification périodique
      this.startPeriodicCheck();
      
      // État initial
      this.updateNavigationState(get(page)?.url?.pathname || '/', getCurrentLocale());
      
      this.initialized = true;
      console.log('✅ Service de cohérence de navigation initialisé');
    } catch (error) {
      console.error('❌ Erreur lors de l\'initialisation du service de cohérence:', error);
      throw error;
    }
  }

  /**
   * Initialise les règles par défaut
   */
  private initializeDefaultRules(): void {
    this.rules = [
      // Règle générale : maintenir la cohérence sur toutes les routes
      {
        pattern: '.*',
        redirectOnMismatch: false,
        priority: 1
      },
      // Règles spécifiques pour certaines routes si nécessaire
      {
        pattern: '/admin.*',
        allowedLocales: ['fr', 'en'],
        redirectOnMismatch: true,
        priority: 10
      }
    ];
    
    navigationRules.set([...this.rules]);
  }

  /**
   * Configure l'écoute des changements de page
   */
  private setupPageListener(): void {
    if (!browser) return;

    page.subscribe(($page) => {
      if ($page?.url?.pathname) {
        this.handleRouteChange($page.url.pathname);
      }
    });
  }

  /**
   * Configure l'écoute des changements de locale
   */
  private setupLocaleListener(): void {
    locale.subscribe((newLocale) => {
      if (newLocale && this.initialized) {
        this.handleLocaleChange(newLocale);
      }
    });
  }

  /**
   * Configure l'écoute des changements de langue
   */
  private setupLanguageChangeListener(): void {
    languagePreferenceService.addChangeListener((event: LanguageChangeEvent) => {
      if (event.success) {
        this.validateConsistencyAfterLanguageChange(event);
      }
    });
  }

  /**
   * Gère un changement de route
   */
  private handleRouteChange(newRoute: string): void {
    const currentLocale = getCurrentLocale();
    
    // Vérifier la cohérence avec les règles
    const isConsistent = this.validateRouteConsistency(newRoute, currentLocale);
    
    // Mettre à jour l'état
    this.updateNavigationState(newRoute, currentLocale, isConsistent);
    
    // Gérer les incohérences si nécessaire
    if (!isConsistent) {
      this.handleInconsistency(newRoute, currentLocale);
    }
    
    this.lastKnownRoute = newRoute;
  }

  /**
   * Gère un changement de locale
   */
  private handleLocaleChange(newLocale: string): void {
    const currentRoute = get(page)?.url?.pathname || this.lastKnownRoute;
    
    // Vérifier la cohérence
    const isConsistent = this.validateRouteConsistency(currentRoute, newLocale);
    
    // Mettre à jour l'état
    this.updateNavigationState(currentRoute, newLocale, isConsistent);
    
    this.lastKnownLocale = newLocale;
  }

  /**
   * Valide la cohérence d'une route avec une locale
   */
  private validateRouteConsistency(route: string, locale: string): boolean {
    // Trouver la règle applicable
    const applicableRule = this.findApplicableRule(route);
    
    if (!applicableRule) {
      return true; // Pas de règle = cohérent par défaut
    }
    
    // Vérifier si la locale est autorisée
    if (applicableRule.allowedLocales) {
      return applicableRule.allowedLocales.includes(locale);
    }
    
    // Vérifier si une locale spécifique est requise
    if (applicableRule.requiredLocale) {
      return applicableRule.requiredLocale === locale;
    }
    
    return true; // Pas de restriction = cohérent
  }

  /**
   * Trouve la règle applicable pour une route
   */
  private findApplicableRule(route: string): NavigationRule | null {
    const applicableRules = this.rules.filter(rule => {
      if (typeof rule.pattern === 'string') {
        return new RegExp(rule.pattern).test(route);
      } else {
        return rule.pattern.test(route);
      }
    });
    
    // Retourner la règle avec la priorité la plus élevée
    return applicableRules.sort((a, b) => b.priority - a.priority)[0] || null;
  }

  /**
   * Met à jour l'état de navigation
   */
  private updateNavigationState(route: string, locale: string, consistent = true): void {
    navigationState.update(state => ({
      previousRoute: state.currentRoute,
      previousLocale: state.currentLocale,
      currentRoute: route,
      currentLocale: locale,
      timestamp: new Date().toISOString(),
      consistent
    }));
  }

  /**
   * Gère une incohérence détectée
   */
  private handleInconsistency(route: string, actualLocale: string): void {
    const applicableRule = this.findApplicableRule(route);
    
    if (!applicableRule) return;
    
    const expectedLocale = applicableRule.requiredLocale || 
                          (applicableRule.allowedLocales?.[0]) || 
                          actualLocale;
    
    const inconsistency: InconsistencyEvent = {
      route,
      expectedLocale,
      actualLocale,
      timestamp: new Date().toISOString(),
      resolved: false
    };
    
    // Enregistrer l'incohérence
    inconsistencyEvents.update(events => [...events, inconsistency]);
    
    console.warn(`⚠️ Incohérence de navigation détectée:`, {
      route,
      expected: expectedLocale,
      actual: actualLocale
    });
    
    // Tenter de résoudre automatiquement
    if (applicableRule.redirectOnMismatch) {
      this.resolveInconsistency(inconsistency, 'locale_change');
    }
  }

  /**
   * Résout une incohérence
   */
  private async resolveInconsistency(
    inconsistency: InconsistencyEvent,
    method: 'redirect' | 'locale_change' | 'user_choice'
  ): Promise<void> {
    try {
      switch (method) {
        case 'locale_change':
          // Changer la locale pour correspondre à la route
          await languagePreferenceService.changeLanguage(inconsistency.expectedLocale, true, 'system');
          break;
          
        case 'redirect':
          // Rediriger vers une route appropriée (implémentation future)
          console.log(`🔄 Redirection nécessaire vers une route compatible avec ${inconsistency.actualLocale}`);
          break;
          
        case 'user_choice':
          // Laisser l'utilisateur choisir (implémentation future)
          console.log('👤 Choix utilisateur requis pour résoudre l\'incohérence');
          break;
      }
      
      // Marquer comme résolu
      inconsistencyEvents.update(events => 
        events.map(event => 
          event === inconsistency 
            ? { ...event, resolved: true, resolutionMethod: method }
            : event
        )
      );
      
      console.log(`✅ Incohérence résolue par ${method}`);
      
    } catch (error) {
      console.error(`❌ Erreur lors de la résolution de l'incohérence:`, error);
    }
  }

  /**
   * Valide la cohérence après un changement de langue
   */
  private validateConsistencyAfterLanguageChange(event: LanguageChangeEvent): void {
    const currentRoute = get(page)?.url?.pathname || this.lastKnownRoute;
    const isConsistent = this.validateRouteConsistency(currentRoute, event.to);
    
    this.updateNavigationState(currentRoute, event.to, isConsistent);
    
    if (!isConsistent) {
      console.warn(`⚠️ Changement de langue créé une incohérence:`, {
        route: currentRoute,
        newLocale: event.to
      });
    }
  }

  /**
   * Démarre la vérification périodique
   */
  private startPeriodicCheck(): void {
    if (this.checkInterval) return;
    
    this.checkInterval = window.setInterval(() => {
      this.performPeriodicCheck();
    }, 30000); // Vérifier toutes les 30 secondes
  }

  /**
   * Effectue une vérification périodique
   */
  private performPeriodicCheck(): void {
    const currentRoute = get(page)?.url?.pathname || '/';
    const currentLocale = getCurrentLocale();
    
    // Vérifier si l'état a changé sans notification
    if (currentRoute !== this.lastKnownRoute || currentLocale !== this.lastKnownLocale) {
      console.log('🔍 Changement d\'état détecté lors de la vérification périodique');
      this.handleRouteChange(currentRoute);
    }
    
    // Vérifier la cohérence générale
    const isConsistent = this.validateRouteConsistency(currentRoute, currentLocale);
    const currentState = get(navigationState);
    
    if (isConsistent !== currentState.consistent) {
      this.updateNavigationState(currentRoute, currentLocale, isConsistent);
    }
  }

  /**
   * Arrête la vérification périodique
   */
  private stopPeriodicCheck(): void {
    if (this.checkInterval) {
      window.clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  /**
   * Ajoute une règle de navigation
   */
  addRule(rule: NavigationRule): void {
    this.rules.push(rule);
    this.rules.sort((a, b) => b.priority - a.priority);
    navigationRules.set([...this.rules]);
  }

  /**
   * Supprime une règle de navigation
   */
  removeRule(pattern: string | RegExp): void {
    const patternStr = typeof pattern === 'string' ? pattern : pattern.source;
    this.rules = this.rules.filter(rule => {
      const rulePatternStr = typeof rule.pattern === 'string' ? rule.pattern : rule.pattern.source;
      return rulePatternStr !== patternStr;
    });
    navigationRules.set([...this.rules]);
  }

  /**
   * Force une vérification de cohérence
   */
  forceConsistencyCheck(): boolean {
    const currentRoute = get(page)?.url?.pathname || '/';
    const currentLocale = getCurrentLocale();
    const isConsistent = this.validateRouteConsistency(currentRoute, currentLocale);
    
    this.updateNavigationState(currentRoute, currentLocale, isConsistent);
    
    return isConsistent;
  }

  /**
   * Obtient les statistiques du service
   */
  getStats(): {
    totalInconsistencies: number;
    resolvedInconsistencies: number;
    activeRules: number;
    currentState: NavigationState;
  } {
    const events = get(inconsistencyEvents);
    const state = get(navigationState);
    
    return {
      totalInconsistencies: events.length,
      resolvedInconsistencies: events.filter(e => e.resolved).length,
      activeRules: this.rules.length,
      currentState: state
    };
  }

  /**
   * Efface l'historique des incohérences
   */
  clearInconsistencyHistory(): void {
    inconsistencyEvents.set([]);
  }

  /**
   * Nettoie le service
   */
  cleanup(): void {
    this.stopPeriodicCheck();
    this.initialized = false;
  }
}

// Instance singleton
export const navigationConsistencyService = NavigationConsistencyService.getInstance();

// Fonctions utilitaires
export async function initializeNavigationConsistency(): Promise<void> {
  return navigationConsistencyService.initialize();
}

export function addNavigationRule(rule: NavigationRule): void {
  navigationConsistencyService.addRule(rule);
}

export function removeNavigationRule(pattern: string | RegExp): void {
  navigationConsistencyService.removeRule(pattern);
}

export function checkNavigationConsistency(): boolean {
  return navigationConsistencyService.forceConsistencyCheck();
}

export function getNavigationStats() {
  return navigationConsistencyService.getStats();
}