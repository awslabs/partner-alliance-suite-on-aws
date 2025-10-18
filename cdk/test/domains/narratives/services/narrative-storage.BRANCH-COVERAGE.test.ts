import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NarrativeStorageService } from '../../../../src/domains/narratives/services/narrative-storage.service';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBDocumentClient, PutCommand, GetCommand, QueryCommand, UpdateCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';

const dynamoMock = mockClient(DynamoDBDocumentClient);

describe('NarrativeStorageService - BRANCH COVERAGE', () => {
  let service: NarrativeStorageService;

  beforeEach(() => {
    vi.clearAllMocks();
    dynamoMock.reset();
    service = new NarrativeStorageService();
  });

  describe('Branch Coverage - Edge Cases', () => {
    it('should handle narrative with very long content', async () => {
      const longContent = 'Content '.repeat(100000);
      dynamoMock.on(PutCommand).resolves({});

      // Le service devrait rejeter un contenu trop long (> 5000 caractères)
      await expect(service.storeNarrative({
        id: 'narr-1',
        version: 1,
        content: longContent,
        cvpId: 'cvp-1',
        createdBy: 'user-1',
        isGenerated: true
      })).rejects.toThrow('Le contenu du narrative est trop long');
    });

    it('should handle narrative with special characters in content', async () => {
      dynamoMock.on(PutCommand).resolves({});

      const result = await service.storeNarrative({
        id: 'narr-1',
        version: 1,
        content: 'Content @#$%^&*()_+-=[]{}|;:\'",.<>?/~`',
        cvpId: 'cvp-1',
        createdBy: 'user-1',
        isGenerated: true
      });

      expect(dynamoMock.calls()).toHaveLength(1);
      expect(result.content).toContain('@#$%^&*()');
    });

    it('should handle narrative with unicode in content', async () => {
      dynamoMock.on(PutCommand).resolves({});

      const result = await service.storeNarrative({
        id: 'narr-1',
        version: 1,
        content: 'Content 你好世界 🌍 مرحبا العالم',
        cvpId: 'cvp-1',
        createdBy: 'user-1',
        isGenerated: true
      });

      expect(dynamoMock.calls()).toHaveLength(1);
      expect(result.content).toContain('你好世界');
      expect(result.content).toContain('🌍');
    });

    it('should handle query with very long cvpId', async () => {
      const longId = 'id-' + 'a'.repeat(10000);
      dynamoMock.on(QueryCommand).resolves({
        Items: []
      });

      const result = await service.getNarrativesByCvp(longId);
      
      expect(result).toEqual([]);
      expect(dynamoMock.calls()).toHaveLength(1);
    });

    it('should handle update with very long content', async () => {
      const longContent = 'Updated '.repeat(100000);
      
      // Mock pour récupérer la version existante
      dynamoMock.on(QueryCommand).resolves({
        Items: [{
          id: 'narr-1',
          version: 1,
          content: 'Old content',
          cvpId: 'cvp-1',
          createdBy: 'user-1',
          isGenerated: true
        }]
      });

      // Le service devrait rejeter un contenu trop long
      await expect(service.updateNarrative('narr-1', longContent, 'user-2'))
        .rejects.toThrow('Le contenu du narrative est trop long');
    });

    it('should handle delete with very long narrativeId', async () => {
      const longId = 'narr-' + 'a'.repeat(10000);
      
      // Mock pour récupérer les versions
      dynamoMock.on(QueryCommand).resolves({
        Items: [{
          id: longId,
          version: 1,
          content: 'Test',
          cvpId: 'cvp-1',
          createdBy: 'user-1',
          isGenerated: true
        }]
      });
      
      dynamoMock.on(DeleteCommand).resolves({});

      await service.deleteNarrative(longId);

      // Devrait avoir appelé QueryCommand puis DeleteCommand
      expect(dynamoMock.calls()).toHaveLength(2);
    });

    it('should handle get with special characters in narrativeId', async () => {
      const specialId = 'narr-@#$%^&*()';
      dynamoMock.on(QueryCommand).resolves({
        Items: [{
          id: specialId,
          version: 1,
          content: 'Test content',
          cvpId: 'cvp-1',
          createdBy: 'user-1',
          isGenerated: true
        }]
      });

      const result = await service.getNarrative(specialId);
      
      expect(result?.id).toBe(specialId);
      expect(dynamoMock.calls()).toHaveLength(1);
    });

    it('should handle query with unicode in businessPlanId', async () => {
      const unicodeId = 'id-你好-🌍';
      dynamoMock.on(QueryCommand).resolves({
        Items: []
      });

      const result = await service.getNarrativesByBusinessPlan(unicodeId);
      
      expect(result).toEqual([]);
      expect(dynamoMock.calls()).toHaveLength(1);
    });
  });
});
