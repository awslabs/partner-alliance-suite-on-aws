import { describe, it, expect, beforeEach, vi } from 'vitest';
import { APIGatewayProxyEvent } from 'aws-lambda';
import { NarrativeListController } from '../../../../src/domains/narratives/controllers/narrative-list.controller';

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

// Helper pour créer un événement mock
function createMockEvent(
  method: string,
  path: string,
  pathParameters?: Record<string, string>
): APIGatewayProxyEvent {
  return {
    httpMethod: method,
    path: path,
    pathParameters: pathParameters || null,
    headers: {},
    body: null,
    isBase64Encoded: false,
    queryStringParameters: null,
    stageVariables: null,
    requestContext: {} as any,
    resource: '',
    multiValueHeaders: {},
    multiValueQueryStringParameters: null
  };
}

describe('NarrativeListController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('listByCvp', () => {
    it('should list narratives for CVP successfully', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const mockNarratives = [
        {
          id: 'narrative-1',
          version: 1,
          createdAt: '2024-01-01T00:00:00Z',
          createdBy: 'user-1',
          isGenerated: true,
          content: 'Test content',
          cvpId: 'cvp-123'
        }
      ];

      vi.mocked(narrativeStorageService.getNarrativesByCvp).mockResolvedValue(mockNarratives);
      vi.mocked(NarrativeTitleService.generateDisplayTitle).mockResolvedValue('Test CVP Title');

      const event = createMockEvent('GET', '/narratives/cvp/cvp-123', { cvpId: 'cvp-123' });
      const result = await NarrativeListController.listByCvp(event);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.narratives).toHaveLength(1);
      expect(body.data.sourceType).toBe('cvp');
      expect(body.data.sourceName).toBe('Test CVP Title');
    });

    it('should handle empty narratives list', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      vi.mocked(narrativeStorageService.getNarrativesByCvp).mockResolvedValue([]);
      vi.mocked(NarrativeTitleService.generateDisplayTitle).mockResolvedValue('Test CVP');

      const event = createMockEvent('GET', '/narratives/cvp/cvp-123', { cvpId: 'cvp-123' });
      const result = await NarrativeListController.listByCvp(event);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.narratives).toHaveLength(0);
    });

    it('should handle title service error gracefully', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      vi.mocked(narrativeStorageService.getNarrativesByCvp).mockResolvedValue([]);
      vi.mocked(NarrativeTitleService.generateDisplayTitle).mockRejectedValue(new Error('Title service error'));

      const event = createMockEvent('GET', '/narratives/cvp/cvp-123', { cvpId: 'cvp-123' });
      const result = await NarrativeListController.listByCvp(event);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.sourceName).toBeNull();
    });

    it('should handle storage service error', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.getNarrativesByCvp).mockRejectedValue(new Error('Storage error'));

      const event = createMockEvent('GET', '/narratives/cvp/cvp-123', { cvpId: 'cvp-123' });
      const result = await NarrativeListController.listByCvp(event);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });

  describe('listByBusinessPlan', () => {
    it('should list narratives for Business Plan successfully', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const mockNarratives = [
        {
          id: 'narrative-1',
          version: 1,
          createdAt: '2024-01-01T00:00:00Z',
          createdBy: 'user-1',
          isGenerated: true,
          content: 'Test content',
          businessPlanId: 'bp-123'
        }
      ];

      vi.mocked(narrativeStorageService.getNarrativesByBusinessPlan).mockResolvedValue(mockNarratives);
      vi.mocked(NarrativeTitleService.generateDisplayTitle).mockResolvedValue('Test Business Plan');

      const event = createMockEvent('GET', '/narratives/business-plan/bp-123', { businessPlanId: 'bp-123' });
      const result = await NarrativeListController.listByBusinessPlan(event);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.narratives).toHaveLength(1);
      expect(body.data.sourceType).toBe('business-plan');
      expect(body.timestamp).toBeDefined();
    });

    it('should handle ResourceNotFoundException gracefully', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const error = new Error('ResourceNotFoundException');
      vi.mocked(narrativeStorageService.getNarrativesByBusinessPlan).mockRejectedValue(error);
      vi.mocked(NarrativeTitleService.generateDisplayTitle).mockResolvedValue('Test BP');

      const event = createMockEvent('GET', '/narratives/business-plan/bp-123', { businessPlanId: 'bp-123' });
      const result = await NarrativeListController.listByBusinessPlan(event);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.narratives).toHaveLength(0);
    });

    it('should handle other errors with 500', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.getNarrativesByBusinessPlan).mockRejectedValue(new Error('Database error'));

      const event = createMockEvent('GET', '/narratives/business-plan/bp-123', { businessPlanId: 'bp-123' });
      const result = await NarrativeListController.listByBusinessPlan(event);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });

  describe('listBySolutionMatrix', () => {
    it('should list narratives for Solution Matrix successfully', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const mockNarratives = [
        {
          id: 'narrative-1',
          version: 1,
          createdAt: '2024-01-01T00:00:00Z',
          createdBy: 'user-1',
          isGenerated: true,
          content: 'Test content',
          solutionMatrixId: 'sm-123'
        },
        {
          id: 'narrative-1',
          version: 2,
          createdAt: '2024-01-02T00:00:00Z',
          createdBy: 'user-1',
          isGenerated: true,
          content: 'Updated content',
          solutionMatrixId: 'sm-123'
        }
      ];

      vi.mocked(narrativeStorageService.getNarrativesBySolutionMatrix).mockResolvedValue(mockNarratives);
      vi.mocked(NarrativeTitleService.generateDisplayTitle).mockResolvedValue('Test Solution Matrix');

      const event = createMockEvent('GET', '/narratives/solution-matrix/sm-123', { solutionMatrixId: 'sm-123' });
      const result = await NarrativeListController.listBySolutionMatrix(event);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.narratives).toHaveLength(2);
      expect(body.data.sourceType).toBe('solution-matrix');
      expect(body.data.sourceName).toBe('Test Solution Matrix');
    });

    it('should handle storage service error', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.getNarrativesBySolutionMatrix).mockRejectedValue(new Error('Storage error'));

      const event = createMockEvent('GET', '/narratives/solution-matrix/sm-123', { solutionMatrixId: 'sm-123' });
      const result = await NarrativeListController.listBySolutionMatrix(event);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });
});
