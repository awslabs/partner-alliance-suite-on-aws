import { WorkingBackwardsConnectionValidationService } from '../../../../src/domains/cvp/services/working-backwards-connection-validation.service';
import type { WorkingBackwardsPostIt } from '../../../../src/shared/types/index';
import { describe, expect, it, test, vi } from 'vitest';


describe('WorkingBackwardsConnectionValidationService - Enhanced Coverage', () => {
    
    // Helper function to create mock post-its
    const createMockPostIt = (
        id: string, 
        question: string, 
        content: string = 'Test content',
        connectionsRight: string[] = [],
        connectionsLeft: string[] = []
    ): WorkingBackwardsPostIt => ({
        id,
        analysisId: 'test-analysis',
        question: question as any,
        content,
        position: { x: 100, y: 100 },
        votes: 0,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        connectionsRight,
        connectionsLeft
    });

    describe('extractConnectionsFromPostIts', () => {
        it('should extract valid connections', () => {
            const postIts = [
                createMockPostIt('customer-1', 'customer', 'Customer', ['problem-1']),
                createMockPostIt('problem-1', 'problem', 'Problem', ['big-idea-1']),
                createMockPostIt('big-idea-1', 'big_idea', 'Big Idea')
            ];

            const connections = WorkingBackwardsConnectionValidationService.extractConnectionsFromPostIts(postIts);
            
            expect(connections).toHaveLength(2);
            expect(connections[0]).toEqual({
                sourceId: 'customer-1',
                targetId: 'problem-1',
                sourceQuestion: 'customer',
                targetQuestion: 'problem',
                valid: true
            });
        });

        it('should handle missing target post-its', () => {
            const consoleSpy = vi.spyOn(console, 'warn').mockImplementation();
            
            const postIts = [
                createMockPostIt('customer-1', 'customer', 'Customer', ['missing-target'])
            ];

            const connections = WorkingBackwardsConnectionValidationService.extractConnectionsFromPostIts(postIts);
            
            expect(connections).toHaveLength(0);
            expect(consoleSpy).toHaveBeenCalledWith('Post-it cible non trouvé: missing-target');
            
            consoleSpy.mockRestore();
        });

        it('should mark invalid connections', () => {
            const postIts = [
                createMockPostIt('customer-1', 'customer', 'Customer', ['big-idea-1']),
                createMockPostIt('big-idea-1', 'big_idea', 'Big Idea')
            ];

            const connections = WorkingBackwardsConnectionValidationService.extractConnectionsFromPostIts(postIts);
            
            expect(connections).toHaveLength(1);
            expect(connections[0].valid).toBe(false);
        });
    });

    describe('filterValidConnections', () => {
        it('should filter out invalid connections', () => {
            const postIts = [
                createMockPostIt('customer-1', 'customer', 'Customer', ['problem-1', 'big-idea-1'], []),
                createMockPostIt('problem-1', 'problem', 'Problem', [], ['customer-1']),
                createMockPostIt('big-idea-1', 'big_idea', 'Big Idea', [], ['customer-1'])
            ];

            const filtered = WorkingBackwardsConnectionValidationService.filterValidConnections(postIts);
            
            expect(filtered[0].connectionsRight).toEqual(['problem-1']); // Only valid connection kept
            expect(filtered[1].connectionsLeft).toEqual(['customer-1']);
            expect(filtered[2].connectionsLeft).toEqual([]); // Invalid connection removed
        });

        it('should handle post-its without connections', () => {
            const postIts = [
                createMockPostIt('customer-1', 'customer', 'Customer')
            ];

            const filtered = WorkingBackwardsConnectionValidationService.filterValidConnections(postIts);
            
            expect(filtered[0].connectionsRight).toEqual([]);
            expect(filtered[0].connectionsLeft).toEqual([]);
        });
    });

    describe('getQuestionIndex', () => {
        it('should return correct indices', () => {
            expect(WorkingBackwardsConnectionValidationService.getQuestionIndex('customer')).toBe(0);
            expect(WorkingBackwardsConnectionValidationService.getQuestionIndex('problem')).toBe(1);
            expect(WorkingBackwardsConnectionValidationService.getQuestionIndex('big_idea')).toBe(2);
            expect(WorkingBackwardsConnectionValidationService.getQuestionIndex('validation')).toBe(3);
            expect(WorkingBackwardsConnectionValidationService.getQuestionIndex('experience')).toBe(4);
        });

        it('should return -1 for unknown questions', () => {
            expect(WorkingBackwardsConnectionValidationService.getQuestionIndex('unknown')).toBe(-1);
        });
    });

    describe('getNextQuestion', () => {
        it('should return next questions in sequence', () => {
            expect(WorkingBackwardsConnectionValidationService.getNextQuestion('customer')).toBe('problem');
            expect(WorkingBackwardsConnectionValidationService.getNextQuestion('problem')).toBe('big_idea');
            expect(WorkingBackwardsConnectionValidationService.getNextQuestion('big_idea')).toBe('validation');
            expect(WorkingBackwardsConnectionValidationService.getNextQuestion('validation')).toBe('experience');
        });

        it('should return null for last question', () => {
            expect(WorkingBackwardsConnectionValidationService.getNextQuestion('experience')).toBeNull();
        });

        it('should return null for unknown questions', () => {
            expect(WorkingBackwardsConnectionValidationService.getNextQuestion('unknown')).toBeNull();
        });
    });

    describe('getPreviousQuestion', () => {
        it('should return previous questions in sequence', () => {
            expect(WorkingBackwardsConnectionValidationService.getPreviousQuestion('problem')).toBe('customer');
            expect(WorkingBackwardsConnectionValidationService.getPreviousQuestion('big_idea')).toBe('problem');
            expect(WorkingBackwardsConnectionValidationService.getPreviousQuestion('validation')).toBe('big_idea');
            expect(WorkingBackwardsConnectionValidationService.getPreviousQuestion('experience')).toBe('validation');
        });

        it('should return null for first question', () => {
            expect(WorkingBackwardsConnectionValidationService.getPreviousQuestion('customer')).toBeNull();
        });

        it('should return null for unknown questions', () => {
            expect(WorkingBackwardsConnectionValidationService.getPreviousQuestion('unknown')).toBeNull();
        });
    });

    describe('getConnectionStats', () => {
        it('should calculate correct statistics', () => {
            const postIts = [
                createMockPostIt('customer-1', 'customer', 'Customer', ['problem-1', 'big-idea-1']),
                createMockPostIt('problem-1', 'problem', 'Problem', ['big-idea-1']),
                createMockPostIt('big-idea-1', 'big_idea', 'Big Idea')
            ];

            const stats = WorkingBackwardsConnectionValidationService.getConnectionStats(postIts);
            
            expect(stats.totalConnections).toBe(3);
            expect(stats.validConnections).toBe(2); // customer->problem and problem->big_idea
            expect(stats.invalidConnections).toBe(1); // customer->big_idea
            expect(stats.validationRate).toBe(66.66666666666666);
            expect(stats.connectionsByQuestion).toEqual({
                'customer → problem': 1,
                'customer → big_idea': 1,
                'problem → big_idea': 1
            });
        });

        it('should handle empty post-its array', () => {
            const stats = WorkingBackwardsConnectionValidationService.getConnectionStats([]);
            
            expect(stats.totalConnections).toBe(0);
            expect(stats.validConnections).toBe(0);
            expect(stats.invalidConnections).toBe(0);
            expect(stats.validationRate).toBe(0);
            expect(stats.connectionsByQuestion).toEqual({});
        });

        it('should handle post-its without connections', () => {
            const postIts = [
                createMockPostIt('customer-1', 'customer'),
                createMockPostIt('problem-1', 'problem')
            ];

            const stats = WorkingBackwardsConnectionValidationService.getConnectionStats(postIts);
            
            expect(stats.totalConnections).toBe(0);
            expect(stats.validationRate).toBe(0);
        });
    });
});