import { WorkingBackwardsConnectionValidationService } from '../../../../src/domains/cvp/services/working-backwards-connection-validation.service';
import { WorkingBackwardsPostIt, WorkingBackwardsQuestion } from '../../../../src/shared/types/index';

describe('WorkingBackwardsConnectionValidationService', () => {
  const createPostIt = (id: string, question: WorkingBackwardsQuestion): WorkingBackwardsPostIt => ({
    id,
    analysisId: 'test-analysis',
    question,
    content: `Content for ${question}`,
    position: { x: 0, y: 0 },
    votes: 0,
    connections: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });

  describe('validateConnection', () => {
    it('should allow customer → problem connection', () => {
      const customerPostIt = createPostIt('1', 'customer');
      const problemPostIt = createPostIt('2', 'problem');

      const result = WorkingBackwardsConnectionValidationService.validateConnection(customerPostIt, problemPostIt);

      expect(result.valid).toBe(true);
      expect(result.reason).toBeUndefined();
    });

    it('should allow problem → big_idea connection', () => {
      const problemPostIt = createPostIt('1', 'problem');
      const bigIdeaPostIt = createPostIt('2', 'big_idea');

      const result = WorkingBackwardsConnectionValidationService.validateConnection(problemPostIt, bigIdeaPostIt);

      expect(result.valid).toBe(true);
      expect(result.reason).toBeUndefined();
    });

    it('should reject self-connection', () => {
      const postIt = createPostIt('1', 'customer');

      const result = WorkingBackwardsConnectionValidationService.validateConnection(postIt, postIt);

      expect(result.valid).toBe(false);
      expect(result.reason).toContain('ne peut pas se connecter à lui-même');
    });

    it('should reject connections from experience or validation', () => {
      const experiencePostIt = createPostIt('1', 'experience');
      const validationPostIt = createPostIt('2', 'validation');

      const result = WorkingBackwardsConnectionValidationService.validateConnection(experiencePostIt, validationPostIt);

      expect(result.valid).toBe(false);
      expect(result.reason).toContain('Connexion non autorisée');
    });

    it('should reject backward connections', () => {
      const problemPostIt = createPostIt('1', 'problem');
      const customerPostIt = createPostIt('2', 'customer');

      const result = WorkingBackwardsConnectionValidationService.validateConnection(problemPostIt, customerPostIt);

      expect(result.valid).toBe(false);
      expect(result.reason).toContain('Connexion non autorisée');
    });

    it('should reject skip connections', () => {
      const customerPostIt = createPostIt('1', 'customer');
      const bigIdeaPostIt = createPostIt('2', 'big_idea');

      const result = WorkingBackwardsConnectionValidationService.validateConnection(customerPostIt, bigIdeaPostIt);

      expect(result.valid).toBe(false);
      expect(result.reason).toContain('Connexion non autorisée');
    });
  });

  describe('getValidTargets', () => {
    it('should return problem for customer post-it', () => {
      const customerPostIt = createPostIt('1', 'customer');

      const targets = WorkingBackwardsConnectionValidationService.getValidTargets(customerPostIt);

      expect(targets).toEqual(['problem']);
    });

    it('should return big_idea for problem post-it', () => {
      const problemPostIt = createPostIt('1', 'problem');

      const targets = WorkingBackwardsConnectionValidationService.getValidTargets(problemPostIt);

      expect(targets).toEqual(['big_idea']);
    });

    it('should return validation for big_idea post-it', () => {
      const bigIdeaPostIt = createPostIt('1', 'big_idea');

      const targets = WorkingBackwardsConnectionValidationService.getValidTargets(bigIdeaPostIt);

      expect(targets).toEqual(['validation']);
    });

    it('should return empty array for experience post-it', () => {
      const experiencePostIt = createPostIt('1', 'experience');

      const targets = WorkingBackwardsConnectionValidationService.getValidTargets(experiencePostIt);

      expect(targets).toEqual([]);
    });

    it('should return experience for validation post-it', () => {
      const validationPostIt = createPostIt('1', 'validation');

      const targets = WorkingBackwardsConnectionValidationService.getValidTargets(validationPostIt);

      expect(targets).toEqual(['experience']);
    });

    it('should return empty array for last question (experience)', () => {
      const experiencePostIt = createPostIt('1', 'experience');

      const targets = WorkingBackwardsConnectionValidationService.getValidTargets(experiencePostIt);

      expect(targets).toEqual([]);
    });
  });
});