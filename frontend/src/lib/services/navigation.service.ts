import { browser } from '$app/environment';
import { goto } from '$app/navigation';

/**
 * Interface pour le contexte de navigation Business Plan
 */
export interface NavigationContext {
  businessPlanId: string;
  activeTab: 'swot' | 'matrix' | 'roadmap';
  returnUrl: string;
  timestamp: number;
}

/**
 * Service de navigation contextuelle pour les Business Plans
 * Gère la persistance du contexte et les redirections intelligentes
 */
export class NavigationService {
  private static readonly CONTEXT_KEY = 'businessPlan_navigationContext';
  private static readonly CONTEXT_EXPIRY = 30 * 60 * 1000; // 30 minutes

  /**
   * Définit le contexte de navigation pour un Business Plan
   */
  static setBusinessPlanContext(context: NavigationContext): void {
    if (!browser) return;
    
    try {
      const contextWithTimestamp = {
        ...context,
        timestamp: Date.now()
      };
      
      localStorage.setItem(
        this.CONTEXT_KEY, 
        JSON.stringify(contextWithTimestamp)
      );
    } catch (error) {
      console.warn('Impossible de sauvegarder le contexte de navigation:', error);
    }
  }

  /**
   * Récupère le contexte de navigation actuel
   * Retourne null si le contexte n'existe pas ou a expiré
   */
  static getBusinessPlanContext(): NavigationContext | null {
    if (!browser) return null;
    
    try {
      const stored = localStorage.getItem(this.CONTEXT_KEY);
      if (!stored) return null;
      
      const context: NavigationContext = JSON.parse(stored);
      
      // Vérifier l'expiration
      if (Date.now() - context.timestamp > this.CONTEXT_EXPIRY) {
        this.clearBusinessPlanContext();
        return null;
      }
      
      return context;
    } catch (error) {
      console.warn('Impossible de récupérer le contexte de navigation:', error);
      this.clearBusinessPlanContext();
      return null;
    }
  }

  /**
   * Efface le contexte de navigation
   */
  static clearBusinessPlanContext(): void {
    if (!browser) return;
    
    try {
      localStorage.removeItem(this.CONTEXT_KEY);
    } catch (error) {
      console.warn('Impossible d\'effacer le contexte de navigation:', error);
    }
  }

  /**
   * Construit une URL de retour pour un Business Plan avec l'onglet spécifié
   */
  static buildReturnUrl(businessPlanId: string, tab: 'swot' | 'matrix' | 'roadmap'): string {
    return `/dashboard/business-plan/${businessPlanId}?tab=${tab}`;
  }

  /**
   * Construit une URL d'édition avec les paramètres de contexte
   */
  static buildEditUrl(
    businessPlanId: string, 
    editType: 'swot' | 'matrix' | 'roadmap',
    returnTab: 'swot' | 'matrix' | 'roadmap'
  ): string {
    const baseUrl = this.getEditBaseUrl(editType, businessPlanId);
    const returnUrl = this.buildReturnUrl(businessPlanId, returnTab);
    
    return `${baseUrl}?businessPlanId=${businessPlanId}&return=${returnTab}&returnUrl=${encodeURIComponent(returnUrl)}`;
  }

  /**
   * Obtient l'URL de base pour l'édition selon le type
   */
  private static getEditBaseUrl(editType: 'swot' | 'matrix' | 'roadmap', businessPlanId: string): string {
    switch (editType) {
      case 'swot':
        return `/dashboard/business-plan/${businessPlanId}/swot/edit`;
      case 'matrix':
        return `/dashboard/matrix/create`; // TODO: Adapter selon l'implémentation existante
      case 'roadmap':
        return `/dashboard/roadmap/create`; // TODO: Adapter selon l'implémentation existante
      default:
        throw new Error(`Type d'édition non supporté: ${editType}`);
    }
  }

