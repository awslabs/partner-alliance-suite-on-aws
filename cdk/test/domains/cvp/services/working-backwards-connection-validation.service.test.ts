import { WorkingBackwardsConnectionValidationService } from '../../../../src/domains/cvp/services/working-backwards-connection-validation.service';
import { describe, expect, it, vi } from 'vitest';


describe('WorkingBackwardsConnectionValidationService', () => {
  describe('isValidConnection', () => {
    it('should allow connection from customer to problem', () => {
      // Act
      const result = WorkingBackwardsConnectionValidationService.isValidConnection('customer', 'problem');

      // Assert
      expect(result).toBe(true);
    });

    it('should allow connection from problem to big_idea', () => {
      // Act
      const result = WorkingBackwardsConnectionValidationService.isValidConnection('problem', 'big_idea');

      // Assert
      expect(result).toBe(true);
    });

    it('should allow connection from big_idea to validation', () => {
      // Act
      const result = WorkingBackwardsConnectionValidationService.isValidConnection('big_idea', 'validation');

      // Assert
      expect(result).toBe(true);
    });

    it('should allow connection from validation to experience', () => {
      // Act
      const result = WorkingBackwardsConnectionValidationService.isValidConnection('validation', 'experience');

      // Assert
      expect(result).toBe(true);
    });

    it('should reject connection to unknown source question', () => {
      // Arrange
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation();

      // Act
      const result = WorkingBackwardsConnectionValidationService.isValidConnection('unknown', 'problem');

      // Assert
      expect(result).toBe(false);
      expect(consoleSpy).toHaveBeenCalledWith('Question inconnue: source=unknown, target=problem');

      consoleSpy.mockRestore();
    });

    it('should reject connection to unknown target question', () => {
      // Arrange
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation();

      // Act
      const result = WorkingBackwardsConnectionValidationService.isValidConnection('customer', 'unknown');

      // Assert
      expect(result).toBe(false);
      expect(consoleSpy).toHaveBeenCalledWith('Question inconnue: source=customer, target=unknown');

      consoleSpy.mockRestore();
    });

    it('should reject connection to same question', () => {
      // Act
      const result = WorkingBackwardsConnectionValidationService.isValidConnection('customer', 'customer');

      // Assert
      expect(result).toBe(false);
    });

    it('should reject backward connections', () => {
      // Act
      const result = WorkingBackwardsConnectionValidationService.isValidConnection('problem', 'customer');

      // Assert
      expect(result).toBe(false);
    });

    it('should reject skipping questions', () => {
      // Act
      const result = WorkingBackwardsConnectionValidationService.isValidConnection('customer', 'big_idea');

      // Assert
      expect(result).toBe(false);
    });

    it('should handle empty string questions', () => {
      // Arrange
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation();

      // Act
      const result = WorkingBackwardsConnectionValidationService.isValidConnection('', 'problem');

      // Assert
      expect(result).toBe(false);
      expect(consoleSpy).toHaveBeenCalledWith('Question inconnue: source=, target=problem');

      consoleSpy.mockRestore();
    });

    it('should handle null questions', () => {
      // Arrange
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation();

      // Act
      const result = WorkingBackwardsConnectionValidationService.isValidConnection(null as any, 'problem');

      // Assert
      expect(result).toBe(false);
      expect(consoleSpy).toHaveBeenCalledWith('Question inconnue: source=null, target=problem');

      consoleSpy.mockRestore();
    });

    it('should handle undefined questions', () => {
      // Arrange
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation();

      // Act
      const result = WorkingBackwardsConnectionValidationService.isValidConnection('customer', undefined as any);

      // Assert
      expect(result).toBe(false);
      expect(consoleSpy).toHaveBeenCalledWith('Question inconnue: source=customer, target=undefined');

      consoleSpy.mockRestore();
    });
  });

  describe('edge cases', () => {
    it('should handle case sensitivity', () => {
      // Act
      const result = WorkingBackwardsConnectionValidationService.isValidConnection('Customer', 'Problem');

      // Assert
      expect(result).toBe(false); // Should be case sensitive
    });

    it('should handle whitespace in question names', () => {
      // Arrange
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation();

      // Act
      const result = WorkingBackwardsConnectionValidationService.isValidConnection(' customer ', 'problem');

      // Assert
      expect(result).toBe(false);
      expect(consoleSpy).toHaveBeenCalledWith('Question inconnue: source= customer , target=problem');

      consoleSpy.mockRestore();
    });

    it('should handle all valid sequential connections', () => {
      // Arrange
      const validConnections = [
        ['customer', 'problem'],
        ['problem', 'big_idea'],
        ['big_idea', 'validation'],
        ['validation', 'experience']
      ];

      // Act & Assert
      validConnections.forEach(([source, target]) => {
        const result = WorkingBackwardsConnectionValidationService.isValidConnection(source, target);
        expect(result).toBe(true);
      });
    });

    it('should reject all invalid connections', () => {
      // Arrange
      const invalidConnections = [
        ['customer', 'big_idea'],
        ['customer', 'validation'],
        ['customer', 'experience'],
        ['problem', 'validation'],
        ['problem', 'experience'],
        ['big_idea', 'experience'],
        ['experience', 'validation'],
        ['validation', 'big_idea'],
        ['big_idea', 'problem'],
        ['problem', 'customer']
      ];

      // Act & Assert
      invalidConnections.forEach(([source, target]) => {
        const result = WorkingBackwardsConnectionValidationService.isValidConnection(source, target);
        expect(result).toBe(false);
      });
    });
  });

  describe('validateConnection', () => {
    it('should reject connection to same post-it', () => {
      // Arrange
      const postIt: any = { id: 'post1', question: 'customer' };

      // Act
      const result = WorkingBackwardsConnectionValidationService.validateConnection(postIt, postIt);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('Un post-it ne peut pas se connecter à lui-même');
    });

    it('should accept valid connection', () => {
      // Arrange
      const source: any = { id: 'post1', question: 'customer' };
      const target: any = { id: 'post2', question: 'problem' };

      // Act
      const result = WorkingBackwardsConnectionValidationService.validateConnection(source, target);

      // Assert
      expect(result.valid).toBe(true);
      expect(result.reason).toBeUndefined();
    });

    it('should reject invalid connection with reason', () => {
      // Arrange
      const source: any = { id: 'post1', question: 'customer' };
      const target: any = { id: 'post2', question: 'big_idea' };

      // Act
      const result = WorkingBackwardsConnectionValidationService.validateConnection(source, target);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.reason).toContain('Connexion non autorisée');
    });
  });

  describe('connectionExists', () => {
    it('should detect connection in connectionsRight', () => {
      // Arrange
      const source: any = { id: 'post1', question: 'customer', connectionsRight: ['post2'] };
      const target: any = { id: 'post2', question: 'problem' };

      // Act
      const result = WorkingBackwardsConnectionValidationService.connectionExists(source, target);

      // Assert
      expect(result).toBe(true);
    });

    it('should detect connection in connectionsLeft', () => {
      // Arrange
      const source: any = { id: 'post1', question: 'customer' };
      const target: any = { id: 'post2', question: 'problem', connectionsLeft: ['post1'] };

      // Act
      const result = WorkingBackwardsConnectionValidationService.connectionExists(source, target);

      // Assert
      expect(result).toBe(true);
    });

    it('should detect connection in external connections', () => {
      // Arrange
      const source: any = { id: 'post1', question: 'customer' };
      const target: any = { id: 'post2', question: 'problem' };
      const existingConnections = [{ sourceId: 'post1', targetId: 'post2' }];

      // Act
      const result = WorkingBackwardsConnectionValidationService.connectionExists(source, target, existingConnections);

      // Assert
      expect(result).toBe(true);
    });

    it('should return false when connection does not exist', () => {
      // Arrange
      const source: any = { id: 'post1', question: 'customer' };
      const target: any = { id: 'post2', question: 'problem' };

      // Act
      const result = WorkingBackwardsConnectionValidationService.connectionExists(source, target);

      // Assert
      expect(result).toBe(false);
    });
  });

  describe('extractConnectionsFromPostIts', () => {
    it('should extract valid connections', () => {
      // Arrange
      const postIts: any[] = [
        { id: 'post1', question: 'customer', connectionsRight: ['post2'] },
        { id: 'post2', question: 'problem', connectionsLeft: ['post1'] }
      ];

      // Act
      const result = WorkingBackwardsConnectionValidationService.extractConnectionsFromPostIts(postIts);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        sourceId: 'post1',
        targetId: 'post2',
        sourceQuestion: 'customer',
        targetQuestion: 'problem',
        valid: true
      });
    });

    it('should mark invalid connections', () => {
      // Arrange
      const postIts: any[] = [
        { id: 'post1', question: 'customer', connectionsRight: ['post3'] },
        { id: 'post3', question: 'big_idea' }
      ];

      // Act
      const result = WorkingBackwardsConnectionValidationService.extractConnectionsFromPostIts(postIts);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].valid).toBe(false);
    });

    it('should handle missing target post-its', () => {
      // Arrange
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation();
      const postIts: any[] = [
        { id: 'post1', question: 'customer', connectionsRight: ['missing'] }
      ];

      // Act
      const result = WorkingBackwardsConnectionValidationService.extractConnectionsFromPostIts(postIts);

      // Assert
      expect(result).toHaveLength(0);
      expect(consoleSpy).toHaveBeenCalledWith('Post-it cible non trouvé: missing');
      consoleSpy.mockRestore();
    });
  });

  describe('filterValidConnections', () => {
    it('should keep only valid connections', () => {
      // Arrange
      const postIts: any[] = [
        { id: 'post1', question: 'customer', connectionsRight: ['post2', 'post3'] },
        { id: 'post2', question: 'problem' },
        { id: 'post3', question: 'big_idea' }
      ];

      // Act
      const result = WorkingBackwardsConnectionValidationService.filterValidConnections(postIts);

      // Assert
      expect(result[0].connectionsRight).toEqual(['post2']);
    });

    it('should filter connectionsLeft', () => {
      // Arrange
      const postIts: any[] = [
        { id: 'post1', question: 'customer' },
        { id: 'post2', question: 'problem', connectionsLeft: ['post1', 'post3'] },
        { id: 'post3', question: 'big_idea' }
      ];

      // Act
      const result = WorkingBackwardsConnectionValidationService.filterValidConnections(postIts);

      // Assert
      expect(result[1].connectionsLeft).toEqual(['post1']);
    });
  });

  describe('getQuestionLabel', () => {
    it('should return label for customer', () => {
      const result = WorkingBackwardsConnectionValidationService.getQuestionLabel('customer');
      expect(result).toBe('Qui est le client?');
    });

    it('should return label for problem', () => {
      const result = WorkingBackwardsConnectionValidationService.getQuestionLabel('problem');
      expect(result).toBe('Quel est le problème / l\'opportunité ?');
    });

    it('should return question code for unknown question', () => {
      const result = WorkingBackwardsConnectionValidationService.getQuestionLabel('unknown');
      expect(result).toBe('unknown');
    });
  });

  describe('getQuestionIndex', () => {
    it('should return correct index for customer', () => {
      const result = WorkingBackwardsConnectionValidationService.getQuestionIndex('customer');
      expect(result).toBe(0);
    });

    it('should return correct index for experience', () => {
      const result = WorkingBackwardsConnectionValidationService.getQuestionIndex('experience');
      expect(result).toBe(4);
    });

    it('should return -1 for unknown question', () => {
      const result = WorkingBackwardsConnectionValidationService.getQuestionIndex('unknown');
      expect(result).toBe(-1);
    });
  });

  describe('getNextQuestion', () => {
    it('should return next question', () => {
      const result = WorkingBackwardsConnectionValidationService.getNextQuestion('customer');
      expect(result).toBe('problem');
    });

    it('should return null for last question', () => {
      const result = WorkingBackwardsConnectionValidationService.getNextQuestion('experience');
      expect(result).toBeNull();
    });

    it('should return null for unknown question', () => {
      const result = WorkingBackwardsConnectionValidationService.getNextQuestion('unknown');
      expect(result).toBeNull();
    });
  });

  describe('getPreviousQuestion', () => {
    it('should return previous question', () => {
      const result = WorkingBackwardsConnectionValidationService.getPreviousQuestion('problem');
      expect(result).toBe('customer');
    });

    it('should return null for first question', () => {
      const result = WorkingBackwardsConnectionValidationService.getPreviousQuestion('customer');
      expect(result).toBeNull();
    });

    it('should return null for unknown question', () => {
      const result = WorkingBackwardsConnectionValidationService.getPreviousQuestion('unknown');
      expect(result).toBeNull();
    });
  });

  describe('getValidTargets', () => {
    it('should return next question as valid target', () => {
      const postIt: any = { id: 'post1', question: 'customer' };
      const result = WorkingBackwardsConnectionValidationService.getValidTargets(postIt);
      expect(result).toEqual(['problem']);
    });

    it('should return empty array for last question', () => {
      const postIt: any = { id: 'post1', question: 'experience' };
      const result = WorkingBackwardsConnectionValidationService.getValidTargets(postIt);
      expect(result).toEqual([]);
    });
  });

  describe('getConnectionStats', () => {
    it('should calculate connection statistics', () => {
      // Arrange
      const postIts: any[] = [
        { id: 'post1', question: 'customer', connectionsRight: ['post2', 'post3'] },
        { id: 'post2', question: 'problem' },
        { id: 'post3', question: 'big_idea' }
      ];

      // Act
      const result = WorkingBackwardsConnectionValidationService.getConnectionStats(postIts);

      // Assert
      expect(result.totalConnections).toBe(2);
      expect(result.validConnections).toBe(1);
      expect(result.invalidConnections).toBe(1);
      expect(result.validationRate).toBe(50);
    });

    it('should handle empty post-its', () => {
      const result = WorkingBackwardsConnectionValidationService.getConnectionStats([]);
      expect(result.totalConnections).toBe(0);
      expect(result.validationRate).toBe(0);
    });

    it('should group connections by question pairs', () => {
      // Arrange
      const postIts: any[] = [
        { id: 'post1', question: 'customer', connectionsRight: ['post2'] },
        { id: 'post2', question: 'problem', connectionsRight: ['post3'] },
        { id: 'post3', question: 'big_idea' }
      ];

      // Act
      const result = WorkingBackwardsConnectionValidationService.getConnectionStats(postIts);

      // Assert
      expect(result.connectionsByQuestion['customer → problem']).toBe(1);
      expect(result.connectionsByQuestion['problem → big_idea']).toBe(1);
    });
  });
});