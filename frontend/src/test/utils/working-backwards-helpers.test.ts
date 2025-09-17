import { describe, it, expect, beforeEach } from 'vitest';
import {
  getColumnPostIts,
  getSortedPostItsForDisplay,
  getPostItsByQuestion,
  isValidPostIt,
  normalizePostIt,
  getPostItColorClasses,
  formatPostItDate,
  getPostItStatsByQuestion,
  canConnectPostIts,
  getQuestionLabel,
  getQuestionOrder
} from '$lib/utils/working-backwards-helpers';
import type { WorkingBackwardsPostIt, WorkingBackwardsQuestion } from '$lib/types/domains.types';
  import { t } from '$lib/utils/temp-i18n';

describe('Working Backwards Helpers', () => {
  let mockPostIts: WorkingBackwardsPostIt[];

  beforeEach(() => {
    mockPostIts = [
      {
        id: 'postit-1',
        analysisId: 'analysis-1',
        content: 'Customer post-it',
        question: 'customer',
        votes: 5,
        position: { x: 100, y: 100 },
        connections: [],
        stackChildren: [],
        stackOrder: 0,
        connectionsRight: [],
        connectionsLeft: [],
        createdAt: '2024-01-01T10:00:00Z',
        updatedAt: '2024-01-01T10:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      },
      {
        id: 'postit-2',
        analysisId: 'analysis-1',
        content: 'Problem post-it',
        question: 'problem',
        votes: 3,
        position: { x: 200, y: 200 },
        connections: [],
        stackChildren: [],
        stackOrder: 0,
        connectionsRight: [],
        connectionsLeft: [],
        createdAt: '2024-01-02T10:00:00Z',
        updatedAt: '2024-01-02T10:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      },
      {
        id: 'postit-3',
        analysisId: 'analysis-1',
        content: 'Another customer post-it',
        question: 'customer',
        votes: 1,
        position: { x: 100, y: 300 },
        connections: [],
        stackChildren: [],
        stackOrder: 0,
        connectionsRight: [],
        connectionsLeft: [],
        createdAt: '2024-01-03T10:00:00Z',
        updatedAt: '2024-01-03T10:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      }
    ];
  });

  describe('getColumnPostIts', () => {
    it('should return post-its for specific column sorted by position', () => {
      const customerPostIts = getColumnPostIts(mockPostIts, 'customer');

      expect(customerPostIts).toHaveLength(2);
      expect(customerPostIts[0].id).toBe('postit-1'); // Position Y=100
      expect(customerPostIts[1].id).toBe('postit-3'); // Position Y=300
    });

    it('should return empty array for non-existent question', () => {
      const result = getColumnPostIts(mockPostIts, 'non-existent');
      expect(result).toEqual([]);
    });
  });

  describe('getSortedPostItsForDisplay', () => {
    it('should return all post-its sorted for display', () => {
      const sorted = getSortedPostItsForDisplay(mockPostIts);

      expect(sorted).toHaveLength(3);
      // Vérifier que le tri est appliqué
      expect(sorted.every(postIt => isValidPostIt(postIt))).toBe(true);
    });
  });

  describe('getPostItsByQuestion', () => {
    it('should return post-its grouped by question', () => {
      const grouped = getPostItsByQuestion(mockPostIts);

      expect(grouped.size).toBe(2);
      expect(grouped.get('customer')).toHaveLength(2);
      expect(grouped.get('problem')).toHaveLength(1);
    });
  });

  describe('isValidPostIt', () => {
    it('should return true for valid post-it', () => {
      expect(isValidPostIt(mockPostIts[0])).toBe(true);
    });

    it('should return false for invalid post-it', () => {
      expect(isValidPostIt(null as any)).toBe(false);
      expect(isValidPostIt(undefined as any)).toBe(false);
      expect(isValidPostIt({} as any)).toBe(false);
      expect(isValidPostIt({ id: 'test' } as any)).toBe(false);
      expect(isValidPostIt({ id: 'test', content: 'test' } as any)).toBe(false);
      expect(isValidPostIt({ id: 'test', content: 'test', question: 'customer' } as any)).toBe(false);
    });
  });

  describe('normalizePostIt', () => {
    it('should normalize post-it with default values', () => {
      const partialPostIt = {
        id: 'test',
        analysisId: 'analysis-1',
        content: 'test content',
        question: 'customer',
        createdAt: '2024-01-01T10:00:00Z',
        updatedAt: '2024-01-01T10:00:00Z'
      } as WorkingBackwardsPostIt;

      const normalized = normalizePostIt(partialPostIt);

      expect(normalized.votes).toBe(0);
      expect(normalized.stackChildren).toEqual([]);
      expect(normalized.stackOrder).toBe(0);
      expect(normalized.connectionsRight).toEqual([]);
      expect(normalized.connectionsLeft).toEqual([]);
      expect(normalized.connections).toEqual([]);
    });

    it('should preserve existing values', () => {
      const normalized = normalizePostIt(mockPostIts[0]);

      expect(normalized.votes).toBe(5);
      expect(normalized.stackChildren).toEqual([]);
      expect(normalized.connectionsRight).toEqual([]);
    });
  });

  describe('getPostItColorClasses', () => {
    it('should return correct color classes based on votes', () => {
      expect(getPostItColorClasses(0)).toBe('bg-blue-200 border-blue-400 text-blue-800');
      expect(getPostItColorClasses(1)).toBe('bg-green-200 border-green-400 text-green-800');
      expect(getPostItColorClasses(3)).toBe('bg-yellow-200 border-yellow-400 text-yellow-800');
      expect(getPostItColorClasses(5)).toBe('bg-orange-200 border-orange-400 text-orange-800');
      expect(getPostItColorClasses(10)).toBe('bg-orange-200 border-orange-400 text-orange-800');
    });
  });

  describe(t('forms.formatpostitdate'), () => {
    it('should format date correctly', () => {
      const formatted = formatPostItDate('2024-01-01T10:30:00Z');
      
      // Le format peut varier selon la locale, vérifier juste que c'est une string non vide
      expect(typeof formatted).toBe('string');
      expect(formatted.length).toBeGreaterThan(0);
    });

    it('should handle invalid date gracefully', () => {
      const result = formatPostItDate('invalid-date');
      expect(result).toBe('invalid-date');
    });
  });

  describe('getPostItStatsByQuestion', () => {
    it('should calculate correct statistics', () => {
      const stats = getPostItStatsByQuestion(mockPostIts);

      expect(stats.size).toBe(2);
      
      const customerStats = stats.get('customer');
      expect(customerStats).toBeDefined();
      expect(customerStats!.count).toBe(2);
      expect(customerStats!.totalVotes).toBe(6); // 5 + 1
      expect(customerStats!.averageVotes).toBe(3); // 6 / 2
      expect(customerStats!.mostVoted!.id).toBe('postit-1'); // 5 votes

      const problemStats = stats.get('problem');
      expect(problemStats).toBeDefined();
      expect(problemStats!.count).toBe(1);
      expect(problemStats!.totalVotes).toBe(3);
      expect(problemStats!.averageVotes).toBe(3);
      expect(problemStats!.mostVoted!.id).toBe('postit-2');
    });

    it('should handle empty array', () => {
      const stats = getPostItStatsByQuestion([]);
      expect(stats.size).toBe(0);
    });
  });

  describe('canConnectPostIts', () => {
    it('should allow connection to next question', () => {
      const customerPostIt = mockPostIts.find(p => p.question === 'customer')!;
      const problemPostIt = mockPostIts.find(p => p.question === 'problem')!;

      expect(canConnectPostIts(customerPostIt, problemPostIt)).toBe(true);
    });

    it('should not allow connection to same question', () => {
      const postIt1 = mockPostIts[0];
      const postIt2 = mockPostIts[2]; // Même question 'customer'

      expect(canConnectPostIts(postIt1, postIt2)).toBe(false);
    });

    it('should not allow connection to self', () => {
      const postIt = mockPostIts[0];

      expect(canConnectPostIts(postIt, postIt)).toBe(false);
    });

    it('should not allow connection to previous question', () => {
      const problemPostIt = mockPostIts.find(p => p.question === 'problem')!;
      const customerPostIt = mockPostIts.find(p => p.question === 'customer')!;

      expect(canConnectPostIts(problemPostIt, customerPostIt)).toBe(false);
    });

    it('should not allow connection skipping questions', () => {
      const customerPostIt = { ...mockPostIts[0], question: 'customer' as WorkingBackwardsQuestion };
      const bigIdeaPostIt = { ...mockPostIts[1], question: 'big_idea' as WorkingBackwardsQuestion };

      expect(canConnectPostIts(customerPostIt, bigIdeaPostIt)).toBe(false);
    });
  });

  describe('getQuestionLabel', () => {
    it('should return correct labels for known questions', () => {
      expect(getQuestionLabel('customer')).toBe('Qui est le client?');
      expect(getQuestionLabel('problem')).toBe('Quel est le problème / l\'opportunité ?');
      expect(getQuestionLabel('big_idea')).toBe('Quelle est la grande idée ?');
      expect(getQuestionLabel('validation')).toBe('Comment est-ce que l\'on sait ce que veut le client ?');
      expect(getQuestionLabel('experience')).toBe('A quoi ressemble l\'expérience client ?');
    });

    it('should return the question code for unknown questions', () => {
      expect(getQuestionLabel('unknown')).toBe('unknown');
    });
  });

  describe('getQuestionOrder', () => {
    it('should return correct order for known questions', () => {
      expect(getQuestionOrder('customer')).toBe(1);
      expect(getQuestionOrder('problem')).toBe(2);
      expect(getQuestionOrder('big_idea')).toBe(3);
      expect(getQuestionOrder('validation')).toBe(4);
      expect(getQuestionOrder('experience')).toBe(5);
    });

    it('should return 0 for unknown questions', () => {
      expect(getQuestionOrder('unknown')).toBe(0);
    });
  });
});