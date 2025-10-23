import { describe, it, expect } from 'vitest';
import { matrixValidationService } from '../../../../src/domains/solution-matrix/services/matrix-validation.service';
import {
  CreateSolutionMatrixRequest,
  UpdateSolutionMatrixRequest,
  UpdateCellContentRequest,
  CreateRoadmapRequest,
  UpdateRoadmapRequest,
  CreateWorkstreamRequest,
  CreateActivityRequest,
  CreateMilestoneRequest
} from '../../../../src/shared/types';

describe('MatrixValidationService', () => {
  describe('validateCreateMatrix', () => {
    const validData: CreateSolutionMatrixRequest & { businessPlanId?: string } = {
      name: 'Test Matrix',
      description: 'Test Description',
      verticals: ['Vertical 1', 'Vertical 2'],
      horizontals: ['Horizontal 1', 'Horizontal 2'],
      status: 'draft'
    };

    it('should validate valid matrix creation data', () => {
      expect(() => matrixValidationService.validateCreateMatrix(validData)).not.toThrow();
    });

    it('should throw error if name is missing', () => {
      const data = { ...validData, name: undefined as any };
      expect(() => matrixValidationService.validateCreateMatrix(data)).toThrow();
    });

    it('should throw error if name is too short', () => {
      const data = { ...validData, name: 'A' };
      expect(() => matrixValidationService.validateCreateMatrix(data)).toThrow('name');
    });

    it('should throw error if name is too long', () => {
      const data = { ...validData, name: 'A'.repeat(101) };
      expect(() => matrixValidationService.validateCreateMatrix(data)).toThrow('name');
    });

    it('should throw error if description is too long', () => {
      const data = { ...validData, description: 'A'.repeat(501) };
      expect(() => matrixValidationService.validateCreateMatrix(data)).toThrow('description');
    });

    it('should throw error if verticals is empty', () => {
      const data = { ...validData, verticals: [] };
      expect(() => matrixValidationService.validateCreateMatrix(data)).toThrow('non-empty array');
    });

    it('should throw error if horizontals is empty', () => {
      const data = { ...validData, horizontals: [] };
      expect(() => matrixValidationService.validateCreateMatrix(data)).toThrow('non-empty array');
    });

    it('should throw error if too many verticals', () => {
      const data = { ...validData, verticals: Array(21).fill('Vertical') };
      expect(() => matrixValidationService.validateCreateMatrix(data)).toThrow('Maximum 20 verticals');
    });

    it('should throw error if too many horizontals', () => {
      const data = { ...validData, horizontals: Array(21).fill('Horizontal') };
      expect(() => matrixValidationService.validateCreateMatrix(data)).toThrow('Maximum 20 horizontals');
    });

    it('should throw error if vertical is empty string', () => {
      const data = { ...validData, verticals: ['Valid', ''] };
      expect(() => matrixValidationService.validateCreateMatrix(data)).toThrow('non-empty string');
    });

    it('should throw error if horizontal is empty string', () => {
      const data = { ...validData, horizontals: ['Valid', ''] };
      expect(() => matrixValidationService.validateCreateMatrix(data)).toThrow('non-empty string');
    });

    it('should throw error if status is invalid', () => {
      const data = { ...validData, status: 'invalid' as any };
      expect(() => matrixValidationService.validateCreateMatrix(data)).toThrow('Invalid status');
    });

    it('should accept valid statuses', () => {
      expect(() => matrixValidationService.validateCreateMatrix({ ...validData, status: 'draft' })).not.toThrow();
      expect(() => matrixValidationService.validateCreateMatrix({ ...validData, status: 'published' })).not.toThrow();
      expect(() => matrixValidationService.validateCreateMatrix({ ...validData, status: 'archived' })).not.toThrow();
    });

    it('should throw error if businessPlanId is not a string', () => {
      const data = { ...validData, businessPlanId: 123 as any };
      expect(() => matrixValidationService.validateCreateMatrix(data)).toThrow('businessPlanId must be a string');
    });

    it('should throw error if businessPlanId is empty string', () => {
      const data = { ...validData, businessPlanId: '' };
      expect(() => matrixValidationService.validateCreateMatrix(data)).toThrow('businessPlanId cannot be empty');
    });

    it('should throw error if businessPlanId is too long', () => {
      const data = { ...validData, businessPlanId: 'A'.repeat(101) };
      expect(() => matrixValidationService.validateCreateMatrix(data)).toThrow('businessPlanId cannot exceed 100');
    });

    it('should accept null businessPlanId', () => {
      const data = { ...validData, businessPlanId: null as any };
      expect(() => matrixValidationService.validateCreateMatrix(data)).not.toThrow();
    });
  });

  describe('validateUpdateMatrix', () => {
    it('should validate valid update data', () => {
      const data: UpdateSolutionMatrixRequest = {
        name: 'Updated Matrix',
        description: 'Updated Description'
      };
      expect(() => matrixValidationService.validateUpdateMatrix(data)).not.toThrow();
    });

    it('should throw error if name is too short', () => {
      const data: UpdateSolutionMatrixRequest = { name: 'A' };
      expect(() => matrixValidationService.validateUpdateMatrix(data)).toThrow('name');
    });

    it('should throw error if name is too long', () => {
      const data: UpdateSolutionMatrixRequest = { name: 'A'.repeat(101) };
      expect(() => matrixValidationService.validateUpdateMatrix(data)).toThrow('name');
    });

    it('should throw error if description is too long', () => {
      const data: UpdateSolutionMatrixRequest = { description: 'A'.repeat(501) };
      expect(() => matrixValidationService.validateUpdateMatrix(data)).toThrow('description');
    });

    it('should throw error if verticals is empty', () => {
      const data: UpdateSolutionMatrixRequest = { verticals: [] };
      expect(() => matrixValidationService.validateUpdateMatrix(data)).toThrow('non-empty array');
    });

    it('should throw error if too many verticals', () => {
      const data: UpdateSolutionMatrixRequest = { verticals: Array(21).fill('Vertical') };
      expect(() => matrixValidationService.validateUpdateMatrix(data)).toThrow('Maximum 20 verticals');
    });
  });

  describe('validateCellUpdate', () => {
    it('should validate valid cell update', () => {
      const data: UpdateCellContentRequest = {
        customText: 'Test text',
        customNote: 'Test note'
      };
      expect(() => matrixValidationService.validateCellUpdate(data)).not.toThrow();
    });

    it('should throw error if customText is too long', () => {
      const data: UpdateCellContentRequest = { customText: 'A'.repeat(2001) };
      expect(() => matrixValidationService.validateCellUpdate(data)).toThrow('Custom text cannot exceed 2000');
    });

    it('should throw error if customNote is too long', () => {
      const data: UpdateCellContentRequest = { customNote: 'A'.repeat(501) };
      expect(() => matrixValidationService.validateCellUpdate(data)).toThrow('Custom note cannot exceed 500');
    });

    it('should throw error if too many linked references', () => {
      const data: UpdateCellContentRequest = { linkedReferences: Array(11).fill('ref-id') };
      expect(() => matrixValidationService.validateCellUpdate(data)).toThrow('Maximum 10 linked references');
    });

    it('should throw error if too many linked offerings', () => {
      const data: UpdateCellContentRequest = { linkedOfferings: Array(11).fill('offering-id') };
      expect(() => matrixValidationService.validateCellUpdate(data)).toThrow('Maximum 10 linked offerings');
    });
  });

  describe('validateCellIndices', () => {
    const verticals = ['V1', 'V2', 'V3'];
    const horizontals = ['H1', 'H2', 'H3'];

    it('should validate valid indices', () => {
      expect(() => matrixValidationService.validateCellIndices(0, 0, verticals, horizontals)).not.toThrow();
      expect(() => matrixValidationService.validateCellIndices(2, 2, verticals, horizontals)).not.toThrow();
    });

    it('should throw error if vertical index is negative', () => {
      expect(() => matrixValidationService.validateCellIndices(-1, 0, verticals, horizontals)).toThrow('Invalid vertical index');
    });

    it('should throw error if horizontal index is negative', () => {
      expect(() => matrixValidationService.validateCellIndices(0, -1, verticals, horizontals)).toThrow('Invalid horizontal index');
    });

    it('should throw error if vertical index is out of bounds', () => {
      expect(() => matrixValidationService.validateCellIndices(3, 0, verticals, horizontals)).toThrow('Invalid vertical index');
    });

    it('should throw error if horizontal index is out of bounds', () => {
      expect(() => matrixValidationService.validateCellIndices(0, 3, verticals, horizontals)).toThrow('Invalid horizontal index');
    });

    it('should throw error if indices are NaN', () => {
      expect(() => matrixValidationService.validateCellIndices(NaN, 0, verticals, horizontals)).toThrow('valid numbers');
      expect(() => matrixValidationService.validateCellIndices(0, NaN, verticals, horizontals)).toThrow('valid numbers');
    });
  });

  describe('validateRoadmapConfig', () => {
    const validData: CreateRoadmapRequest = {
      startQuarter: 'Q1 2026',
      endQuarter: 'Q4 2027'
    };

    it('should validate valid roadmap config', () => {
      expect(() => matrixValidationService.validateRoadmapConfig(validData)).not.toThrow();
    });

    it('should throw error if startQuarter is missing', () => {
      const data = { ...validData, startQuarter: undefined as any };
      expect(() => matrixValidationService.validateRoadmapConfig(data)).toThrow();
    });

    it('should throw error if endQuarter is missing', () => {
      const data = { ...validData, endQuarter: undefined as any };
      expect(() => matrixValidationService.validateRoadmapConfig(data)).toThrow();
    });

    it('should throw error if startQuarter format is invalid', () => {
      const data = { ...validData, startQuarter: '2026-Q1' };
      expect(() => matrixValidationService.validateRoadmapConfig(data)).toThrow('Invalid startQuarter format');
    });

    it('should throw error if endQuarter format is invalid', () => {
      const data = { ...validData, endQuarter: '2027-Q4' };
      expect(() => matrixValidationService.validateRoadmapConfig(data)).toThrow('Invalid endQuarter format');
    });

    it('should throw error if end quarter is before start quarter', () => {
      const data = { ...validData, startQuarter: 'Q4 2027', endQuarter: 'Q1 2026' };
      expect(() => matrixValidationService.validateRoadmapConfig(data)).toThrow('End quarter must be after start quarter');
    });

    it('should throw error if end quarter equals start quarter', () => {
      const data = { ...validData, startQuarter: 'Q1 2026', endQuarter: 'Q1 2026' };
      expect(() => matrixValidationService.validateRoadmapConfig(data)).toThrow('End quarter must be after start quarter');
    });
  });

  describe('validateRoadmapUpdate', () => {
    it('should validate valid roadmap update', () => {
      const data: UpdateRoadmapRequest = {
        startQuarter: 'Q1 2026',
        endQuarter: 'Q4 2027'
      };
      expect(() => matrixValidationService.validateRoadmapUpdate(data)).not.toThrow();
    });

    it('should throw error if startQuarter format is invalid', () => {
      const data: UpdateRoadmapRequest = { startQuarter: '2026-Q1' };
      expect(() => matrixValidationService.validateRoadmapUpdate(data)).toThrow('Invalid startQuarter format');
    });

    it('should throw error if endQuarter format is invalid', () => {
      const data: UpdateRoadmapRequest = { endQuarter: '2027-Q4' };
      expect(() => matrixValidationService.validateRoadmapUpdate(data)).toThrow('Invalid endQuarter format');
    });
  });

  describe('validateWorkstream', () => {
    const validData: CreateWorkstreamRequest = {
      name: 'Test Workstream'
    };

    it('should validate valid workstream', () => {
      expect(() => matrixValidationService.validateWorkstream(validData)).not.toThrow();
    });

    it('should throw error if name is missing', () => {
      const data = { ...validData, name: undefined as any };
      expect(() => matrixValidationService.validateWorkstream(data)).toThrow();
    });

    it('should throw error if name is too long', () => {
      const data = { ...validData, name: 'A'.repeat(101) };
      expect(() => matrixValidationService.validateWorkstream(data)).toThrow('name');
    });

    it('should throw error if color format is invalid', () => {
      const data = { ...validData, color: 'red' };
      expect(() => matrixValidationService.validateWorkstream(data)).toThrow('Invalid color format');
    });

    it('should accept valid hex color', () => {
      const data = { ...validData, color: '#FF5733' };
      expect(() => matrixValidationService.validateWorkstream(data)).not.toThrow();
    });
  });

  describe('validateActivity', () => {
    const validData: CreateActivityRequest = {
      name: 'Test Activity',
      startDate: '2024-01-01',
      endDate: '2024-12-31'
    };

    it('should validate valid activity', () => {
      expect(() => matrixValidationService.validateActivity(validData)).not.toThrow();
    });

    it('should throw error if name is missing', () => {
      const data = { ...validData, name: undefined as any };
      expect(() => matrixValidationService.validateActivity(data)).toThrow();
    });

    it('should throw error if name is too long', () => {
      const data = { ...validData, name: 'A'.repeat(201) };
      expect(() => matrixValidationService.validateActivity(data)).toThrow('name');
    });

    it('should throw error if startDate format is invalid', () => {
      const data = { ...validData, startDate: '01/01/2024' };
      expect(() => matrixValidationService.validateActivity(data)).toThrow('Invalid startDate format');
    });

    it('should throw error if endDate format is invalid', () => {
      const data = { ...validData, endDate: '31/12/2024' };
      expect(() => matrixValidationService.validateActivity(data)).toThrow('Invalid endDate format');
    });

    it('should throw error if end date is before start date', () => {
      const data = { ...validData, startDate: '2024-12-31', endDate: '2024-01-01' };
      expect(() => matrixValidationService.validateActivity(data)).toThrow('End date must be after start date');
    });

    it('should throw error if end date equals start date', () => {
      const data = { ...validData, startDate: '2024-01-01', endDate: '2024-01-01' };
      expect(() => matrixValidationService.validateActivity(data)).toThrow('End date must be after start date');
    });
  });

  describe('validateMilestone', () => {
    const validData: CreateMilestoneRequest = {
      name: 'Test Milestone',
      date: '2024-06-30'
    };

    it('should validate valid milestone', () => {
      expect(() => matrixValidationService.validateMilestone(validData)).not.toThrow();
    });

    it('should throw error if name is missing', () => {
      const data = { ...validData, name: undefined as any };
      expect(() => matrixValidationService.validateMilestone(data)).toThrow();
    });

    it('should throw error if name is too long', () => {
      const data = { ...validData, name: 'A'.repeat(201) };
      expect(() => matrixValidationService.validateMilestone(data)).toThrow('name');
    });

    it('should throw error if date format is invalid', () => {
      const data = { ...validData, date: '30/06/2024' };
      expect(() => matrixValidationService.validateMilestone(data)).toThrow('Invalid date format');
    });

    it('should throw error if metric is too long', () => {
      const data = { ...validData, metric: 'A'.repeat(101) };
      expect(() => matrixValidationService.validateMilestone(data)).toThrow('metric');
    });

    it('should accept valid metric', () => {
      const data = { ...validData, metric: 'Test Metric' };
      expect(() => matrixValidationService.validateMilestone(data)).not.toThrow();
    });
  });

  // Coverage Placeholders supprimés - voir COVERAGE-IMPROVEMENTS-2025-10-20.md
});
