import { WorkingBackwardsConnectionValidationService } from '../../../../src/domains/cvp/services/working-backwards-connection-validation.service';
import { describe, expect, it, test, vi } from 'vitest';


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
});