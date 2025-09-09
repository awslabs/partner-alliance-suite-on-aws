// ============================================================================
// ENTERPRISE SERVICE - LOGIQUE MÉTIER ENTERPRISE
// ============================================================================

import { 
  Enterprise, 
  CreateEnterpriseRequest, 
  UpdateEnterpriseRequest 
} from '../../../shared/types/index';
import { 
  EnterpriseNotFoundError,
  EnterpriseAlreadyExistsError,
  EnterpriseValidationError,
  ENTERPRISE_DYNAMODB_CONSTANTS
} from '../types/enterprise.types';
import { EnterpriseRepository } from '../infrastructure/enterprise.repository';

// ============================================================================
// ENTERPRISE SERVICE CLASS
// ============================================================================

export class EnterpriseService {
  private repository: EnterpriseRepository;

  constructor(repository: EnterpriseRepository) {
    this.repository = repository;
  }

  // ============================================================================
  // CRUD OPERATIONS
  // ============================================================================

  /**
   * Récupère l'entreprise configurée pour un utilisateur
   * 
   * @param userId - ID de l'utilisateur
   * @returns Enterprise ou null si aucune entreprise configurée
   * @throws Error si erreur technique
   */
  async getEnterprise(userId: string): Promise<Enterprise | null> {
    try {
      this.validateUserId(userId);
      
      console.log('🔍 Récupération de l\'entreprise:', { userId });
      
      const enterprise = await this.repository.getEnterprise(userId);
      
      if (enterprise) {
        console.log('✅ Entreprise trouvée:', {
          userId,
          enterpriseId: enterprise.id,
          name: enterprise.name
        });
      } else {
        console.log('ℹ️ Aucune entreprise configurée pour l\'utilisateur:', { userId });
      }
      
      return enterprise;
      
    } catch (error) {
      console.error('❌ Erreur lors de la récupération de l\'entreprise:', {
        userId,
        error: error instanceof Error ? error.message : error
      });
      throw error;
    }
  }

  /**
   * Crée ou met à jour l'entreprise d'un utilisateur
   * 
   * @param data - Données de l'entreprise (création ou mise à jour)
   * @param userId - ID de l'utilisateur
   * @returns Enterprise créée ou mise à jour
   * @throws EnterpriseValidationError si données invalides
   * @throws Error si erreur technique
   */
  async createOrUpdateEnterprise(
    data: CreateEnterpriseRequest | UpdateEnterpriseRequest, 
    userId: string
  ): Promise<Enterprise> {
    try {
      this.validateUserId(userId);
      this.validateEnterpriseData(data);
      
      console.log('🔄 Création ou mise à jour de l\'entreprise:', {
        userId,
        hasName: !!data.name,
        hasSector: !!data.sector
      });
      
      // Vérifier si une entreprise existe déjà
      const existingEnterprise = await this.repository.getEnterprise(userId);
      
      let result: Enterprise;
      
      if (existingEnterprise) {
        // Mise à jour
        console.log('📝 Mise à jour de l\'entreprise existante:', {
          userId,
          existingId: existingEnterprise.id
        });
        
        result = await this.repository.updateEnterprise(
          data as UpdateEnterpriseRequest, 
          userId
        );
        
        console.log('✅ Entreprise mise à jour avec succès:', {
          userId,
          enterpriseId: result.id,
          name: result.name
        });
        
      } else {
        // Création
        console.log('➕ Création d\'une nouvelle entreprise:', { userId });
        
        // Pour la création, le nom est obligatoire
        if (!data.name) {
          throw new EnterpriseValidationError('name', 'Le nom de l\'entreprise est obligatoire');
        }
        
        result = await this.repository.createEnterprise(
          data as CreateEnterpriseRequest, 
          userId
        );
        
        console.log('✅ Entreprise créée avec succès:', {
          userId,
          enterpriseId: result.id,
          name: result.name
        });
      }
      
      return result;
      
    } catch (error) {
      console.error('❌ Erreur lors de la création/mise à jour de l\'entreprise:', {
        userId,
        data,
        error: error instanceof Error ? error.message : error
      });
      throw error;
    }
  }