  /**
   * Gère la navigation de retour après sauvegarde
   * Utilise le contexte stocké pour rediriger vers le bon onglet
   */
  static async handleReturnNavigation(): Promise<void> {
    const context = this.getBusinessPlanContext();
    
    if (context) {
      // Effacer le contexte après utilisation
      this.clearBusinessPlanContext();
      
      // Rediriger vers l'URL de retour
      await goto(context.returnUrl, { replaceState: true });
    }
  }

  /**
   * Navigue vers un Business Plan avec un onglet spécifique
   */
  static async navigateToBusinessPlan(
    businessPlanId: string, 
    tab: 'swot' | 'matrix' | 'roadmap' = 'swot'
  ): Promise<void> {
    const url = this.buildReturnUrl(businessPlanId, tab);
    await goto(url);
  }

  /**
   * Navigue vers l'édition d'un élément avec contexte
   */
  static async navigateToEdit(
    businessPlanId: string,
    editType: 'swot' | 'matrix' | 'roadmap',
    returnTab: 'swot' | 'matrix' | 'roadmap'
  ): Promise<void> {
    // Sauvegarder le contexte
    const context: NavigationContext = {
      businessPlanId,
      activeTab: returnTab,
      returnUrl: this.buildReturnUrl(businessPlanId, returnTab),
      timestamp: Date.now()
    };
    
    this.setBusinessPlanContext(context);
    
    // Naviguer vers l'édition
    const editUrl = this.buildEditUrl(businessPlanId, editType, returnTab);
    await goto(editUrl);
  }

  /**
   * Met à jour l'onglet actif dans l'URL sans recharger la page
   */
  static async updateActiveTab(
    businessPlanId: string, 
    tab: 'swot' | 'matrix' | 'roadmap'
  ): Promise<void> {
    const url = this.buildReturnUrl(businessPlanId, tab);
    await goto(url, { replaceState: true });
  }

  /**
   * Extrait les paramètres de contexte depuis l'URL
   */
  static extractContextFromUrl(url: URL): {
    businessPlanId?: string;
    returnTab?: string;
    returnUrl?: string;
  } {
    const searchParams = url.searchParams;
    
    return {
      businessPlanId: searchParams.get('businessPlanId') || undefined,
      returnTab: searchParams.get('return') || undefined,
      returnUrl: searchParams.get('returnUrl') || undefined
    };
  }

  /**
   * Génère les données de breadcrumb pour un Business Plan
   */
  static generateBreadcrumb(businessPlanTitle: string, activeTab?: string): Array<{
    label: string;
    href?: string;
  }> {
    const breadcrumb = [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Business Plans', href: '/dashboard/business-plan' },
      { label: businessPlanTitle }
    ];

    if (activeTab) {
      const tabLabels = {
        swot: 'SWOT',
        matrix: 'Matrice',
        roadmap: 'Roadmap'
      };
      
      breadcrumb.push({ label: tabLabels[activeTab as keyof typeof tabLabels] || activeTab });
    }

    return breadcrumb;
  }

  /**
   * Vérifie si une URL correspond à une page d'édition Business Plan
   */
  static isBusinessPlanEditPage(pathname: string): boolean {
    const editPatterns = [
      /^\/dashboard\/business-plan\/[^\/]+\/swot\/edit$/,
      /^\/dashboard\/matrix\/(create|edit|[^\/]+)$/,
      /^\/dashboard\/roadmap\/(create|edit|[^\/]+)$/
    ];

    return editPatterns.some(pattern => pattern.test(pathname));
  }

  /**
   * Obtient le type d'édition depuis l'URL
   */
  static getEditTypeFromUrl(pathname: string): 'swot' | 'matrix' | 'roadmap' | null {
    if (pathname.includes('/swot/edit')) return 'swot';
    if (pathname.includes('/matrix/')) return 'matrix';
    if (pathname.includes('/roadmap/')) return 'roadmap';
    return null;
  }
}