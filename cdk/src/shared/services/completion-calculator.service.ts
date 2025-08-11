/**
 * Service de calcul du statut de completion des Business Plans
 */

import { 
  CompletionStatus, 
  SwotCompletionStatus, 
  ComponentStatus, 
  NarrativeStatus, 
  OverallStatus,
  SwotItem,
  SolutionMatrix,
  BusinessPlan
} from '../types/index';
import { createRepository } from '../infrastructure/dynamodb-client';

export class CompletionCalculatorService {
  private swotRepository = createRepository<SwotItem>(process.env.SWOT_TABLE_NAME!);
  private matrixRepository = createRepository<SolutionMatrix>(process.env.SOLUTION_MATRIX_TABLE_NAME!);
  private narrativeRepository = createRepository<any>(process.env.NARRATIVES_TABLE_NAME!);
  
  // Cache pour les statuts de completion
  private completionCache = new Map<string, { status: CompletionStatus; timestamp: number }>();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes en millisecondes

  /**
   * Calcule le statut de completion pour un Business Plan
   */
  async calculateCompletionStatus(businessPlanId: string, useCache: boolean = true): Promise<CompletionStatus> {
    // Vérifier le cache si demandé
    if (useCache) {
      const cached = this.completionCache.get(businessPlanId);
      if (cached && (Date.now() - cached.timestamp) < this.CACHE_TTL) {
        return cached.status;
      }
    }

    const [swotStatus, matrixStatus, roadmapStatus, narrativeStatus] = await Promise.all([
      this.calculateSwotStatus(businessPlanId),
      this.calculateMatrixStatus(businessPlanId),
      this.calculateRoadmapStatus(businessPlanId),
      this.calculateNarrativeStatus(businessPlanId)
    ]);

    const overall = this.calculateOverallScore({
      swot: swotStatus,
      matrix: matrixStatus,
      roadmap: roadmapStatus,
      narrative: narrativeStatus,
      overall: { score: 0, percentage: 0 } // Sera calculé
    });

    const completionStatus = {
      swot: swotStatus,
      matrix: matrixStatus,
      roadmap: roadmapStatus,
      narrative: narrativeStatus,
      overall
    };

    // Mettre en cache le résultat
    this.completionCache.set(businessPlanId, {
      status: completionStatus,
      timestamp: Date.now()
    });

    return completionStatus;
  }

  /**
   * Calcule le statut de completion pour plusieurs Business Plans
   */
  async calculateBulkCompletionStatus(businessPlanIds: string[]): Promise<Map<string, CompletionStatus>> {
    const results = new Map<string, CompletionStatus>();

    if (businessPlanIds.length === 0) {
      return results;
    }

    // Récupérer toutes les données en parallèle pour optimiser les performances
    const [allSwotItems, allMatrices, allNarratives] = await Promise.all([
      this.getAllSwotItems(businessPlanIds),
      this.getAllMatrices(businessPlanIds),
      this.getAllNarratives(businessPlanIds)
    ]);

    // Organiser les données par Business Plan
    const swotByBusinessPlan = this.groupSwotByBusinessPlan(allSwotItems);
    const matrixByBusinessPlan = this.groupMatrixByBusinessPlan(allMatrices);
    const narrativesByBusinessPlan = this.groupNarrativesByBusinessPlan(allNarratives);

    // Calculer le statut pour chaque Business Plan
    for (const businessPlanId of businessPlanIds) {
      const swotItems = swotByBusinessPlan.get(businessPlanId) || [];
      const matrix = matrixByBusinessPlan.get(businessPlanId);
      const narratives = narrativesByBusinessPlan.get(businessPlanId) || [];

      const swotStatus = this.calculateSwotStatusFromItems(swotItems);
      const matrixStatus = this.calculateMatrixStatusFromMatrix(matrix);
      const roadmapStatus = this.calculateRoadmapStatusFromMatrix(matrix);
      const narrativeStatus = this.calculateNarrativeStatusFromNarratives(narratives);

      const overall = this.calculateOverallScore({
        swot: swotStatus,
        matrix: matrixStatus,
        roadmap: roadmapStatus,
        narrative: narrativeStatus,
        overall: { score: 0, percentage: 0 }
      });

      results.set(businessPlanId, {
        swot: swotStatus,
        matrix: matrixStatus,
        roadmap: roadmapStatus,
        narrative: narrativeStatus,
        overall
      });
    }

    return results;
  }

  /**
   * Calcule le statut SWOT pour un Business Plan
   */
  private async calculateSwotStatus(businessPlanId: string): Promise<SwotCompletionStatus> {
    try {
      const swotItems = await this.swotRepository.queryByIndex(
        'BusinessPlanIndex',
        'businessPlanId = :businessPlanId',
        { ':businessPlanId': businessPlanId }
      );

      return this.calculateSwotStatusFromItems(swotItems);
    } catch (error) {
      console.error('Error calculating SWOT status:', error);
      return {
        status: 'empty',
        count: 0,
        details: { strengths: 0, weaknesses: 0, opportunities: 0, threats: 0 }
      };
    }
  }

