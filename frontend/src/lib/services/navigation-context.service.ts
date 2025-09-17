  import { t } from '$lib/utils/temp-i18n';
// Mock temporaire pour SvelteKit
const goto = async (url: string) => {
  if (typeof window !== 'undefined') {
    window.location.href = url;
  }
};

/**
 * Interface pour le contexte de navigation Business Plan
 */
export interface NavigationContext {
  businessPlanId: string;
  tab: 'swot' | 'matrix' | 'roadmap';
  returnUrl: string;
}

/**
 * Service de navigation contextuelle pour l'intégration des onglets Business Plan
 * Gère la construction d'URLs avec contexte et la navigation de retour
 */
export class NavigationContextService {
  /**
   * Construit une URL d'édition avec les paramètres de contexte Business Plan
   */
  static buildEditUrl(type: 'matrix' | 'roadmap', id: string, context: NavigationContext): string {
    const baseUrl = `/dashboard/${type}/${id}/edit`;
    const params = new URLSearchParams({
      returnTo: 'business-plan',
      businessPlanId: context.businessPlanId,
      tab: context.tab
    });
    return `${baseUrl}?${params.toString()}`;
  }
  
  /**
   * Construit une URL de création avec les paramètres de contexte Business Plan
   */
  static buildCreateUrl(type: 'matrix' | 'roadmap', context: NavigationContext): string {
    const baseUrl = `/dashboard/${type}/create`;
    const params = new URLSearchParams({
      returnTo: 'business-plan',
      businessPlanId: context.businessPlanId,
      tab: context.tab
    });
    return `${baseUrl}?${params.toString()}`;
  }
  
  /**
   * Parse les paramètres de contexte depuis une URL
   * Retourne null si l'URL ne contient pas de contexte Business Plan valide
   */
  static parseReturnContext(url: string): NavigationContext | null {
    try {
      // Handle both relative and absolute URLs
      const urlObj = url.startsWith('http') 
        ? new URL(url) 
        : new URL(url, 'http://localhost');
      const params = urlObj.searchParams;
      
      // Vérifier que c'est bien un contexte Business Plan
      if (params.get('returnTo') !== 'business-plan') {
        return null;
      }
      
      const businessPlanId = params.get('businessPlanId');
      const tab = params.get('tab') as 'swot' | 'matrix' | 'roadmap';
      
      // Valider les paramètres requis
      if (!businessPlanId || !tab) {
        return null;
      }
      
      // Valider que le tab est valide
      if (!['swot', 'matrix', 'roadmap'].includes(tab)) {
        return null;
      }
      
      return {
        businessPlanId,
        tab,
        returnUrl: `/dashboard/business-plan/${businessPlanId}?tab=${tab}`
      };
    } catch (error) {
      // URL invalide
      return null;
    }
  }
  
  /**
   * Gère la navigation de retour vers le Business Plan avec le bon onglet
   */
  static async handleReturn(context: NavigationContext): Promise<void> {
    // Validation du contexte
    if (!context || typeof context !== 'object') {
      throw new Error('context is required and must be an object');
    }
    
    if (!context.businessPlanId || typeof context.businessPlanId !== 'string') {
      throw new Error('context.businessPlanId is required and must be a string');
    }
    
    if (!context.tab || !['swot', 'matrix', 'roadmap'].includes(context.tab)) {
      throw new Error('context.tab is required and must be one of: swot, matrix, roadmap');
    }
    
    if (!context.returnUrl || typeof context.returnUrl !== 'string') {
      throw new Error('context.returnUrl is required and must be a string');
    }
    
    await goto(context.returnUrl);
  }
  
  /**
   * Construit le contexte de navigation pour un Business Plan et un onglet donnés
   */
  static createContext(businessPlanId: string, tab: 'swot' | 'matrix' | 'roadmap'): NavigationContext {
    // Validation des paramètres
    if (!businessPlanId || typeof businessPlanId !== 'string' || businessPlanId.trim() === '') {
      throw new Error('businessPlanId is required and must be a non-empty string');
    }
    
    const validTabs = ['swot', 'matrix', 'roadmap'];
    if (!tab || !validTabs.includes(tab)) {
      throw new Error(`tab must be one of: ${validTabs.join(', ')}`);
    }
    
    return {
      businessPlanId: businessPlanId.trim(),
      tab,
      returnUrl: `/dashboard/business-plan/${businessPlanId.trim()}?tab=${tab}`
    };
  }
  
  /**
   * Vérifie si une URL contient un contexte de retour Business Plan
   */
  static hasReturnContext(url: string): boolean {
    return this.parseReturnContext(url) !== null;
  }
  
  /**
   * Extrait l'ID du Business Plan depuis les paramètres URL
   */
  static extractBusinessPlanId(url: string): string | null {
    const context = this.parseReturnContext(url);
    return context?.businessPlanId || null;
  }
  
  /**
   * Extrait l'onglet de destination depuis les paramètres URL
   */
  static extractTargetTab(url: string): 'swot' | 'matrix' | 'roadmap' | null {
    const context = this.parseReturnContext(url);
    return context?.tab || null;
  }
}