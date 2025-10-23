import {
  CreateSolutionMatrixRequest,
  UpdateSolutionMatrixRequest,
  UpdateCellContentRequest,
  CreateRoadmapRequest,
  UpdateRoadmapRequest,
  CreateWorkstreamRequest,
  CreateActivityRequest,
  CreateMilestoneRequest,
  SolutionMatrixStatus,
  ROADMAP_VALIDATION,
  ValidationError
} from '../../../shared/types';
import {
  validateRequiredFields,
  validateFieldTypes,
  validateStringLength
} from '../../../shared/utils/validation.utils';

/**
 * Service de validation pour les matrices de solutions
 * Centralise toute la logique de validation métier
 */
export class MatrixValidationService {
  
  /**
   * Valide une requête de création de matrice
   */
  validateCreateMatrix(data: CreateSolutionMatrixRequest & { businessPlanId?: string }): void {
    // Champs requis
    validateRequiredFields(data, ['name', 'verticals', 'horizontals']);

    // Types de champs
    validateFieldTypes(data, {
      name: 'string',
      description: 'string',
      status: 'string'
    });

    // Validation du nom
    validateStringLength(data.name, 2, 100, 'name');
    
    // Validation de la description
    if (data.description) {
      validateStringLength(data.description, 0, 500, 'description');
    }

    // Validation des tableaux
    if (!Array.isArray(data.verticals) || data.verticals.length === 0) {
      throw new Error('Verticals must be a non-empty array');
    }
    if (!Array.isArray(data.horizontals) || data.horizontals.length === 0) {
      throw new Error('Horizontals must be a non-empty array');
    }

    // Limites de taille
    if (data.verticals.length > 20) {
      throw new Error('Maximum 20 verticals allowed');
    }
    if (data.horizontals.length > 20) {
      throw new Error('Maximum 20 horizontals allowed');
    }

    // Validation des éléments des tableaux
    data.verticals.forEach((vertical, index) => {
      if (typeof vertical !== 'string' || vertical.trim() === '') {
        throw new Error(`Vertical at index ${index} must be a non-empty string`);
      }
      validateStringLength(vertical, 1, 50, `vertical[${index}]`);
    });

    data.horizontals.forEach((horizontal, index) => {
      if (typeof horizontal !== 'string' || horizontal.trim() === '') {
        throw new Error(`Horizontal at index ${index} must be a non-empty string`);
      }
      validateStringLength(horizontal, 1, 50, `horizontal[${index}]`);
    });

    // Validation du statut
    if (data.status) {
      const validStatuses: SolutionMatrixStatus[] = ['draft', 'published', 'archived'];
      if (!validStatuses.includes(data.status)) {
        throw new Error(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
      }
    }

    // Validation du businessPlanId
    this.validateBusinessPlanId(data.businessPlanId);
  }

  /**
   * Valide une requête de mise à jour de matrice
   */
  validateUpdateMatrix(data: UpdateSolutionMatrixRequest): void {
    if (data.name) {
      validateStringLength(data.name, 2, 100, 'name');
    }
    
    if (data.description) {
      validateStringLength(data.description, 0, 500, 'description');
    }
    
    // Validation des tableaux si fournis
    if (data.verticals) {
      if (!Array.isArray(data.verticals) || data.verticals.length === 0) {
        throw new Error('Verticals must be a non-empty array');
      }
      if (data.verticals.length > 20) {
        throw new Error('Maximum 20 verticals allowed');
      }
    }
    
    if (data.horizontals) {
      if (!Array.isArray(data.horizontals) || data.horizontals.length === 0) {
        throw new Error('Horizontals must be a non-empty array');
      }
      if (data.horizontals.length > 20) {
        throw new Error('Maximum 20 horizontals allowed');
      }
    }
  }

  /**
   * Valide une requête de mise à jour de cellule
   */
  validateCellUpdate(data: UpdateCellContentRequest): void {
    if (data.customText && data.customText.length > 2000) {
      throw new Error('Custom text cannot exceed 2000 characters');
    }
    
    if (data.customNote && data.customNote.length > 500) {
      throw new Error('Custom note cannot exceed 500 characters');
    }
    
    if (data.linkedReferences && data.linkedReferences.length > 10) {
      throw new Error('Maximum 10 linked references allowed per cell');
    }
    
    if (data.linkedOfferings && data.linkedOfferings.length > 10) {
      throw new Error('Maximum 10 linked offerings allowed per cell');
    }
  }

  /**
   * Valide les indices de cellule
   */
  validateCellIndices(verticalIndex: number, horizontalIndex: number, verticals: string[], horizontals: string[]): void {
    if (isNaN(verticalIndex) || isNaN(horizontalIndex)) {
      throw new Error('Vertical and horizontal indices must be valid numbers');
    }
    
    if (verticalIndex < 0 || verticalIndex >= verticals.length) {
      throw new Error(`Invalid vertical index: ${verticalIndex}`);
    }
    
    if (horizontalIndex < 0 || horizontalIndex >= horizontals.length) {
      throw new Error(`Invalid horizontal index: ${horizontalIndex}`);
    }
  }

  /**
   * Valide une configuration de roadmap
   */
  validateRoadmapConfig(data: CreateRoadmapRequest): void {
    validateRequiredFields(data, ['startQuarter', 'endQuarter']);
    
    if (!ROADMAP_VALIDATION.quarter.test(data.startQuarter)) {
      throw new Error('Invalid startQuarter format. Expected format: Q1 2026');
    }
    
    if (!ROADMAP_VALIDATION.quarter.test(data.endQuarter)) {
      throw new Error('Invalid endQuarter format. Expected format: Q4 2027');
    }
    
    // Vérifier que la date de fin est après la date de début
    const startYear = parseInt(data.startQuarter.split(' ')[1]);
    const startQ = parseInt(data.startQuarter.split(' ')[0].substring(1));
    const endYear = parseInt(data.endQuarter.split(' ')[1]);
    const endQ = parseInt(data.endQuarter.split(' ')[0].substring(1));
    
    if (endYear < startYear || (endYear === startYear && endQ <= startQ)) {
      throw new Error('End quarter must be after start quarter');
    }
  }

  /**
   * Valide une mise à jour de roadmap
   */
  validateRoadmapUpdate(data: UpdateRoadmapRequest): void {
    if (data.startQuarter && !ROADMAP_VALIDATION.quarter.test(data.startQuarter)) {
      throw new Error('Invalid startQuarter format');
    }
    
    if (data.endQuarter && !ROADMAP_VALIDATION.quarter.test(data.endQuarter)) {
      throw new Error('Invalid endQuarter format');
    }
  }

  /**
   * Valide un chantier (workstream)
   */
  validateWorkstream(data: CreateWorkstreamRequest): void {
    validateRequiredFields(data, ['name']);
    validateStringLength(data.name, 1, 100, 'name');
    
    if (data.color && !ROADMAP_VALIDATION.hexColor.test(data.color)) {
      throw new Error('Invalid color format. Expected format: #RRGGBB');
    }
  }

  /**
   * Valide une activité
   */
  validateActivity(data: CreateActivityRequest): void {
    validateRequiredFields(data, ['name', 'startDate', 'endDate']);
    validateStringLength(data.name, 1, 200, 'name');
    
    if (!ROADMAP_VALIDATION.dateFormat.test(data.startDate)) {
      throw new Error('Invalid startDate format. Expected format: YYYY-MM-DD');
    }
    
    if (!ROADMAP_VALIDATION.dateFormat.test(data.endDate)) {
      throw new Error('Invalid endDate format. Expected format: YYYY-MM-DD');
    }
    
    if (new Date(data.endDate) <= new Date(data.startDate)) {
      throw new Error('End date must be after start date');
    }
  }

  /**
   * Valide un milestone
   */
  validateMilestone(data: CreateMilestoneRequest): void {
    validateRequiredFields(data, ['name', 'date']);
    validateStringLength(data.name, 1, 200, 'name');
    
    if (!ROADMAP_VALIDATION.dateFormat.test(data.date)) {
      throw new Error('Invalid date format. Expected format: YYYY-MM-DD');
    }
    
    if (data.metric) {
      validateStringLength(data.metric, 0, 100, 'metric');
    }
  }

  /**
   * Valide un businessPlanId
   */
  private validateBusinessPlanId(businessPlanId: any): void {
    if (businessPlanId !== undefined) {
      if (businessPlanId !== null && typeof businessPlanId !== 'string') {
        throw new ValidationError('businessPlanId must be a string or null');
      }
      if (typeof businessPlanId === 'string' && businessPlanId.trim() === '') {
        throw new ValidationError('businessPlanId cannot be empty string');
      }
      if (businessPlanId && businessPlanId.length > 100) {
        throw new ValidationError('businessPlanId cannot exceed 100 characters');
      }
    }
  }
}

// Instance singleton
export const matrixValidationService = new MatrixValidationService();
