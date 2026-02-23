import type { SwotItem, BusinessPlan } from '../../../shared/types/index';

/**
 * Requête d'export SWOT
 */
export interface SwotExportRequest {
  businessPlanData: BusinessPlan;
  swotItemsData: SwotItem[];
  options: SwotExportOptions;
}

/**
 * Options d'export SWOT
 */
export interface SwotExportOptions {
  customTitle?: string;
  includeActionPlans?: boolean;
  language?: 'fr' | 'en';
}

/**
 * Réponse d'export SWOT
 */
export interface SwotExportResponse {
  success: boolean;
  fileName?: string;
  error?: string;
}

/**
 * Données formatées pour l'export
 */
export interface SwotExportData {
  title: string;
  description?: string;
  businessPlanId: string;
  businessPlanTitle: string;
  date: string;
  swotItems: SwotItem[];
}