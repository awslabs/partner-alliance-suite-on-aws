import { SolutionMatrix, CustomerReference, PackagedOffering } from '../../../shared/types';
import { createRepository } from '../../../shared/infrastructure/dynamodb-client';

/**
 * Service de stockage pour les matrices de solutions
 * Gère toutes les interactions avec DynamoDB
 */
export class MatrixStorageService {
  private repository = createRepository<SolutionMatrix>(process.env.SOLUTION_MATRIX_TABLE_NAME!);
  private customerReferencesRepository = createRepository<CustomerReference>(process.env.CUSTOMER_REFERENCES_TABLE_NAME!);
  private packagedOfferingsRepository = createRepository<PackagedOffering>(process.env.PACKAGED_OFFERINGS_TABLE_NAME!);

  /**
   * Récupère une matrice par son ID
   */
  async getMatrix(id: string): Promise<SolutionMatrix | null> {
    return await this.repository.get(id);
  }

  /**
   * Liste toutes les matrices avec pagination
   */
  async listMatrices(): Promise<SolutionMatrix[]> {
    const result = await this.repository.scan();
    return result.items;
  }

  /**
   * Récupère les matrices par Business Plan ID
   */
  async getMatricesByBusinessPlan(businessPlanId: string): Promise<SolutionMatrix[]> {
    return await this.repository.queryByIndex(
      'BusinessPlanIndex',
      'businessPlanId = :businessPlanId',
      { ':businessPlanId': businessPlanId }
    );
  }

  /**
   * Sauvegarde une matrice
   */
  async saveMatrix(matrix: SolutionMatrix): Promise<void> {
    const sanitized = this.sanitizeForDynamoDB(matrix);
    await this.repository.put(sanitized);
  }

  /**
   * Supprime une matrice
   */
  async deleteMatrix(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  /**
   * Récupère les références clients
   */
  async getCustomerReferences(): Promise<CustomerReference[]> {
    const result = await this.customerReferencesRepository.scan();
    return result.items;
  }

  /**
   * Récupère les offres packagées
   */
  async getPackagedOfferings(): Promise<PackagedOffering[]> {
    const result = await this.packagedOfferingsRepository.scan();
    return result.items;
  }

  /**
   * Nettoie les données pour DynamoDB
   * Supprime les valeurs vides et null (sauf businessPlanId)
   */
  private sanitizeForDynamoDB(obj: any): any {
    if (obj === null || obj === undefined) {
      return null;
    }
    
    if (Array.isArray(obj)) {
      return obj.filter(item => item !== null && item !== undefined && item !== '').map(item => this.sanitizeForDynamoDB(item));
    }
    
    if (typeof obj === 'object') {
      const cleaned: any = {};
      for (const [key, value] of Object.entries(obj)) {
        // Préserver businessPlanId même si null
        if (key === 'businessPlanId') {
          cleaned[key] = value;
        } else if (value !== null && value !== undefined && value !== '') {
          cleaned[key] = this.sanitizeForDynamoDB(value);
        }
      }
      return cleaned;
    }
    
    // Convertir les strings vides en null
    if (typeof obj === 'string' && obj.trim() === '') {
      return null;
    }
    
    return obj;
  }
}

// Instance singleton avec lazy loading pour faciliter les tests
let instance: MatrixStorageService | null = null;

export function getMatrixStorageService(): MatrixStorageService {
  if (!instance) {
    instance = new MatrixStorageService();
  }
  return instance;
}

export function resetMatrixStorageService(): void {
  instance = null;
}

// Export de l'instance pour compatibilité
export const matrixStorageService = getMatrixStorageService();