  /**
   * Réinitialise l'entreprise d'un utilisateur (supprime toutes les données)
   * 
   * @param userId - ID de l'utilisateur
   * @throws EnterpriseNotFoundError si aucune entreprise configurée
   * @throws Error si erreur technique
   */
  async resetEnterprise(userId: string): Promise<void> {
    try {
      this.validateUserId(userId);
      
      console.log('🗑️ Réinitialisation de l\'entreprise:', { userId });
      
      await this.repository.resetEnterprise(userId);
      
      console.log('✅ Entreprise réinitialisée avec succès:', { userId });
      
    } catch (error) {
      console.error('❌ Erreur lors de la réinitialisation de l\'entreprise:', {
        userId,
        error: error instanceof Error ? error.message : error
      });
      throw error;
    }
  }

  /**
   * Vérifie si un utilisateur a une entreprise configurée
   * 
   * @param userId - ID de l'utilisateur
   * @returns true si une entreprise est configurée, false sinon
   * @throws EnterpriseValidationError si userId invalide
   */
  async checkEnterpriseExists(userId: string): Promise<boolean> {
    try {
      this.validateUserId(userId);
      
      const exists = await this.repository.checkEnterpriseExists(userId);
      
      console.log('🔍 Vérification existence entreprise:', {
        userId,
        exists
      });
      
      return exists;
      
    } catch (error) {
      // Si c'est une erreur de validation, on la propage
      if (error instanceof EnterpriseValidationError) {
        throw error;
      }
      
      console.error('❌ Erreur lors de la vérification de l\'existence de l\'entreprise:', {
        userId,
        error: error instanceof Error ? error.message : error
      });
      // En cas d'erreur technique, on considère que l'entreprise n'existe pas
      return false;
    }
  }

  // ============================================================================
  // VALIDATION METHODS
  // ============================================================================

  /**
   * Valide l'ID utilisateur
   */
  private validateUserId(userId: string): void {
    if (!userId || typeof userId !== 'string' || userId.trim().length === 0) {
      throw new EnterpriseValidationError('userId', 'L\'ID utilisateur est requis');
    }
  }

