import { describe, it, expect, beforeEach } from 'vitest';
import { WorkingBackwardsPostItSortingService } from '$lib/services/working-backwards-postit-sorting.service';
import type { WorkingBackwardsPostIt } from '$lib/types/domains.types';
  import { t } from '$lib/utils/temp-i18n';

describe(t('common.workingbackwardspostitsortingserviceFrontend'), () => {
  let mockPostIts: WorkingBackwardsPostIt[];

  beforeEach(() => {
    // Créer des post-its de test avec des dates différentes
    mockPostIts = [
      {
        id: 'postit-3',
        analysisId: 'analysis-1',
        content: t('common.postIt3PlusRecent'),
        question: 'customer',
        votes: 2,
        position: { x: 100, y: 300 },
        connections: [],
        stackChildren: [],
        stackOrder: 0,
        connectionsRight: [],
        connectionsLeft: [],
        createdAt: '2024-01-03T10:00:00Z', // Plus récent
        updatedAt: '2024-01-03T10:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      },
      {
        id: 'postit-1',
        analysisId: 'analysis-1',
        content: 'Post-it 1 (plus ancien)',
        question: 'customer',
        votes: 1,
        position: { x: 100, y: 100 },
        connections: [],
        stackChildren: [],
        stackOrder: 0,
        connectionsRight: [],
        connectionsLeft: [],
        createdAt: '2024-01-01T10:00:00Z', // Plus ancien
        updatedAt: '2024-01-01T10:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      },
      {
        id: 'postit-2',
        analysisId: 'analysis-1',
        content: 'Post-it 2 (milieu)',
        question: 'problem',
        votes: 3,
        position: { x: 200, y: 200 },
        connections: [],
        stackChildren: [],
        stackOrder: 0,
        connectionsRight: [],
        connectionsLeft: [],
        createdAt: '2024-01-02T10:00:00Z', // Milieu
        updatedAt: '2024-01-02T10:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      },
      {
        id: 'postit-4',
        analysisId: 'analysis-1',
        content: 'Post-it 4 (problem, ancien)',
        question: 'problem',
        votes: 0,
        position: { x: 200, y: 150 },
        connections: [],
        stackChildren: [],
        stackOrder: 0,
        connectionsRight: [],
        connectionsLeft: [],
        createdAt: '2024-01-01T11:00:00Z', // Ancien mais après postit-1
        updatedAt: '2024-01-01T11:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      }
    ];
  });

  describe(t('forms.sortpostitsbycreationdate'), () => {
    it('should sort post-its by creation date (oldest first)', () => {
      const sorted = WorkingBackwardsPostItSortingService.sortPostItsByCreationDate(mockPostIts);

      expect(sorted).toHaveLength(4);
      expect(sorted[0].id).toBe('postit-1'); // 2024-01-01T10:00:00Z
      expect(sorted[1].id).toBe('postit-4'); // 2024-01-01T11:00:00Z
      expect(sorted[2].id).toBe('postit-2'); // 2024-01-02T10:00:00Z
      expect(sorted[3].id).toBe('postit-3'); // 2024-01-03T10:00:00Z
    });

    it('should return empty array for empty input', () => {
      const sorted = WorkingBackwardsPostItSortingService.sortPostItsByCreationDate([]);
      expect(sorted).toEqual([]);
    });

    it('should not modify original array', () => {
      const originalOrder = mockPostIts.map(p => p.id);
      WorkingBackwardsPostItSortingService.sortPostItsByCreationDate(mockPostIts);
      
      const currentOrder = mockPostIts.map(p => p.id);
      expect(currentOrder).toEqual(originalOrder);
    });
  });

  describe('sortPostItsByQuestion', () => {
    it('should group post-its by question and sort each group by creation date', () => {
      const grouped = WorkingBackwardsPostItSortingService.sortPostItsByQuestion(mockPostIts);

      expect(grouped.size).toBe(2);
      
      // Vérifier la question 'customer'
      const customerPostIts = grouped.get('customer');
      expect(customerPostIts).toHaveLength(2);
      expect(customerPostIts![0].id).toBe('postit-1'); // Plus ancien
      expect(customerPostIts![1].id).toBe('postit-3'); // Plus récent

      // Vérifier la question 'problem'
      const problemPostIts = grouped.get('problem');
      expect(problemPostIts).toHaveLength(2);
      expect(problemPostIts![0].id).toBe('postit-4'); // Plus ancien
      expect(problemPostIts![1].id).toBe('postit-2'); // Plus récent
    });

    it('should return empty map for empty input', () => {
      const grouped = WorkingBackwardsPostItSortingService.sortPostItsByQuestion([]);
      expect(grouped.size).toBe(0);
    });
  });

  describe('getPostItsByQuestion', () => {
    it('should return post-its for specific question sorted by creation date', () => {
      const customerPostIts = WorkingBackwardsPostItSortingService.getPostItsByQuestion(mockPostIts, 'customer');

      expect(customerPostIts).toHaveLength(2);
      expect(customerPostIts[0].id).toBe('postit-1'); // Plus ancien
      expect(customerPostIts[1].id).toBe('postit-3'); // Plus récent
    });

    it('should return empty array for non-existent question', () => {
      const result = WorkingBackwardsPostItSortingService.getPostItsByQuestion(mockPostIts, 'non-existent');
      expect(result).toEqual([]);
    });
  });

  describe('validateAndNormalizePostIts', () => {
    it('should filter out invalid post-its and normalize valid ones', () => {
      const mixedPostIts = [
        ...mockPostIts,
        // Post-its invalides
        null,
        undefined,
        { id: 'invalid-1' }, // Manque content et question
        { id: 'invalid-2', content: 'test' }, // Manque question
        { id: 'invalid-3', content: 'test', question: 'customer' } // Manque createdAt
      ] as any[];

      const normalized = WorkingBackwardsPostItSortingService.validateAndNormalizePostIts(mixedPostIts);

      expect(normalized).toHaveLength(4); // Seuls les 4 post-its valides
      
      // Vérifier la normalisation des propriétés optionnelles
      normalized.forEach(postIt => {
        expect(typeof postIt.votes).toBe('number');
        expect(Array.isArray(postIt.stackChildren)).toBe(true);
        expect(typeof postIt.stackOrder).toBe('number');
        expect(Array.isArray(postIt.connectionsRight)).toBe(true);
        expect(Array.isArray(postIt.connectionsLeft)).toBe(true);
        expect(Array.isArray(postIt.connections)).toBe(true);
      });
    });

    it('should handle null/undefined input gracefully', () => {
      expect(WorkingBackwardsPostItSortingService.validateAndNormalizePostIts(null as any)).toEqual([]);
      expect(WorkingBackwardsPostItSortingService.validateAndNormalizePostIts(undefined as any)).toEqual([]);
    });
  });

  describe('getNormalizedSortedPostIts', () => {
    it('should validate, normalize and sort post-its', () => {
      const mixedPostIts = [
        ...mockPostIts,
        { id: 'invalid', content: 'test' } // Post-it invalide
      ] as any[];

      const result = WorkingBackwardsPostItSortingService.getNormalizedSortedPostIts(mixedPostIts);

      expect(result).toHaveLength(4); // Post-its valides seulement
      expect(result[0].id).toBe('postit-1'); // Plus ancien en premier
      expect(result[3].id).toBe('postit-3'); // Plus récent en dernier
      
      // Vérifier que tous sont normalisés
      result.forEach(postIt => {
        expect(typeof postIt.votes).toBe('number');
        expect(Array.isArray(postIt.stackChildren)).toBe(true);
      });
    });
  });

  describe('getSortedPostItsForDisplay', () => {
    it('should sort post-its by position Y within each question', () => {
      const result = WorkingBackwardsPostItSortingService.getSortedPostItsForDisplay(mockPostIts);

      expect(result).toHaveLength(4);
      
      // Les post-its doivent être triés par question, puis par position Y
      const customerPostIts = result.filter(p => p.question === 'customer');
      const problemPostIts = result.filter(p => p.question === 'problem');
      
      expect(customerPostIts).toHaveLength(2);
      expect(problemPostIts).toHaveLength(2);
      
      // Dans la question customer: postit-1 (y=100) avant postit-3 (y=300)
      const customerInResult = result.filter(p => p.question === 'customer');
      expect(customerInResult[0].position!.y).toBeLessThan(customerInResult[1].position!.y);
      
      // Dans la question problem: postit-4 (y=150) avant postit-2 (y=200)
      const problemInResult = result.filter(p => p.question === 'problem');
      expect(problemInResult[0].position!.y).toBeLessThan(problemInResult[1].position!.y);
    });

    it('should fallback to creation date when positions are equal', () => {
      // Créer des post-its avec la même position Y
      const samePositionPostIts: WorkingBackwardsPostIt[] = [
        {
          ...mockPostIts[0],
          id: 'same-pos-2',
          analysisId: 'analysis-1',
          position: { x: 100, y: 100 },
          createdAt: '2024-01-02T10:00:00Z'
        },
        {
          ...mockPostIts[1],
          id: 'same-pos-1',
          analysisId: 'analysis-1',
          position: { x: 100, y: 100 },
          createdAt: '2024-01-01T10:00:00Z'
        }
      ];

      const result = WorkingBackwardsPostItSortingService.getSortedPostItsForDisplay(samePositionPostIts);

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('same-pos-1'); // Plus ancien en premier
      expect(result[1].id).toBe('same-pos-2'); // Plus récent en second
    });
  });

  describe('getColumnPostItsForDisplay', () => {
    it('should return post-its for specific column sorted by position Y then creation date', () => {
      const customerPostIts = WorkingBackwardsPostItSortingService.getColumnPostItsForDisplay(mockPostIts, 'customer');

      expect(customerPostIts).toHaveLength(2);
      // postit-1 a position Y=100, postit-3 a position Y=300
      expect(customerPostIts[0].id).toBe('postit-1'); // Position Y plus petite
      expect(customerPostIts[1].id).toBe('postit-3'); // Position Y plus grande
    });

    it('should return empty array for non-existent question', () => {
      const result = WorkingBackwardsPostItSortingService.getColumnPostItsForDisplay(mockPostIts, 'non-existent');
      expect(result).toEqual([]);
    });

    it('should sort by creation date when positions are equal', () => {
      const samePositionPostIts: WorkingBackwardsPostIt[] = [
        {
          ...mockPostIts[0],
          id: 'same-pos-2',
          analysisId: 'analysis-1',
          question: 'customer',
          position: { x: 100, y: 100 },
          createdAt: '2024-01-02T10:00:00Z'
        },
        {
          ...mockPostIts[1],
          id: 'same-pos-1',
          analysisId: 'analysis-1',
          question: 'customer',
          position: { x: 100, y: 100 },
          createdAt: '2024-01-01T10:00:00Z'
        }
      ];

      const result = WorkingBackwardsPostItSortingService.getColumnPostItsForDisplay(samePositionPostIts, 'customer');

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('same-pos-1'); // Plus ancien en premier
      expect(result[1].id).toBe('same-pos-2'); // Plus récent en second
    });
  });
});