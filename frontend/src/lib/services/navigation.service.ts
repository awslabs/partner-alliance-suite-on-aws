import { goto, replaceState } from '$app/navigation';
import { browser } from '$app/environment';
import { logger } from '$lib/utils/logger';
import { _, t } from '$lib/i18n';
import { get } from 'svelte/store';

export interface NavigationContext {
  businessPlanId: string;
  tab: string;
  returnUrl: string;
}

interface BusinessPlanContext {
  businessPlanId: string;
  activeTab: string;
  returnUrl: string;
  timestamp: number;
}

export class NavigationService {

  static async navigateTo(url: string): Promise<void> {
    if (!browser) return;
    
    try {
      await goto(url);
    } catch (error) {
      logger.error("Navigation failed:", error);
      throw error;
    }
  }

  static buildUrl(path: string, params?: Record<string, string>): string {
    if (!params || Object.keys(params).length === 0) {
      return path;
    }

    const searchParams = new URLSearchParams(params);
    return `${path}?${searchParams.toString()}`;
  }

  static parseUrl(url: string): { path: string; params: Record<string, string> } {
    try {
      const urlObj = new URL(url, 'http://localhost');
      const params: Record<string, string> = {};
      
      urlObj.searchParams.forEach((value, key) => {
        params[key] = value;
      });

      return {
        path: urlObj.pathname,
        params
      };
    } catch (error) {
      return {
        path: url,
        params: {}
      };
    }
  }

  static extractContextFromUrl(url: URL): Record<string, string> {
    const params: Record<string, string> = {};
    url.searchParams.forEach((value, key) => {
      params[key] = value;
    });
    return params;
  }

  static isBusinessPlanEditPage(routeId: string): boolean {
    return (
      routeId.includes('/business-plan/') && routeId.includes('/edit') ||
      routeId.includes('/matrix/') ||
      routeId.includes('/roadmap/') ||
      routeId.includes('/swot/')
    );
  }

  static getEditTypeFromUrl(routeId: string): string | null {
    if (routeId.includes('/matrix/')) return 'matrix';
    if (routeId.includes('/roadmap/')) return 'roadmap';
    if (routeId.includes('/swot/')) return 'swot';
    return null;
  }

  static buildReturnUrl(businessPlanId: string, tab: string): string {
    return `/dashboard/business-plan/${businessPlanId}?tab=${tab}`;
  }

  static setBusinessPlanContext(context: BusinessPlanContext): void {
    if (!browser) return;
    
    try {
      localStorage.setItem('businessPlan_navigationContext', JSON.stringify(context));
    } catch (error) {
      logger.error("Translation: domains.navigation.navigation.impossibleDeSauvegarderLeC", error);
    }
  }

  static getBusinessPlanContext(): BusinessPlanContext | null {
    if (!browser) return null;
    
    try {
      const stored = localStorage.getItem('businessPlan_navigationContext');
      if (!stored) return null;
      
      const context = JSON.parse(stored) as BusinessPlanContext;
      
      // Vérifier si le contexte n'est pas expiré (24h)
      const now = Date.now();
      const maxAge = 24 * 60 * 60 * 1000; // 24 heures
      
      if (now - context.timestamp > maxAge) {
        this.clearBusinessPlanContext();
        return null;
      }
      
      return context;
    } catch (error) {
      logger.error("Translation: domains.navigation.navigation.impossibleDeRCupRerLeCon", error);
      this.clearBusinessPlanContext();
      return null;
    }
  }

  static clearBusinessPlanContext(): void {
    if (!browser) return;
    
    try {
      localStorage.removeItem('businessPlan_navigationContext');
    } catch (error) {
      logger.error("Translation: domains.navigation.navigation.impossibleDEffacerLeContex", error);
    }
  }

  static async handleReturnNavigation(): Promise<void> {
    const context = this.getBusinessPlanContext();
    if (context) {
      await goto(context.returnUrl);
      this.clearBusinessPlanContext();
    }
  }

  static async navigateToBusinessPlan(businessPlanId: string, tab: string = 'swot'): Promise<void> {
    const url = `/dashboard/business-plan/${businessPlanId}?tab=${tab}`;
    await goto(url);
  }

  static async updateActiveTab(businessPlanId: string, tab: 'swot' | 'matrix' | 'roadmap'): Promise<void> {
    // Ne plus changer l'URL - utiliser seulement le store pour la réactivité
    // L'URL sera mise à jour seulement lors de la navigation initiale ou du refresh
    return Promise.resolve();
  }

  static async navigateToEdit(businessPlanId: string, editType: string, returnTab: string): Promise<void> {
    // Sauvegarder le contexte
    const context: BusinessPlanContext = {
      businessPlanId,
      activeTab: returnTab,
      returnUrl: `/dashboard/business-plan/${businessPlanId}?tab=${returnTab}`,
      timestamp: Date.now()
    };
    this.setBusinessPlanContext(context);
    
    const params = {
      returnTo: 'business-plan',
      businessPlanId,
      tab: returnTab
    };
    const url = this.buildUrl(`/dashboard/${editType}/edit`, params);
    await goto(url);
  }

  static generateBreadcrumb(businessPlanTitle: string, tab?: string): Array<{ label: string; href?: string }> {
    const breadcrumb = [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Business Plans', href: '/dashboard/business-plan' },
      { label: businessPlanTitle }
    ];

    if (tab) {
      const tabLabels: Record<string, string> = {
        swot: 'SWOT',
        matrix: 'Matrice',
        roadmap: 'Roadmap'
      };
      breadcrumb.push({ label: tabLabels[tab] || tab.charAt(0).toUpperCase() + tab.slice(1) });
    }

    return breadcrumb;
  }

  static buildEditUrl(businessPlanId: string, editType: string, returnTab: string): string {
    const returnUrl = encodeURIComponent(`/dashboard/business-plan/${businessPlanId}?tab=${returnTab}`);
    
    if (editType === 'swot') {
      return `/dashboard/business-plan/${businessPlanId}/swot/edit?businessPlanId=${businessPlanId}&return=${returnTab}&returnUrl=${returnUrl}`;
    } else if (editType === 'matrix') {
      return `/dashboard/business-plan/${businessPlanId}/matrix/edit?businessPlanId=${businessPlanId}&return=${returnTab}&returnUrl=${returnUrl}`;
    } else if (editType === 'roadmap') {
      return `/dashboard/business-plan/${businessPlanId}/roadmap/edit?businessPlanId=${businessPlanId}&return=${returnTab}&returnUrl=${returnUrl}`;
    }
    
    // Fallback
    const params = {
      businessPlanId,
      return: returnTab,
      returnUrl
    };
    return this.buildUrl(`/dashboard/business-plan/${businessPlanId}/${editType}/edit`, params);
  }


}