import { describe, it, expect, beforeEach, vi } from 'vitest';
import { APIGatewayProxyEvent } from 'aws-lambda';
import { NarrativeCrudController } from '../../../../src/domains/narratives/controllers/narrative-crud.controller';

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

// Helper pour créer un événement mock
function createMockEvent(
  method: string,
  path: string,
  pathParameters?: Record<string, string>,
  body?: string
): APIGatewayProxyEvent {
  return {
    httpMethod: method,
    path: path,
    pathParameters: pathParameters || null,
    headers: {},
    body: body || null,
    isBase64Encoded: false,
    queryStringParameters: null,
    stageVariables: null,
    requestContext: {} as any,
    resource: '',
    multiValueHeaders: {},
    multiValueQueryStringParameters: null
  };
}

const mockNarrative = {
  id: 'narrative-1',
  version: 1,
  content: 'Test narrative content',
  prompt: 'Test prompt',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  createdBy: 'user-1',
  isGenerated: true,
  cvpId: 'cvp-123'
};

describe('NarrativeCrudController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getLatest', () => {
    it('should get latest narrative successfully', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      vi.mocked(narrativeStorageService.getNarrative).mockResolvedValue(mockNarrative);
      vi.mocked(narrativeStorageService.getNarrativeVersions).mockResolvedValue([mockNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Test CVP Title');

      const event = createMockEvent('GET', '/narratives/narrative-1/latest', { id: 'narrative-1' });
      const result = await NarrativeCrudController.getLatest(event);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.narrative.id).toBe('narrative-1');
      expect(body.data.sourceType).toBe('cvp');
      expect(body.data.versions).toHaveLength(1);
    });

    it('should return 404 when narrative not found', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.getNarrative).mockResolvedValue(null);

      const event = createMockEvent('GET', '/narratives/non-existent/latest', { id: 'non-existent' });
      const result = await NarrativeCrudController.getLatest(event);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Narrative non trouvé');
    });

    it('should handle service errors', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.getNarrative).mockRejectedValue(new Error('Database error'));

      const event = createMockEvent('GET', '/narratives/narrative-1/latest', { id: 'narrative-1' });
      const result = await NarrativeCrudController.getLatest(event);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });

  describe('getVersion', () => {
    it('should get specific version successfully', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const version2 = { ...mockNarrative, version: 2 };
      vi.mocked(narrativeStorageService.getNarrative).mockResolvedValue(version2);
      vi.mocked(narrativeStorageService.getNarrativeVersions).mockResolvedValue([mockNarrative, version2]);
      vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Test Title');

      const event = createMockEvent('GET', '/narratives/narrative-1/2', { id: 'narrative-1', version: '2' });
      const result = await NarrativeCrudController.getVersion(event);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.narrative.version).toBe(2);
      expect(body.data.versions).toHaveLength(2);
    });

    it('should handle "latest" version parameter', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      vi.mocked(narrativeStorageService.getNarrative).mockResolvedValue(mockNarrative);
      vi.mocked(narrativeStorageService.getNarrativeVersions).mockResolvedValue([mockNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Test Title');

      const event = createMockEvent('GET', '/narratives/narrative-1/latest', { id: 'narrative-1', version: 'latest' });
      const result = await NarrativeCrudController.getVersion(event);

      expect(result.statusCode).toBe(200);
      expect(vi.mocked(narrativeStorageService.getNarrative)).toHaveBeenCalledWith('narrative-1', undefined);
    });

    it('should return 404 when version not found', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.getNarrative).mockResolvedValue(null);

      const event = createMockEvent('GET', '/narratives/narrative-1/99', { id: 'narrative-1', version: '99' });
      const result = await NarrativeCrudController.getVersion(event);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.message).toContain('version 99');
    });

    it('should handle service errors', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.getNarrative).mockRejectedValue(new Error('Database error'));

      const event = createMockEvent('GET', '/narratives/narrative-1/1', { id: 'narrative-1', version: '1' });
      const result = await NarrativeCrudController.getVersion(event);

      expect(result.statusCode).toBe(500);
    });
  });

  describe('update', () => {
    it('should update narrative successfully', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const updatedNarrative = { ...mockNarrative, version: 2, content: 'Updated content' };
      vi.mocked(narrativeStorageService.updateNarrative).mockResolvedValue(updatedNarrative);
      vi.mocked(narrativeStorageService.getNarrativeVersions).mockResolvedValue([mockNarrative, updatedNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockResolvedValue('Test Title');

      const requestBody = { content: 'Updated content', userId: 'user-1' };
      const event = createMockEvent('PUT', '/narratives/narrative-1', { id: 'narrative-1' }, JSON.stringify(requestBody));
      const result = await NarrativeCrudController.update(event);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.narrative.version).toBe(2);
      expect(body.data.versions).toHaveLength(2);
    });

    it('should handle title service fallback', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');
      const { NarrativeTitleService } = await import('../../../../src/domains/narratives/services/narrative-title.service');

      const updatedNarrative = { ...mockNarrative, version: 2 };
      vi.mocked(narrativeStorageService.updateNarrative).mockResolvedValue(updatedNarrative);
      vi.mocked(narrativeStorageService.getNarrativeVersions).mockResolvedValue([updatedNarrative]);
      vi.mocked(NarrativeTitleService.generateDisplayTitleFromNarrative).mockRejectedValue(new Error('Title error'));
      vi.mocked(NarrativeTitleService.generateDisplayTitle).mockResolvedValue('Fallback Title');

      const requestBody = { content: 'Updated content', userId: 'user-1' };
      const event = createMockEvent('PUT', '/narratives/narrative-1', { id: 'narrative-1' }, JSON.stringify(requestBody));
      const result = await NarrativeCrudController.update(event);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.sourceName).toBe('Fallback Title');
    });

    it('should handle update service error', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.updateNarrative).mockRejectedValue(new Error('Update failed'));

      const requestBody = { content: 'Updated content', userId: 'user-1' };
      const event = createMockEvent('PUT', '/narratives/narrative-1', { id: 'narrative-1' }, JSON.stringify(requestBody));
      const result = await NarrativeCrudController.update(event);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });

  describe('delete', () => {
    it('should delete narrative successfully', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.deleteNarrative).mockResolvedValue(undefined);

      const event = createMockEvent('DELETE', '/narratives/narrative-1', { id: 'narrative-1' });
      const result = await NarrativeCrudController.delete(event);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.message).toBe('Narrative supprimé avec succès');
    });

    it('should handle delete service error', async () => {
      const { narrativeStorageService } = await import('../../../../src/domains/narratives/services/narrative-storage.service');

      vi.mocked(narrativeStorageService.deleteNarrative).mockRejectedValue(new Error('Delete failed'));

      const event = createMockEvent('DELETE', '/narratives/narrative-1', { id: 'narrative-1' });
      const result = await NarrativeCrudController.delete(event);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Erreur lors de la suppression du narrative');
    });
  });
});
