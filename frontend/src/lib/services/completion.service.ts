/**
 * Service pour gérer les appels API liés à la completion des Business Plans
 */

import type { CompletionStatus, BusinessPlanWithCompletion } from '../types';
import { apiService } from './api.service';
import { logger } from '$lib/utils/logger';

export interface BusinessPlanListResponse {
  businessPlans: BusinessPlanWithCompletion[];
  count: number;
  includeCompletion: boolean;
}

export interface CompletionResponse {
  businessPlanId: string;
  completionStatus: CompletionStatus;
}

/**
 * Service de gestion de la completion
 */
export class CompletionService {
  /**
   * Récupère le statut de completion d'un Business Plan spécifique
   */
  async getBusinessPlanCompletion(businessPlanId: string): Promise<CompletionStatus> {
    try {
      logger.debug('Récupération du statut de completion pour Business Plan', { businessPlanId });
      
      const response = await apiService.get<CompletionResponse>(
        `/business-plans/${businessPlanId}/completion`
      );
      
      logger.info('Statut de completion récupéré', { businessPlanId, completionStatus: response.data.completionStatus });
      return response.data.completionStatus;
    } catch (error) {
      logger.error('Erreur lors de la récupération du statut de completion', error, { businessPlanId });
      throw new Error('Impossible de récupérer le statut de completion');
    }
  }

  /**
   * Récupère la liste des Business Plans avec leurs statuts de completion
   */
  async getBusinessPlansWithCompletion(): Promise<BusinessPlanWithCompletion[]> {
    try {
      logger.debug('Récupération des Business Plans avec statuts de completion');
      
      const response = await apiService.get<BusinessPlanListResponse>(
        '/business-plans?includeCompletion=true'
      );
      
      logger.info('Business Plans récupérés avec completion', { count: response.data.businessPlans.length });
      return response.data.businessPlans;
    } catch (error) {
      logger.error('Erreur lors de la récupération des Business Plans avec completion', error);
      throw new Error('Impossible de récupérer les Business Plans avec completion');
    }
  }

  /**
   * Récupère la liste des Business Plans sans les statuts de completion (plus rapide)
   */
  async getBusinessPlansWithoutCompletion(): Promise<BusinessPlanWithCompletion[]> {
    try {
      logger.debug('Récupération des Business Plans sans statuts de completion');
      
      const response = await apiService.get<BusinessPlanListResponse>(
        '/business-plans?includeCompletion=false'
      );
      
      logger.info('Business Plans récupérés sans completion', { count: response.data.businessPlans.length });
      return response.data.businessPlans;
    } catch (error) {
      logger.error('Erreur lors de la récupération des Business Plans sans completion', error);
      throw new Error('Impossible de récupérer les Business Plans');
    }
  }

  /**
   * Calcule un statut de completion par défaut (vide) pour un Business Plan
   * Utilisé comme fallback en cas d'erreur ou pour les nouveaux Business Plans
   */
  getDefaultCompletionStatus(): CompletionStatus {
    return {
      overall: {
        score: 0,
        percentage: 0
      },
      swot: {
        status: 'empty',
        count: 0,
        details: {
          strengths: 0,
          weaknesses: 0,
          opportunities: 0,
          threats: 0
        }
      },
      matrix: {
        status: 'absent'
      },
      roadmap: {
        status: 'absent'
      },
      narrative: {
        status: 'absent',
        count: 0
      }
    };
  }

  /**
   * Détermine si un Business Plan est considéré comme "complet"
   * Un Business Plan est complet si son score global est de 4/4
   */
  isBusinessPlanComplete(status: CompletionStatus): boolean {
    return status.overall.score === 4;
  }

  /**
   * Détermine si un Business Plan a un niveau de completion "bon"
   * Un Business Plan a un bon niveau si son score global est >= 2/4
   */
  hasGoodCompletionLevel(status: CompletionStatus): boolean {
    return status.overall.score >= 2;
  }

  /**
   * Obtient une description textuelle du niveau de completion
   */
  getCompletionLevelDescription(status: CompletionStatus): string {
    const score = status.overall.score;
    
    if (score === 4) return 'Complet';
    if (score === 3) return 'Presque complet';
    if (score === 2) return 'En cours';
    if (score === 1) return 'Démarré';
    return 'Vide';
  }

  /**
   * Obtient la couleur associée au niveau de completion
   */
  getCompletionLevelColor(status: CompletionStatus): 'green' | 'orange' | 'red' {
    const score = status.overall.score;
    
    if (score === 4) return 'green';
    if (score >= 2) return 'orange';
    return 'red';
  }

  /**
   * Trie une liste de Business Plans par niveau de completion (décroissant)
   */
  sortByCompletionLevel(businessPlans: BusinessPlanWithCompletion[]): BusinessPlanWithCompletion[] {
    return [...businessPlans].sort((a, b) => {
      // Trier par score décroissant, puis par pourcentage décroissant
      if (a.completionStatus.overall.score !== b.completionStatus.overall.score) {
        return b.completionStatus.overall.score - a.completionStatus.overall.score;
      }
      return b.completionStatus.overall.percentage - a.completionStatus.overall.percentage;
    });
  }

  /**
   * Filtre les Business Plans par niveau de completion
   */
  filterByCompletionLevel(
    businessPlans: BusinessPlanWithCompletion[], 
    level: 'complete' | 'good' | 'started' | 'empty'
  ): BusinessPlanWithCompletion[] {
    return businessPlans.filter(bp => {
      const score = bp.completionStatus.overall.score;
      
      switch (level) {
        case 'complete':
          return score === 4;
        case 'good':
          return score >= 2;
        case 'started':
          return score >= 1;
        case 'empty':
          return score === 0;
        default:
          return true;
      }
    });
  }

  /**
   * Obtient des statistiques de completion pour une liste de Business Plans
   */
  getCompletionStatistics(businessPlans: BusinessPlanWithCompletion[]) {
    const total = businessPlans.length;
    const complete = businessPlans.filter(bp => this.isBusinessPlanComplete(bp.completionStatus)).length;
    const good = businessPlans.filter(bp => this.hasGoodCompletionLevel(bp.completionStatus)).length;
    const started = businessPlans.filter(bp => bp.completionStatus.overall.score >= 1).length;
    const empty = businessPlans.filter(bp => bp.completionStatus.overall.score === 0).length;

    return {
      total,
      complete,
      good,
      started,
      empty,
      percentages: {
        complete: total > 0 ? Math.round((complete / total) * 100) : 0,
        good: total > 0 ? Math.round((good / total) * 100) : 0,
        started: total > 0 ? Math.round((started / total) * 100) : 0,
        empty: total > 0 ? Math.round((empty / total) * 100) : 0
      }
    };
  }
}

// Instance singleton du service
export const completionService = new CompletionService();