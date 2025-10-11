
import { WorkingBackwardsConnectionValidationService } from '../../../../src/domains/cvp/services/working-backwards-connection-validation.service';
import type { WorkingBackwardsPostIt } from '../../../../src/shared/types/index';
import { describe, expect, it, test, vi } from 'vitest';


describe('WorkingBackwardsConnectionValidationService - Comprehensive Tests', () => {
    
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

    describe('isValidConnection', () => {
        it('should allow valid sequential connections', () => {
            expect(WorkingBackwardsConnectionValidationService.isValidConnection('customer', 'problem')).toBe(true);
            expect(WorkingBackwardsConnectionValidationService.isValidConnection('problem', 'big_idea')).toBe(true);
            expect(WorkingBackwardsConnectionValidationService.isValidConnection('big_idea', 'validation')).toBe(true);
            expect(WorkingBackwardsConnectionValidationService.isValidConnection('validation', 'experience')).toBe(true);
        });

        it('should reject invalid connections', () => {
            expect(WorkingBackwardsConnectionValidationService.isValidConnection('customer', 'big_idea')).toBe(false);
            expect(WorkingBackwardsConnectionValidationService.isValidConnection('problem', 'validation')).toBe(false);
            expect(WorkingBackwardsConnectionValidationService.isValidConnection('customer', 'experience')).toBe(false);
        });

        it('should reject backward connections', () => {
            expect(WorkingBackwardsConnectionValidationService.isValidConnection('problem', 'customer')).toBe(false);
            expect(WorkingBackwardsConnectionValidationService.isValidConnection('big_idea', 'problem')).toBe(false);
            expect(WorkingBackwardsConnectionValidationService.isValidConnection('validation', 'big_idea')).toBe(false);
        });

        it('should reject same question connections', () => {
            expect(WorkingBackwardsConnectionValidationService.isValidConnection('customer', 'customer')).toBe(false);
            expect(WorkingBackwardsConnectionValidationService.isValidConnection('problem', 'problem')).toBe(false);
        });

        it('should handle unknown questions', () => {
            const consoleSpy = vi.spyOn(console, 'warn').mockImplementation();
            
            expect(WorkingBackwardsConnectionValidationService.isValidConnection('unknown', 'problem')).toBe(false);
            expect(WorkingBackwardsConnectionValidationService.isValidConnection('customer', 'unknown')).toBe(false);
            
            expect(consoleSpy).toHaveBeenCalledWith('Question inconnue: source=unknown, target=problem');
            expect(consoleSpy).toHaveBeenCalledWith('Question inconnue: source=customer, target=unknown');
            
            consoleSpy.mockRestore();
        });
    });

    describe('validateConnection', () => {
        const customerPostIt = createMockPostIt('customer-1', 'customer');
        const problemPostIt = createMockPostIt('problem-1', 'problem');
        const bigIdeaPostIt = createMockPostIt('big-idea-1', 'big_idea');

        it('should validate valid connections', () => {
            const result = WorkingBackwardsConnectionValidationService.validateConnection(customerPostIt, problemPostIt);
            expect(result.valid).toBe(true);
            expect(result.reason).toBeUndefined();
        });

        it('should reject self-connections', () => {
            const result = WorkingBackwardsConnectionValidationService.validateConnection(customerPostIt, customerPostIt);
            expect(result.valid).toBe(false);
            expect(result.reason).toBe('Un post-it ne peut pas se connecter à lui-même');
        });

        it('should reject invalid connections with reason', () => {
            const result = WorkingBackwardsConnectionValidationService.validateConnection(customerPostIt, bigIdeaPostIt);
            expect(result.valid).toBe(false);
            expect(result.reason).toContain('Connexion non autorisée entre');
        });
    });

    describe('connectionExists', () => {
        const sourcePostIt = createMockPostIt('source-1', 'customer', 'Source', ['target-1']);
        const targetPostIt = createMockPostIt('target-1', 'problem', 'Target', [], ['source-1']);
        const unconnectedPostIt = createMockPostIt('unconnected-1', 'problem');

        it('should detect existing connection via connectionsRight', () => {
            const result = WorkingBackwardsConnectionValidationService.connectionExists(sourcePostIt, targetPostIt);
            expect(result).toBe(true);
        });

        it('should detect existing connection via connectionsLeft', () => {
            const sourceWithoutRight = createMockPostIt('source-1', 'customer'); // Use same ID as in targetPostIt.connectionsLeft
            const result = WorkingBackwardsConnectionValidationService.connectionExists(sourceWithoutRight, targetPostIt);
            expect(result).toBe(true);
        });

        it('should detect non-existing connection', () => {
            const result = WorkingBackwardsConnectionValidationService.connectionExists(sourcePostIt, unconnectedPostIt);
            expect(result).toBe(false);
        });

        it('should check external connections array', () => {
            const externalConnections = [{ sourceId: 'source-1', targetId: 'unconnected-1' }];
            const result = WorkingBackwardsConnectionValidationService.connectionExists(
                sourcePostIt, 
                unconnectedPostIt, 
                externalConnections
            );
            expect(result).toBe(true);
        });

        it('should handle empty external connections', () => {
            const result = WorkingBackwardsConnectionValidationService.connectionExists(
                sourcePostIt, 
                unconnectedPostIt, 
                []
            );
            expect(result).toBe(false);
        });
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
            expect(connections[1]).toEqual({
                sourceId: 'problem-1',
                targetId: 'big-idea-1',
                sourceQuestion: 'problem',
                targetQuestion: 'big_idea',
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

    describe('getQuestionLabel', () => {
        it('should return correct labels for all questions', () => {
            expect(WorkingBackwardsConnectionValidationService.getQuestionLabel('customer')).toBe('Qui est le client?');
            expect(WorkingBackwardsConnectionValidationService.getQuestionLabel('problem')).toBe('Quel est le problème / l\'opportunité ?');
            expect(WorkingBackwardsConnectionValidationService.getQuestionLabel('big_idea')).toBe('Quelle est la grande idée ?');
            expect(WorkingBackwardsConnectionValidationService.getQuestionLabel('validation')).toBe('Comment est-ce que l\'on sait ce que veut le client ?');
            expect(WorkingBackwardsConnectionValidationService.getQuestionLabel('experience')).toBe('A quoi ressemble l\'expérience client ?');
        });

        it('should return original string for unknown questions', () => {
            expect(WorkingBackwardsConnectionValidationService.getQuestionLabel('unknown')).toBe('unknown');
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

    describe('getValidTargets', () => {
        it('should return valid targets for each question', () => {
            const customerPostIt = createMockPostIt('customer-1', 'customer');
            const problemPostIt = createMockPostIt('problem-1', 'problem');
            const bigIdeaPostIt = createMockPostIt('big-idea-1', 'big_idea');
            const validationPostIt = createMockPostIt('validation-1', 'validation');
            const experiencePostIt = createMockPostIt('experience-1', 'experience');

            expect(WorkingBackwardsConnectionValidationService.getValidTargets(customerPostIt)).toEqual(['problem']);
            expect(WorkingBackwardsConnectionValidationService.getValidTargets(problemPostIt)).toEqual(['big_idea']);
            expect(WorkingBackwardsConnectionValidationService.getValidTargets(bigIdeaPostIt)).toEqual(['validation']);
            expect(WorkingBackwardsConnectionValidationService.getValidTargets(validationPostIt)).toEqual(['experience']);
            expect(WorkingBackwardsConnectionValidationService.getValidTargets(experiencePostIt)).toEqual([]);
        });

        it('should return empty array for unknown questions', () => {
            const unknownPostIt = createMockPostIt('unknown-1', 'unknown');
            expect(WorkingBackwardsConnectionValidationService.getValidTargets(unknownPostIt)).toEqual([]);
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