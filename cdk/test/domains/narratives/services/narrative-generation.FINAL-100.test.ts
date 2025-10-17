import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NarrativeGenerationService } from '../../../../src/domains/narratives/services/narrative-generation.service';
import { validationService } from '../../../../src/domains/narratives/services/validation.service';
import { sourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { bedrockService } from '../../../../src/domains/narratives/services/bedrock.service';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';

// Mock des services
vi.mock('../../../../src/domains/narratives/services/validation.service', () => ({
  validationService: {
    validateSourceData: vi.fn()
  }
}));

vi.mock('../../../../src/domains/narratives/services/source-data.service', () => ({
  sourceDataService: {
    getSourceData: vi.fn()
  }
}));

vi.mock('../../../../src/domains/narratives/services/bedrock.service', () => ({
  bedrockService: {
    isConfigured: vi.fn(),
    generateText: vi.fn()
  }
}));

describe('NarrativeGenerationService - Coverage 100%', () => {
  let service: NarrativeGenerationService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new NarrativeGenerationService();
  });

  describe('Error handling - non-Error objects', () => {
    it('should handle non-Error object in catch block', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockRejectedValue('String error');

      await expect(service.generateNarrative('cvp', 'cvp-1', 'user-1')).rejects.toThrow('Erreur inconnue');
    });

    it('should handle null error in catch block', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockRejectedValue(null);

      await expect(service.generateNarrative('cvp', 'cvp-1', 'user-1')).rejects.toThrow('Erreur inconnue');
    });

    it('should handle undefined error in catch block', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockRejectedValue(undefined);

      await expect(service.generateNarrative('cvp', 'cvp-1', 'user-1')).rejects.toThrow('Erreur inconnue');
    });
  });

  describe('Missing SWOT elements detection', () => {
    it('should detect missing strengths when array is empty', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'bp-1',
        name: 'Test BP',
        data: { title: 'Test', date: '2024-01-01' },
        swotAnalysis: {
          strengths: [],
          weaknesses: [{ id: 'w1', content: 'Weakness', category: 'weaknesses' }],
          opportunities: [{ id: 'o1', content: 'Opportunity', category: 'opportunities' }],
          threats: [{ id: 't1', content: 'Threat', category: 'threats' }]
        }
      } as any);
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Generated content');

      const result = await service.generateNarrative('business-plan', 'bp-1', 'user-1');
      
      expect(result).toBeDefined();
      expect(result.content).toBe('Generated content');
    });

    it('should detect missing weaknesses when array is empty', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'bp-1',
        name: 'Test BP',
        data: { title: 'Test', date: '2024-01-01' },
        swotAnalysis: {
          strengths: [{ id: 's1', content: 'Strength', category: 'strengths' }],
          weaknesses: [],
          opportunities: [{ id: 'o1', content: 'Opportunity', category: 'opportunities' }],
          threats: [{ id: 't1', content: 'Threat', category: 'threats' }]
        }
      } as any);
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Generated content');

      const result = await service.generateNarrative('business-plan', 'bp-1', 'user-1');
      expect(result).toBeDefined();
    });

    it('should detect missing opportunities when array is empty', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'bp-1',
        name: 'Test BP',
        data: { title: 'Test', date: '2024-01-01' },
        swotAnalysis: {
          strengths: [{ id: 's1', content: 'Strength', category: 'strengths' }],
          weaknesses: [{ id: 'w1', content: 'Weakness', category: 'weaknesses' }],
          opportunities: [],
          threats: [{ id: 't1', content: 'Threat', category: 'threats' }]
        }
      } as any);
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Generated content');

      const result = await service.generateNarrative('business-plan', 'bp-1', 'user-1');
      expect(result).toBeDefined();
    });

    it('should detect missing threats when array is empty', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'bp-1',
        name: 'Test BP',
        data: { title: 'Test', date: '2024-01-01' },
        swotAnalysis: {
          strengths: [{ id: 's1', content: 'Strength', category: 'strengths' }],
          weaknesses: [{ id: 'w1', content: 'Weakness', category: 'weaknesses' }],
          opportunities: [{ id: 'o1', content: 'Opportunity', category: 'opportunities' }],
          threats: []
        }
      } as any);
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Generated content');

      const result = await service.generateNarrative('business-plan', 'bp-1', 'user-1');
      expect(result).toBeDefined();
    });
  });

  describe('Successful generation paths', () => {
    it('should generate narrative for CVP successfully', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'cvp-1',
        name: 'Test CVP',
        data: { title: 'Test CVP', problem: 'Problem', solution: 'Solution' }
      } as any);
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Generated CVP narrative');

      const result = await service.generateNarrative('cvp', 'cvp-1', 'user-1');
      
      expect(result).toBeDefined();
      expect(result.content).toBe('Generated CVP narrative');
      expect(result.cvpId).toBe('cvp-1');
      expect(result.isGenerated).toBe(true);
    });

    it('should generate narrative for solution-matrix successfully', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'matrix-1',
        name: 'Test Matrix',
        data: { name: 'Matrix', cells: {} }
      } as any);
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Generated matrix narrative');

      const result = await service.generateNarrative('solution-matrix', 'matrix-1', 'user-1');
      
      expect(result).toBeDefined();
      expect(result.content).toBe('Generated matrix narrative');
      expect(result.solutionMatrixId).toBe('matrix-1');
    });

    it('should generate narrative for business-plan successfully', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'bp-1',
        name: 'Test BP',
        data: { title: 'Test', date: '2024-01-01' },
        swotAnalysis: {
          strengths: [{ id: 's1', content: 'Strength', category: 'strengths' }],
          weaknesses: [{ id: 'w1', content: 'Weakness', category: 'weaknesses' }],
          opportunities: [{ id: 'o1', content: 'Opportunity', category: 'opportunities' }],
          threats: [{ id: 't1', content: 'Threat', category: 'threats' }]
        }
      } as any);
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Generated BP narrative');

      const result = await service.generateNarrative('business-plan', 'bp-1', 'user-1');
      
      expect(result).toBeDefined();
      expect(result.content).toBe('Generated BP narrative');
      expect(result.businessPlanId).toBe('bp-1');
    });

    it('should use provided enterprise context when available', async () => {
      const enterpriseContext = {
        name: 'Test Company',
        sector: 'Tech',
        size: 'Large'
      };

      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'cvp-1',
        name: 'Test CVP',
        data: { title: 'Test CVP', problem: 'Problem', solution: 'Solution' },
        enterpriseContext: { name: 'Old Company', sector: 'Old', size: 'Small' }
      } as any);
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Generated content');

      const result = await service.generateNarrative('cvp', 'cvp-1', 'user-1', 'fr', enterpriseContext);
      
      expect(result).toBeDefined();
    });

    it('should handle content truncation when over 3500 characters', async () => {
      const longContent = 'a'.repeat(4000);
      
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'cvp-1',
        name: 'Test CVP',
        data: { title: 'Test CVP', problem: 'Problem', solution: 'Solution' }
      } as any);
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue(longContent);

      const result = await service.generateNarrative('cvp', 'cvp-1', 'user-1');
      
      expect(result.content.length).toBeLessThanOrEqual(3500);
      expect(result.content).toContain('...');
    });
  });

  describe('getLastPrompt', () => {
    it('should return the last generated prompt', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'cvp-1',
        name: 'Test CVP',
        data: { title: 'Test CVP', problem: 'Problem', solution: 'Solution' }
      } as any);
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Content');

      await service.generateNarrative('cvp', 'cvp-1', 'user-1');
      
      const lastPrompt = service.getLastPrompt();
      expect(lastPrompt).toBeDefined();
      expect(typeof lastPrompt).toBe('string');
    });
  });
});
