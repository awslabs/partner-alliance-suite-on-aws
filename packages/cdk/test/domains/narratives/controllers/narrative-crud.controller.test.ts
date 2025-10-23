import { describe, it, expect, vi, beforeEach } from 'vitest';
import { APIGatewayProxyEvent } from 'aws-lambda';
import { NarrativeCrudController } from '../../../../src/domains/narratives/controllers/narrative-crud.controller';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';

// Mock des services
vi.mock('../../../../src/domains/narratives/services/narrative-storage.service', () => ({
  narrativeStorageService: {
    getNarrative: vi.fn(),
    getNarrativeVersions: vi.fn(),
    updateNarrative: vi.fn(),
    deleteNarrative: vi.fn()
  }
}));

vi.mock('../../../../src/domains/narratives/services/narrative-title.service', () => ({
  NarrativeTitleService: {
    generateDisplayTitle: vi.fn(),
    generateDisplayTitleFromNarrative: vi.fn()
  }
}));

describe('NarrativeCrudController', () => {
  const mockEvent = (pathParams: any, body?: any): APIGatewayProxyEvent => ({
    body: body ? JSON.stringify(body) : null,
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
    isGenerated: true,
    cvpId: 'cvp-123',
    sourceType: SourceType.CVP
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getLatest', () => {
    it('should get latest narrative version successfully', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      vi.mocked(narrativeStorageService.getNarrative).mockResolvedValue(mockNarrative);
      vi.mocked(narrativeStorageService.getNarrativeVersions).mockResolvedValue([mockNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Plan de mise sur marché - Test CVP');

      const result = await NarrativeCrudController.getLatest(mockEvent({ id: 'narrative-123' }));

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.narrative).toBeDefined();
      expect(body.data.versions).toHaveLength(1);
    });

    it('should return 404 when narrative not found', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.getNarrative).mockResolvedValue(null);

      const result = await NarrativeCrudController.getLatest(mockEvent({ id: 'nonexistent' }));

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Narrative non trouvé');
    });

    it('should return 404 when error occurs', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.getNarrative).mockRejectedValue(new Error('Database error'));

      const result = await NarrativeCrudController.getLatest(mockEvent({ id: 'narrative-123' }));

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });

  describe('getVersion', () => {
    it('should get specific narrative version successfully', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      vi.mocked(narrativeStorageService.getNarrative).mockResolvedValue(mockNarrative);
      vi.mocked(narrativeStorageService.getNarrativeVersions).mockResolvedValue([mockNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Plan de mise sur marché - Test CVP');

      const result = await NarrativeCrudController.getVersion(mockEvent({ id: 'narrative-123', version: '1' }));

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.narrative.version).toBe(1);
    });

    it('should handle "latest" version parameter', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      vi.mocked(narrativeStorageService.getNarrative).mockResolvedValue(mockNarrative);
      vi.mocked(narrativeStorageService.getNarrativeVersions).mockResolvedValue([mockNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Plan de mise sur marché - Test CVP');

      const result = await NarrativeCrudController.getVersion(mockEvent({ id: 'narrative-123', version: 'latest' }));

      expect(result.statusCode).toBe(200);
      expect(narrativeStorageService.getNarrative).toHaveBeenCalledWith('narrative-123', undefined);
    });

    it('should return 404 when narrative not found', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.getNarrative).mockResolvedValue(null);

      const result = await NarrativeCrudController.getVersion(mockEvent({ id: 'nonexistent', version: '1' }));

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });

    it('should return 500 when error occurs', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.getNarrative).mockRejectedValue(new Error('Database error'));

      const result = await NarrativeCrudController.getVersion(mockEvent({ id: 'narrative-123', version: '1' }));

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });

  describe('update', () => {
    it('should update narrative successfully', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const updatedNarrative = { ...mockNarrative, version: 2, content: 'Updated content' };

      vi.mocked(narrativeStorageService.updateNarrative).mockResolvedValue(updatedNarrative);
      vi.mocked(narrativeStorageService.getNarrativeVersions).mockResolvedValue([mockNarrative, updatedNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Plan de mise sur marché - Test CVP');

      const result = await NarrativeCrudController.update(
        mockEvent({ id: 'narrative-123' }, { content: 'Updated content', userId: 'test-user' })
      );

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.narrative.version).toBe(2);
    });

    it('should handle title generation error with fallback for CVP', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const updatedNarrative = { ...mockNarrative, version: 2, cvpId: 'cvp-123' };

      vi.mocked(narrativeStorageService.updateNarrative).mockResolvedValue(updatedNarrative);
      vi.mocked(narrativeStorageService.getNarrativeVersions).mockResolvedValue([updatedNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockRejectedValue(new Error('Title error'));
      vi.mocked(NarrativeTitleService.generateDisplayTitle).mockResolvedValue('Plan de mise sur marché - Test CVP');

      const result = await NarrativeCrudController.update(
        mockEvent({ id: 'narrative-123' }, { content: 'Updated content', userId: 'test-user' })
      );

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.sourceName).toBe('Plan de mise sur marché - Test CVP');
    });

    it('should handle title generation error with fallback for Business Plan', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const updatedNarrative = { ...mockNarrative, version: 2, businessPlanId: 'bp-123', cvpId: undefined };

      vi.mocked(narrativeStorageService.updateNarrative).mockResolvedValue(updatedNarrative);
      vi.mocked(narrativeStorageService.getNarrativeVersions).mockResolvedValue([updatedNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockRejectedValue(new Error('Title error'));
      vi.mocked(NarrativeTitleService.generateDisplayTitle).mockResolvedValue('Business Plan - Test BP');

      const result = await NarrativeCrudController.update(
        mockEvent({ id: 'narrative-123' }, { content: 'Updated content', userId: 'test-user' })
      );

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.sourceName).toBe('Business Plan - Test BP');
    });

    it('should handle title generation error with fallback for Solution Matrix', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const updatedNarrative = { ...mockNarrative, version: 2, solutionMatrixId: 'sm-123', cvpId: undefined };

      vi.mocked(narrativeStorageService.updateNarrative).mockResolvedValue(updatedNarrative);
      vi.mocked(narrativeStorageService.getNarrativeVersions).mockResolvedValue([updatedNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockRejectedValue(new Error('Title error'));
      vi.mocked(NarrativeTitleService.generateDisplayTitle).mockResolvedValue('Matrice de solutions - Test SM');

      const result = await NarrativeCrudController.update(
        mockEvent({ id: 'narrative-123' }, { content: 'Updated content', userId: 'test-user' })
      );

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.sourceName).toBe('Matrice de solutions - Test SM');
    });

    it('should handle complete title generation failure', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const updatedNarrative = { ...mockNarrative, version: 2 };

      vi.mocked(narrativeStorageService.updateNarrative).mockResolvedValue(updatedNarrative);
      vi.mocked(narrativeStorageService.getNarrativeVersions).mockResolvedValue([updatedNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockRejectedValue(new Error('Title error'));
      vi.mocked(NarrativeTitleService.generateDisplayTitle).mockRejectedValue(new Error('Title error'));

      const result = await NarrativeCrudController.update(
        mockEvent({ id: 'narrative-123' }, { content: 'Updated content', userId: 'test-user' })
      );

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.sourceName).toBeNull();
    });

    it('should return 500 when update fails', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.updateNarrative).mockRejectedValue(new Error('Update error'));

      const result = await NarrativeCrudController.update(
        mockEvent({ id: 'narrative-123' }, { content: 'Updated content', userId: 'test-user' })
      );

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });

  describe('delete', () => {
    it('should delete narrative successfully', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.deleteNarrative).mockResolvedValue();

      const result = await NarrativeCrudController.delete(mockEvent({ id: 'narrative-123' }));

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.message).toContain('supprimé avec succès');
    });

    it('should return 500 when delete fails', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.deleteNarrative).mockRejectedValue(new Error('Delete error'));

      const result = await NarrativeCrudController.delete(mockEvent({ id: 'narrative-123' }));

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });

    it('should handle missing id parameter in delete', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.deleteNarrative).mockResolvedValue();

      const result = await NarrativeCrudController.delete(mockEvent(null));

      expect(result.statusCode).toBe(200);
      expect(narrativeStorageService.deleteNarrative).toHaveBeenCalledWith('unknown');
    });

    it('should handle non-Error exception in delete', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.deleteNarrative).mockRejectedValue('String error');

      const result = await NarrativeCrudController.delete(mockEvent({ id: 'narrative-123' }));

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.message).toBe('Erreur technique inconnue');
    });
  });

  describe('Edge cases and missing parameters', () => {
    it('should handle missing id in getLatest', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      vi.mocked(narrativeStorageService.getNarrative).mockResolvedValue(mockNarrative);
      vi.mocked(narrativeStorageService.getNarrativeVersions).mockResolvedValue([mockNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Plan de mise sur marché - Test CVP');

      const result = await NarrativeCrudController.getLatest(mockEvent(null));

      expect(result.statusCode).toBe(200);
      expect(narrativeStorageService.getNarrative).toHaveBeenCalledWith('unknown');
    });

    it('should handle missing id in getVersion', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      vi.mocked(narrativeStorageService.getNarrative).mockResolvedValue(mockNarrative);
      vi.mocked(narrativeStorageService.getNarrativeVersions).mockResolvedValue([mockNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Plan de mise sur marché - Test CVP');

      const result = await NarrativeCrudController.getVersion(mockEvent(null));

      expect(result.statusCode).toBe(200);
      expect(narrativeStorageService.getNarrative).toHaveBeenCalledWith('unknown', 1);
    });

    it('should handle missing version in getVersion', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      vi.mocked(narrativeStorageService.getNarrative).mockResolvedValue(mockNarrative);
      vi.mocked(narrativeStorageService.getNarrativeVersions).mockResolvedValue([mockNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Plan de mise sur marché - Test CVP');

      const result = await NarrativeCrudController.getVersion(mockEvent({ id: 'narrative-123' }));

      expect(result.statusCode).toBe(200);
      expect(narrativeStorageService.getNarrative).toHaveBeenCalledWith('narrative-123', 1);
    });

    it('should handle missing id in update', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const updatedNarrative = { ...mockNarrative, version: 2 };

      vi.mocked(narrativeStorageService.updateNarrative).mockResolvedValue(updatedNarrative);
      vi.mocked(narrativeStorageService.getNarrativeVersions).mockResolvedValue([updatedNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Plan de mise sur marché - Test CVP');

      const result = await NarrativeCrudController.update(
        mockEvent(null, { content: 'Updated content', userId: 'test-user' })
      );

      expect(result.statusCode).toBe(200);
      expect(narrativeStorageService.updateNarrative).toHaveBeenCalledWith('unknown', 'Updated content', 'test-user');
    });

    it('should handle missing body in update', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const updatedNarrative = { ...mockNarrative, version: 2 };

      vi.mocked(narrativeStorageService.updateNarrative).mockResolvedValue(updatedNarrative);
      vi.mocked(narrativeStorageService.getNarrativeVersions).mockResolvedValue([updatedNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Plan de mise sur marché - Test CVP');

      const event = mockEvent({ id: 'narrative-123' });
      event.body = null;

      const result = await NarrativeCrudController.update(event);

      expect(result.statusCode).toBe(200);
      expect(narrativeStorageService.updateNarrative).toHaveBeenCalledWith('narrative-123', undefined, 'handler');
    });

    it('should handle missing userId in update', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const updatedNarrative = { ...mockNarrative, version: 2 };

      vi.mocked(narrativeStorageService.updateNarrative).mockResolvedValue(updatedNarrative);
      vi.mocked(narrativeStorageService.getNarrativeVersions).mockResolvedValue([updatedNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Plan de mise sur marché - Test CVP');

      const result = await NarrativeCrudController.update(
        mockEvent({ id: 'narrative-123' }, { content: 'Updated content' })
      );

      expect(result.statusCode).toBe(200);
      expect(narrativeStorageService.updateNarrative).toHaveBeenCalledWith('narrative-123', 'Updated content', 'handler');
    });

    it('should handle non-Error exception in getVersion', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.getNarrative).mockRejectedValue('String error');

      const result = await NarrativeCrudController.getVersion(mockEvent({ id: 'narrative-123', version: '1' }));

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.message).toBe('Erreur technique inconnue');
    });

    it('should handle non-Error exception in update', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.updateNarrative).mockRejectedValue('String error');

      const result = await NarrativeCrudController.update(
        mockEvent({ id: 'narrative-123' }, { content: 'Updated content', userId: 'test-user' })
      );

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.message).toBe('Erreur technique inconnue');
    });

    it('should include version in error message when version is specified', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.getNarrative).mockResolvedValue(null);

      const result = await NarrativeCrudController.getVersion(mockEvent({ id: 'narrative-123', version: '2' }));

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.message).toContain('et la version 2');
    });
  });
});