  /**
   * Calcule le statut SWOT à partir d'une liste d'éléments
   */
  private calculateSwotStatusFromItems(swotItems: SwotItem[]): SwotCompletionStatus {
    const categoryCounts = {
      strengths: swotItems.filter(item => item.category === 'strengths').length,
      weaknesses: swotItems.filter(item => item.category === 'weaknesses').length,
      opportunities: swotItems.filter(item => item.category === 'opportunities').length,
      threats: swotItems.filter(item => item.category === 'threats').length
    };

    const filledCategories = Object.values(categoryCounts).filter(count => count > 0).length;
    const totalItems = Object.values(categoryCounts).reduce((sum, count) => sum + count, 0);

    let status: 'empty' | 'partial' | 'complete';
    if (totalItems === 0) {
      status = 'empty';
    } else if (filledCategories === 4) {
      status = 'complete';
    } else {
      status = 'partial';
    }

    return {
      status,
      count: totalItems,
      details: categoryCounts
    };
  }

  /**
   * Calcule le statut de la matrice pour un Business Plan
   */
  private async calculateMatrixStatus(businessPlanId: string): Promise<ComponentStatus> {
    try {
      const matrices = await this.matrixRepository.queryByIndex(
        'BusinessPlanIndex',
        'businessPlanId = :businessPlanId',
        { ':businessPlanId': businessPlanId }
      );

      const matrix = matrices.length > 0 ? matrices[0] : null;
      return this.calculateMatrixStatusFromMatrix(matrix);
    } catch (error) {
      console.error('Error calculating matrix status:', error);
      return { status: 'absent' };
    }
  }

  /**
   * Calcule le statut de la matrice à partir d'une matrice
   */
  private calculateMatrixStatusFromMatrix(matrix: SolutionMatrix | null | undefined): ComponentStatus {
    return {
      status: matrix ? 'present' : 'absent',
      id: matrix?.id
    };
  }

  /**
   * Calcule le statut de la roadmap pour un Business Plan
   */
  private async calculateRoadmapStatus(businessPlanId: string): Promise<ComponentStatus> {
    try {
      const matrices = await this.matrixRepository.queryByIndex(
        'BusinessPlanIndex',
        'businessPlanId = :businessPlanId',
        { ':businessPlanId': businessPlanId }
      );

      const matrix = matrices.length > 0 ? matrices[0] : null;
      return this.calculateRoadmapStatusFromMatrix(matrix);
    } catch (error) {
      console.error('Error calculating roadmap status:', error);
      return { status: 'absent' };
    }
  }

  /**
   * Calcule le statut de la roadmap à partir d'une matrice
   */
  private calculateRoadmapStatusFromMatrix(matrix: SolutionMatrix | null | undefined): ComponentStatus {
    const hasRoadmap = matrix?.roadmap != null;
    return {
      status: hasRoadmap ? 'present' : 'absent',
      id: matrix?.id
    };
  }

  /**
   * Calcule le statut des narratives pour un Business Plan
   */
  private async calculateNarrativeStatus(businessPlanId: string): Promise<NarrativeStatus> {
    try {
      const narratives = await this.narrativeRepository.queryByIndex(
        'BusinessPlanIndex',
        'businessPlanId = :businessPlanId',
        { ':businessPlanId': businessPlanId }
      );

      return this.calculateNarrativeStatusFromNarratives(narratives);
    } catch (error) {
      console.error('Error calculating narrative status:', error);
      return { status: 'absent', count: 0 };
    }
  }

  /**
   * Calcule le statut des narratives à partir d'une liste de narratives
   */
  private calculateNarrativeStatusFromNarratives(narratives: any[]): NarrativeStatus {
    return {
      status: narratives.length > 0 ? 'present' : 'absent',
      count: narratives.length
    };
  }

  /**
   * Calcule le score global de completion
   */
  private calculateOverallScore(status: CompletionStatus): OverallStatus {
    let score = 0;

    if (status.swot.status === 'complete') score++;
    if (status.matrix.status === 'present') score++;
    if (status.roadmap.status === 'present') score++;
    if (status.narrative.status === 'present') score++;

    return {
      score,
      percentage: Math.round((score / 4) * 100)
    };
  }