  /**
   * Valide les données d'entreprise
   */
  private validateEnterpriseData(data: CreateEnterpriseRequest | UpdateEnterpriseRequest): void {
    if (!data || typeof data !== 'object') {
      throw new EnterpriseValidationError('data', 'Les données d\'entreprise sont requises');
    }

    // Validation du nom (obligatoire pour la création)
    if (data.name !== undefined) {
      if (typeof data.name !== 'string') {
        throw new EnterpriseValidationError('name', 'Le nom doit être une chaîne de caractères');
      }
      
      if (data.name.trim().length === 0) {
        throw new EnterpriseValidationError('name', 'Le nom ne peut pas être vide');
      }
      
      if (data.name.length > ENTERPRISE_DYNAMODB_CONSTANTS.MAX_NAME_LENGTH) {
        throw new EnterpriseValidationError(
          'name', 
          `Le nom ne peut pas dépasser ${ENTERPRISE_DYNAMODB_CONSTANTS.MAX_NAME_LENGTH} caractères`
        );
      }
    }

    // Validation du secteur
    if (data.sector !== undefined) {
      if (typeof data.sector !== 'string') {
        throw new EnterpriseValidationError('sector', 'Le secteur doit être une chaîne de caractères');
      }
      
      if (data.sector.length > ENTERPRISE_DYNAMODB_CONSTANTS.MAX_SECTOR_LENGTH) {
        throw new EnterpriseValidationError(
          'sector', 
          `Le secteur ne peut pas dépasser ${ENTERPRISE_DYNAMODB_CONSTANTS.MAX_SECTOR_LENGTH} caractères`
        );
      }
    }

    // Validation de la taille
    if (data.size !== undefined) {
      const validSizes = ['TPE', 'PME', 'ETI', 'Grande Entreprise'];
      if (!validSizes.includes(data.size)) {
        throw new EnterpriseValidationError(
          'size', 
          `La taille doit être l'une des valeurs suivantes: ${validSizes.join(', ')}`
        );
      }
    }

    // Validation du chiffre d'affaires
    if (data.revenue !== undefined) {
      if (typeof data.revenue !== 'number' || data.revenue < 0) {
        throw new EnterpriseValidationError('revenue', 'Le chiffre d\'affaires doit être un nombre positif');
      }
      
      if (data.revenue > ENTERPRISE_DYNAMODB_CONSTANTS.MAX_REVENUE) {
        throw new EnterpriseValidationError(
          'revenue', 
          `Le chiffre d'affaires ne peut pas dépasser ${ENTERPRISE_DYNAMODB_CONSTANTS.MAX_REVENUE}`
        );
      }
    }

    // Validation du nombre d'employés
    if (data.employeeCount !== undefined) {
      if (typeof data.employeeCount !== 'number' || data.employeeCount < 1) {
        throw new EnterpriseValidationError('employeeCount', 'Le nombre d\'employés doit être un nombre positif');
      }
      
      if (data.employeeCount > ENTERPRISE_DYNAMODB_CONSTANTS.MAX_EMPLOYEES) {
        throw new EnterpriseValidationError(
          'employeeCount', 
          `Le nombre d'employés ne peut pas dépasser ${ENTERPRISE_DYNAMODB_CONSTANTS.MAX_EMPLOYEES}`
        );
      }
    }

    // Validation du site web
    if (data.website !== undefined) {
      if (typeof data.website !== 'string') {
        throw new EnterpriseValidationError('website', 'Le site web doit être une chaîne de caractères');
      }
      
      if (data.website.trim().length > 0) {
        try {
          new URL(data.website);
        } catch {
          throw new EnterpriseValidationError('website', 'Le site web doit être une URL valide');
        }
      }
    }

    // Validation de la description
    if (data.description !== undefined) {
      if (typeof data.description !== 'string') {
        throw new EnterpriseValidationError('description', 'La description doit être une chaîne de caractères');
      }
      
      if (data.description.length > ENTERPRISE_DYNAMODB_CONSTANTS.MAX_DESCRIPTION_LENGTH) {
        throw new EnterpriseValidationError(
          'description', 
          `La description ne peut pas dépasser ${ENTERPRISE_DYNAMODB_CONSTANTS.MAX_DESCRIPTION_LENGTH} caractères`
        );
      }
    }

    // Validation du siège social
    if (data.headquarters !== undefined) {
      if (typeof data.headquarters !== 'string') {
        throw new EnterpriseValidationError('headquarters', 'Le siège social doit être une chaîne de caractères');
      }
      
      if (data.headquarters.length > ENTERPRISE_DYNAMODB_CONSTANTS.MAX_HEADQUARTERS_LENGTH) {
        throw new EnterpriseValidationError(
          'headquarters', 
          `Le siège social ne peut pas dépasser ${ENTERPRISE_DYNAMODB_CONSTANTS.MAX_HEADQUARTERS_LENGTH} caractères`
        );
      }
    }

    // Validation de la devise
    if (data.revenueCurrency !== undefined) {
      if (typeof data.revenueCurrency !== 'string') {
        throw new EnterpriseValidationError('revenueCurrency', 'La devise doit être une chaîne de caractères');
      }
      
      if (data.revenueCurrency.length !== 3) {
        throw new EnterpriseValidationError('revenueCurrency', 'La devise doit être un code à 3 lettres (ex: EUR, USD)');
      }
    }
  }

  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  /**
   * Obtient les statistiques du service Enterprise
   */
  async getServiceStats(): Promise<{ totalEnterprises: number }> {
    try {
      return await this.repository.getTableStats();
    } catch (error) {
      console.error('❌ Erreur lors de la récupération des statistiques:', {
        error: error instanceof Error ? error.message : error
      });
      return { totalEnterprises: 0 };
    }
  }
}

// ============================================================================
// FACTORY FUNCTION
// ============================================================================

/**
 * Crée une instance du service Enterprise
 */
export function createEnterpriseService(repository: EnterpriseRepository): EnterpriseService {
  return new EnterpriseService(repository);
}

// ============================================================================
// DEFAULT INSTANCE
// ============================================================================

/**
 * Instance par défaut du service (utilise le repository par défaut)
 */
import { enterpriseRepository } from '../infrastructure/enterprise.repository';

export const enterpriseService = createEnterpriseService(enterpriseRepository);