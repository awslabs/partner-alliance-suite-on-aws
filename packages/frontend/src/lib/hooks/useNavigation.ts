import { page } from '$app/stores';
import { NavigationService } from '$lib/services/navigation.service';
import { derived } from 'svelte/store';

/**
 * Hook pour gérer la navigation contextuelle Business Plan
 */
export function useBusinessPlanNavigation(): any {
  // Store dérivé pour les paramètres de contexte
  const contextParams = derived(page, ($page: any) => 
    NavigationService.extractContextFromUrl($page.url)
  );

  // Store dérivé pour vérifier si on est sur une page d'édition
  const isEditPage = derived(page, ($page: any) => 
    NavigationService.isBusinessPlanEditPage($page.route.id || '')
  );

  // Store dérivé pour obtenir le type d'édition
  const editType = derived(page, ($page: any) => 
    NavigationService.getEditTypeFromUrl($page.route.id || '')
  );

  /**
   * Initialise la navigation contextuelle
   * À appeler dans onMount des pages d'édition
   */
  const initializeContext = (businessPlanId: string, returnTab: 'swot' | 'matrix' | 'roadmap') => {
    const context = {
      businessPlanId,
      activeTab: returnTab,
      returnUrl: NavigationService.buildReturnUrl(businessPlanId, returnTab),
      timestamp: Date.now()
    };
    
    NavigationService.setBusinessPlanContext(context);
  };

  /**
   * Gère le retour après sauvegarde
   */
  const handleSaveAndReturn = async () => {
    await NavigationService.handleReturnNavigation();
  };

  /**
   * Gère l'annulation et le retour
   */
  const handleCancelAndReturn = async (fallbackUrl?: string) => {
    const context = NavigationService.getBusinessPlanContext();
    
    if (context) {
      NavigationService.clearBusinessPlanContext();
      await NavigationService.navigateToBusinessPlan(context.businessPlanId, context.activeTab);
    } else if (fallbackUrl) {
      window.location.href = fallbackUrl;
    }
  };

  return {
    contextParams,
    isEditPage,
    editType,
    initializeContext,
    handleSaveAndReturn,
    handleCancelAndReturn
  };
}

/**
 * Hook pour gérer la persistance de l'onglet actif
 */
export function useTabPersistence(businessPlanId: string): any {
  // Méthode supprimée - plus besoin de mettre à jour les onglets
  // Les routes dédiées gèrent maintenant l'état actif

  /**
   * Navigue vers un onglet spécifique
   */
  const navigateToTab = async (tab: 'swot' | 'matrix' | 'roadmap') => {
    await NavigationService.navigateToBusinessPlan(businessPlanId, tab);
  };

  /**
   * Navigue vers l'édition d'un élément
   */
  const navigateToEdit = async (
    editType: 'swot' | 'matrix' | 'roadmap',
    returnTab: 'swot' | 'matrix' | 'roadmap'
  ) => {
    // Utiliser les nouvelles routes dédiées d'édition
    const editUrl = `/dashboard/business-plan/${businessPlanId}/${editType}/edit?return=${returnTab}`;
    await NavigationService.navigateTo(editUrl);
  };

  return {
    navigateToTab,
    navigateToEdit
  };
}

/**
 * Hook pour gérer les breadcrumbs
 */
export function useBreadcrumb(businessPlanTitle: string, activeTab: 'swot' | 'matrix' | 'roadmap' = 'swot'): any {
  const breadcrumbItems = derived(
    [page],
    ([$page]) => {
      const editType = NavigationService.getEditTypeFromUrl($page.route.id || '');
      const finalTab = editType || activeTab || 'swot';
      
      return NavigationService.generateBreadcrumb(businessPlanTitle, finalTab);
    }
  );

  return {
    breadcrumbItems
  };
}