  /**
   * Récupère tous les éléments SWOT pour plusieurs Business Plans
   */
  private async getAllSwotItems(businessPlanIds: string[]): Promise<SwotItem[]> {
    const allItems: SwotItem[] = [];

    // Utiliser Promise.all pour paralléliser les requêtes
    const promises = businessPlanIds.map(async (businessPlanId) => {
      try {
        const items = await this.swotRepository.queryByIndex(
          'BusinessPlanIndex',
          'businessPlanId = :businessPlanId',
          { ':businessPlanId': businessPlanId }
        );
        return items;
      } catch (error) {
        console.error(`Error fetching SWOT items for Business Plan ${businessPlanId}:`, error);
        return [];
      }
    });

    const results = await Promise.all(promises);
    results.forEach(items => allItems.push(...items));

    return allItems;
  }

  /**
   * Récupère toutes les matrices pour plusieurs Business Plans
   */
  private async getAllMatrices(businessPlanIds: string[]): Promise<SolutionMatrix[]> {
    const allMatrices: SolutionMatrix[] = [];

    const promises = businessPlanIds.map(async (businessPlanId) => {
      try {
        const matrices = await this.matrixRepository.queryByIndex(
          'BusinessPlanIndex',
          'businessPlanId = :businessPlanId',
          { ':businessPlanId': businessPlanId }
        );
        return matrices;
      } catch (error) {
        console.error(`Error fetching matrices for Business Plan ${businessPlanId}:`, error);
        return [];
      }
    });

    const results = await Promise.all(promises);
    results.forEach(matrices => allMatrices.push(...matrices));

    return allMatrices;
  }

  /**
   * Récupère tous les narratives pour plusieurs Business Plans
   */
  private async getAllNarratives(businessPlanIds: string[]): Promise<any[]> {
    const allNarratives: any[] = [];

    const promises = businessPlanIds.map(async (businessPlanId) => {
      try {
        const narratives = await this.narrativeRepository.queryByIndex(
          'BusinessPlanIndex',
          'businessPlanId = :businessPlanId',
          { ':businessPlanId': businessPlanId }
        );
        return narratives;
      } catch (error) {
        console.error(`Error fetching narratives for Business Plan ${businessPlanId}:`, error);
        return [];
      }
    });

    const results = await Promise.all(promises);
    results.forEach(narratives => allNarratives.push(...narratives));

    return allNarratives;
  }

  /**
   * Groupe les éléments SWOT par Business Plan
   */
  private groupSwotByBusinessPlan(swotItems: SwotItem[]): Map<string, SwotItem[]> {
    const grouped = new Map<string, SwotItem[]>();

    for (const item of swotItems) {
      const existing = grouped.get(item.businessPlanId) || [];
      existing.push(item);
      grouped.set(item.businessPlanId, existing);
    }

    return grouped;
  }

  /**
   * Groupe les matrices par Business Plan
   */
  private groupMatrixByBusinessPlan(matrices: SolutionMatrix[]): Map<string, SolutionMatrix> {
    const grouped = new Map<string, SolutionMatrix>();

    for (const matrix of matrices) {
      if (matrix.businessPlanId) {
        grouped.set(matrix.businessPlanId, matrix);
      }
    }

    return grouped;
  }

  /**
   * Groupe les narratives par Business Plan
   */
  private groupNarrativesByBusinessPlan(narratives: any[]): Map<string, any[]> {
    const grouped = new Map<string, any[]>();

    for (const narrative of narratives) {
      if (narrative.businessPlanId) {
        const existing = grouped.get(narrative.businessPlanId) || [];
        existing.push(narrative);
        grouped.set(narrative.businessPlanId, existing);
      }
    }

    return grouped;
  }

  /**
   * Invalide le cache de completion pour un Business Plan spécifique
   */
  invalidateCompletionCache(businessPlanId: string): void {
    this.completionCache.delete(businessPlanId);
    console.log(`Completion cache invalidated for Business Plan: ${businessPlanId}`);
  }

  /**
   * Invalide tout le cache de completion
   */
  invalidateAllCompletionCache(): void {
    this.completionCache.clear();
    console.log('All completion cache invalidated');
  }

  /**
   * Nettoie le cache des entrées expirées
   */
  cleanExpiredCache(): void {
    const now = Date.now();
    const expiredKeys: string[] = [];

    for (const [key, value] of this.completionCache.entries()) {
      if ((now - value.timestamp) >= this.CACHE_TTL) {
        expiredKeys.push(key);
      }
    }

    expiredKeys.forEach(key => this.completionCache.delete(key));
    
    if (expiredKeys.length > 0) {
      console.log(`Cleaned ${expiredKeys.length} expired completion cache entries`);
    }
  }

  /**
   * Obtient les statistiques du cache
   */
  getCacheStats(): { size: number; entries: Array<{ businessPlanId: string; age: number }> } {
    const now = Date.now();
    const entries = Array.from(this.completionCache.entries()).map(([businessPlanId, cached]) => ({
      businessPlanId,
      age: now - cached.timestamp
    }));

    return {
      size: this.completionCache.size,
      entries
    };
  }
}

// Instance singleton du service
export const completionCalculatorService = new CompletionCalculatorService();