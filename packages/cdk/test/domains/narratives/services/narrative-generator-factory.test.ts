import { NarrativeGeneratorFactory } from '../../../../src/domains/narratives/services/narrative-generator-factory';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';
import { BusinessPlanGenerator } from '../../../../src/domains/narratives/services/generators/business-plan-generator';
import { CVPGenerator } from '../../../../src/domains/narratives/services/generators/cvp-generator';
import { beforeEach, describe, expect, it, test } from 'vitest';


describe('NarrativeGeneratorFactory', () => {
  beforeEach(() => {
    // Clear cache before each test
    NarrativeGeneratorFactory.clearCache();
  });

  describe('getGenerator', () => {
    it('should return BusinessPlanGenerator for BUSINESS_PLAN type', () => {
      const generator = NarrativeGeneratorFactory.getGenerator(SourceType.BUSINESS_PLAN);
      expect(generator).toBeInstanceOf(BusinessPlanGenerator);
    });

    it('should return CVPGenerator for CVP type', () => {
      const generator = NarrativeGeneratorFactory.getGenerator(SourceType.CVP);
      expect(generator).toBeInstanceOf(CVPGenerator);
    });

    it('should return BusinessPlanGenerator for SOLUTION_MATRIX type (same as BUSINESS_PLAN)', () => {
      const generator = NarrativeGeneratorFactory.getGenerator(SourceType.SOLUTION_MATRIX);
      expect(generator).toBeInstanceOf(BusinessPlanGenerator);
    });

    it('should throw error for unsupported source type', () => {
      expect(() => {
        NarrativeGeneratorFactory.getGenerator('UNSUPPORTED' as SourceType);
      }).toThrow('Type de source non supporte');
    });

    it('should cache generators and return same instance', () => {
      const generator1 = NarrativeGeneratorFactory.getGenerator(SourceType.CVP);
      const generator2 = NarrativeGeneratorFactory.getGenerator(SourceType.CVP);
      
      expect(generator1).toBe(generator2);
    });

    it('should return different instances for different types', () => {
      const cvpGenerator = NarrativeGeneratorFactory.getGenerator(SourceType.CVP);
      const businessPlanGenerator = NarrativeGeneratorFactory.getGenerator(SourceType.BUSINESS_PLAN);
      
      expect(cvpGenerator).not.toBe(businessPlanGenerator);
      expect(cvpGenerator).toBeInstanceOf(CVPGenerator);
      expect(businessPlanGenerator).toBeInstanceOf(BusinessPlanGenerator);
    });

    it('should return BusinessPlanGenerator instances for both BUSINESS_PLAN and SOLUTION_MATRIX', () => {
      const businessPlanGenerator = NarrativeGeneratorFactory.getGenerator(SourceType.BUSINESS_PLAN);
      const solutionMatrixGenerator = NarrativeGeneratorFactory.getGenerator(SourceType.SOLUTION_MATRIX);
      
      // Les deux doivent être des instances de BusinessPlanGenerator
      expect(businessPlanGenerator).toBeInstanceOf(BusinessPlanGenerator);
      expect(solutionMatrixGenerator).toBeInstanceOf(BusinessPlanGenerator);
      
      // Ils peuvent être des instances différentes (cache par type)
      // mais utilisent la même classe de générateur
    });
  });

  describe('clearCache', () => {
    it('should clear the cache and create new instances', () => {
      const generator1 = NarrativeGeneratorFactory.getGenerator(SourceType.CVP);
      
      NarrativeGeneratorFactory.clearCache();
      
      const generator2 = NarrativeGeneratorFactory.getGenerator(SourceType.CVP);
      
      expect(generator1).not.toBe(generator2);
      expect(generator2).toBeInstanceOf(CVPGenerator);
    });
  });
});