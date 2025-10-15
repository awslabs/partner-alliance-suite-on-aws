import { describe, it, expect, vi, beforeEach } from 'vitest';
import { APIGatewayProxyEvent } from 'aws-lambda';
import { NarrativeListController } from '../../../../src/domains/narratives/controllers/narrative-list.controller';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';

// Mock des services
vi.mock('../../../../src/domains/narratives/services/narrative-storage.service', () => ({
  narrativeStorageService: {
    getNarrativesByCvp: vi.fn(),
    getNarrativesByBusinessPlan: vi.fn(),
    getNarrativesBySolutionMatrix: vi.fn()
  }
}));

vi.mock('../../../../src/domains/narratives/services/narrative-title.service', () => ({
  NarrativeTitleService: {
    generateDisplayTitle: vi.fn()
  }
}));

describe('NarrativeListController', () => {
  const mockEvent = (pathParams: any): APIGatewayProxyEvent => ({
    body: null,
    headers: {},
    multiValueHeaders: {},
    httpMethod: 'GET',
    isBase64Encoded: false,
    path: '/narratives',
    pathParameters: pathParams,
    queryStringParameters: null,
    multiValueQueryStringParameters: null,
    stageVariables: null,
    requestContext: {} as any,
    resource: ''
  });

  const mockNarrative = {
    id: 'narrative-123',
    version: 1,
    content: 'Test narrative content',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    createdBy: 'test-user',
    isGenerated: true
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('listByCvp', () => {
    it('should list narratives for CVP successfully', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const cvpNarrative = { ...mockNarrative, cvpId: 'cvp-123' };

      vi.mocked(narrativeStorageService.getNarrativesByCvp).mockResolvedValue([cvpNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitle).mockResolvedValue('Plan de mise sur marché - Test CVP');

      const result = await NarrativeListController.listByCvp(mockEvent({ cvpId: 'cvp-123' }));

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.narratives).toHaveLength(1);
      expect(body.data.sourceType).toBe('cvp');
      expect(body.data.sourceName).toBe('Plan de mise sur marché - Test CVP');
    });

    it('should handle title generation error for CVP', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const cvpNarrative = { ...mockNarrative, cvpId: 'cvp-123' };

      vi.mocked(narrativeStorageService.getNarrativesByCvp).mockResolvedValue([cvpNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitle).mockRejectedValue(new Error('Title error'));

      const result = await NarrativeListController.listByCvp(mockEvent({ cvpId: 'cvp-123' }));

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.sourceName).toBeNull();
    });

    it('should return 500 when error occurs', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.getNarrativesByCvp).mockRejectedValue(new Error('Database error'));

      const result = await NarrativeListController.listByCvp(mockEvent({ cvpId: 'cvp-123' }));

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });

  describe('listByBusinessPlan', () => {
    it('should list narratives for Business Plan successfully', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const bpNarrative = { ...mockNarrative, businessPlanId: 'bp-123' };

      vi.mocked(narrativeStorageService.getNarrativesByBusinessPlan).mockResolvedValue([bpNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitle).mockResolvedValue('Business Plan - Test BP');

      const result = await NarrativeListController.listByBusinessPlan(mockEvent({ businessPlanId: 'bp-123' }));

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.narratives).toHaveLength(1);
      expect(body.data.sourceType).toBe('business-plan');
      expect(body.data.sourceName).toBe('Business Plan - Test BP');
    });

    it('should handle title generation error for Business Plan', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const bpNarrative = { ...mockNarrative, businessPlanId: 'bp-123' };

      vi.mocked(narrativeStorageService.getNarrativesByBusinessPlan).mockResolvedValue([bpNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitle).mockRejectedValue(new Error('Title error'));

      const result = await NarrativeListController.listByBusinessPlan(mockEvent({ businessPlanId: 'bp-123' }));

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.sourceName).toBeNull();
    });

    it('should handle ResourceNotFoundException gracefully', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const error = new Error('ResourceNotFoundException: Table not found');
      vi.mocked(narrativeStorageService.getNarrativesByBusinessPlan).mockRejectedValue(error);
      vi.mocked(NarrativeTitleService.generateDisplayTitle).mockResolvedValue('Business Plan - Test BP');

      const result = await NarrativeListController.listByBusinessPlan(mockEvent({ businessPlanId: 'bp-123' }));

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.narratives).toEqual([]);
      expect(body.data.sourceName).toBe('Business Plan - Test BP');
    });

    it('should handle ResourceNotFoundException with title error', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const error = new Error('ResourceNotFoundException: Table not found');
      vi.mocked(narrativeStorageService.getNarrativesByBusinessPlan).mockRejectedValue(error);
      vi.mocked(NarrativeTitleService.generateDisplayTitle).mockRejectedValue(new Error('Title error'));

      const result = await NarrativeListController.listByBusinessPlan(mockEvent({ businessPlanId: 'bp-123' }));

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.narratives).toEqual([]);
      expect(body.data.sourceName).toBeNull();
    });

    it('should return 500 for non-ResourceNotFoundException errors', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.getNarrativesByBusinessPlan).mockRejectedValue(new Error('Database error'));

      const result = await NarrativeListController.listByBusinessPlan(mockEvent({ businessPlanId: 'bp-123' }));

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });

  describe('listBySolutionMatrix', () => {
    it('should list narratives for Solution Matrix successfully', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const smNarrative = { ...mockNarrative, solutionMatrixId: 'sm-123' };

      vi.mocked(narrativeStorageService.getNarrativesBySolutionMatrix).mockResolvedValue([smNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitle).mockResolvedValue('Matrice de solutions - Test SM');

      const result = await NarrativeListController.listBySolutionMatrix(mockEvent({ solutionMatrixId: 'sm-123' }));

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.narratives).toHaveLength(1);
      expect(body.data.sourceType).toBe('solution-matrix');
      expect(body.data.sourceName).toBe('Matrice de solutions - Test SM');
    });

    it('should handle title generation error for Solution Matrix', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const smNarrative = { ...mockNarrative, solutionMatrixId: 'sm-123' };

      vi.mocked(narrativeStorageService.getNarrativesBySolutionMatrix).mockResolvedValue([smNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitle).mockRejectedValue(new Error('Title error'));

      const result = await NarrativeListController.listBySolutionMatrix(mockEvent({ solutionMatrixId: 'sm-123' }));

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.sourceName).toBeNull();
    });

    it('should return 500 when error occurs', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.getNarrativesBySolutionMatrix).mockRejectedValue(new Error('Database error'));

      const result = await NarrativeListController.listBySolutionMatrix(mockEvent({ solutionMatrixId: 'sm-123' }));

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });

  describe('Edge cases and missing parameters', () => {
    it('should handle missing cvpId parameter', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const cvpNarrative = { ...mockNarrative, cvpId: 'unknown' };

      vi.mocked(narrativeStorageService.getNarrativesByCvp).mockResolvedValue([cvpNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitle).mockResolvedValue('Plan de mise sur marché - Unknown');

      const result = await NarrativeListController.listByCvp(mockEvent(null));

      expect(result.statusCode).toBe(200);
      expect(narrativeStorageService.getNarrativesByCvp).toHaveBeenCalledWith('unknown');
    });

    it('should handle missing businessPlanId parameter', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const bpNarrative = { ...mockNarrative, businessPlanId: 'unknown' };

      vi.mocked(narrativeStorageService.getNarrativesByBusinessPlan).mockResolvedValue([bpNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitle).mockResolvedValue('Business Plan - Unknown');

      const result = await NarrativeListController.listByBusinessPlan(mockEvent(null));

      expect(result.statusCode).toBe(200);
      expect(narrativeStorageService.getNarrativesByBusinessPlan).toHaveBeenCalledWith('unknown');
    });

    it('should handle missing solutionMatrixId parameter', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const smNarrative = { ...mockNarrative, solutionMatrixId: 'unknown' };

      vi.mocked(narrativeStorageService.getNarrativesBySolutionMatrix).mockResolvedValue([smNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitle).mockResolvedValue('Matrice de solutions - Unknown');

      const result = await NarrativeListController.listBySolutionMatrix(mockEvent(null));

      expect(result.statusCode).toBe(200);
      expect(narrativeStorageService.getNarrativesBySolutionMatrix).toHaveBeenCalledWith('unknown');
    });

    it('should handle non-Error exception in listByBusinessPlan', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.getNarrativesByBusinessPlan).mockRejectedValue('String error');

      const result = await NarrativeListController.listByBusinessPlan(mockEvent({ businessPlanId: 'bp-123' }));

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.message).toBe('Erreur technique inconnue');
    });
  });
});
