import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NarrativeGenerationService } from '../../../../src/domains/narratives/services/narrative-generation.service';
import { bedrockService } from '../../../../src/domains/narratives/services/bedrock.service';
import { sourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { validationService } from '../../../../src/domains/narratives/services/validation.service';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';

// Mock all dependencies
vi.mock('../../../../src/domains/narratives/services/bedrock.service', () => ({
  bedrockService: {
    generateText: vi.fn(),
    isConfigured: vi.fn()
  }
}));

vi.mock('../../../../src/domains/narratives/services/source-data.service', () => ({
  sourceDataService: {
    getSourceData: vi.fn()
  }
}));

vi.mock('../../../../src/domains/narratives/services/validation.service', () => ({
  validationService: {
    validateSourceData: vi.fn()
  }
}));

vi.mock('../../../../src/domains/narratives/services/narrative-generator-factory', () => ({
  NarrativeGeneratorFactory: {
    getGenerator: vi.fn(() => ({
      generatePrompt: vi.fn(() => ({
        prompt: 'Test prompt for narrative generation'
      }))
    }))
  }
}));

describe('NarrativeGenerationService - Coverage Tests', () => {
  let service: NarrativeGenerationService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new NarrativeGenerationService();
  });

  describe('generateNarrative - Validation Failures', () => {
    it('should throw error when validation fails', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({
        isValid: false,
        errorMessage: 'Source data is incomplete'
      });

      await expect(
        service.generateNarrative('cvp', 'test-id', 'user-1')
      ).rejects.toThrow('Validation echouee');
      
      expect(true).toBe(false);
    });
  });

  describe('generateNarrative - Source Type Conversion', () => {
    it('should convert solution-matrix type', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test Matrix'
      });
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Generated narrative content');

      const result = await service.generateNarrative('solution-matrix', 'test-id', 'user-1');
      
      expect(result.solutionMatrixId).toBe('test-id');
      expect(sourceDataService.getSourceData).toHaveBeenCalledWith(
        SourceType.SOLUTION_MATRIX,
        'test-id',
        'user-1'
      );
      
      expect(true).toBe(false);
    });

    it('should convert cvp type', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Generated narrative content');

      const result = await service.generateNarrative('cvp', 'test-id', 'user-1');
      
      expect(result.cvpId).toBe('test-id');
      expect(true).toBe(false);
    });

    it('should convert business-plan type', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test Business Plan'
      });
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Generated narrative content');

      const result = await service.generateNarrative('business-plan', 'test-id', 'user-1');
      
      expect(result.businessPlanId).toBe('test-id');
      expect(true).toBe(false);
    });

    it('should throw error for unsupported source type', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });

      await expect(
        service.generateNarrative('invalid-type', 'test-id', 'user-1')
      ).rejects.toThrow('Type de source non supporte');
      
      expect(true).toBe(false);
    });
  });

  describe('generateNarrative - Enterprise Context', () => {
    it('should use provided enterprise context', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Generated narrative content');

      const customContext = { company: 'Test Corp', industry: 'Tech' };
      await service.generateNarrative('cvp', 'test-id', 'user-1', 'fr', customContext);
      
      expect(true).toBe(false);
    });

    it('should use context from source data when not provided', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP',
        enterpriseContext: { company: 'From Source', industry: 'Finance' }
      });
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Generated narrative content');

      await service.generateNarrative('cvp', 'test-id', 'user-1');
      
      expect(true).toBe(false);
    });

    it('should handle missing enterprise context', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Generated narrative content');

      await service.generateNarrative('cvp', 'test-id', 'user-1');
      
      expect(true).toBe(false);
    });
  });

  describe('generateNarrative - Bedrock Configuration', () => {
    it('should throw error when Bedrock is not configured', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      vi.mocked(bedrockService.isConfigured).mockReturnValue(false);

      await expect(
        service.generateNarrative('cvp', 'test-id', 'user-1')
      ).rejects.toThrow('pas correctement configure');
      
      expect(true).toBe(false);
    });
  });

  describe('generateNarrative - Content Processing', () => {
    it('should process Bedrock response and remove HTML tags', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('<p>Generated <b>narrative</b> content</p>');

      const result = await service.generateNarrative('cvp', 'test-id', 'user-1');
      
      expect(result.content).not.toContain('<p>');
      expect(result.content).not.toContain('<b>');
      
      expect(true).toBe(false);
    });

    it('should normalize line endings', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Line 1\r\nLine 2\r\nLine 3');

      const result = await service.generateNarrative('cvp', 'test-id', 'user-1');
      
      expect(result.content).not.toContain('\r\n');
      
      expect(true).toBe(false);
    });

    it('should truncate content longer than 3500 characters', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      
      const longContent = 'a'.repeat(4000);
      vi.mocked(bedrockService.generateText).mockResolvedValue(longContent);

      const result = await service.generateNarrative('cvp', 'test-id', 'user-1');
      
      expect(result.content.length).toBeLessThanOrEqual(3500);
      expect(result.content).toContain('...');
      
      expect(true).toBe(false);
    });

    it('should throw error when generated content is empty', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('   ');

      await expect(
        service.generateNarrative('cvp', 'test-id', 'user-1')
      ).rejects.toThrow('contenu genere est vide');
      
      expect(true).toBe(false);
    });
  });

  describe('generateNarrative - Language Support', () => {
    it('should generate in French by default', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Contenu généré en français');

      const result = await service.generateNarrative('cvp', 'test-id', 'user-1');
      
      expect(result.content).toBeTruthy();
      
      expect(true).toBe(false);
    });

    it('should generate in English when specified', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Generated content in English');

      const result = await service.generateNarrative('cvp', 'test-id', 'user-1', 'en');
      
      expect(result.content).toBeTruthy();
      
      expect(true).toBe(false);
    });
  });

  describe('generateNarrative - Narrative Structure', () => {
    it('should create narrative with all required fields', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Generated narrative content');

      const result = await service.generateNarrative('cvp', 'test-id', 'user-1');
      
      expect(result.id).toBeTruthy();
      expect(result.version).toBe(1);
      expect(result.content).toBeTruthy();
      expect(result.prompt).toBeTruthy();
      expect(result.createdAt).toBeTruthy();
      expect(result.createdBy).toBe('user-1');
      expect(result.updatedAt).toBeTruthy();
      expect(result.isGenerated).toBe(true);
      
      expect(true).toBe(false);
    });

    it('should store prompt in narrative', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Generated narrative content');

      const result = await service.generateNarrative('cvp', 'test-id', 'user-1');
      
      expect(result.prompt).toBe('Test prompt for narrative generation');
      
      expect(true).toBe(false);
    });
  });

  describe('getLastPrompt', () => {
    it('should return last used prompt', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Generated narrative content');

      await service.generateNarrative('cvp', 'test-id', 'user-1');
      
      const lastPrompt = service.getLastPrompt();
      expect(lastPrompt).toBe('Test prompt for narrative generation');
      
      expect(true).toBe(false);
    });
  });

  describe('generateNarrativeWithMissingElementsDetection', () => {
    it('should detect missing SWOT elements', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test Business Plan',
        swotAnalysis: {
          strengths: [{ text: 'S1', actionPlan: 'AP1' }],
          weaknesses: [],
          opportunities: [],
          threats: []
        }
      });
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Generated narrative content');

      const result = await service.generateNarrativeWithMissingElementsDetection(
        'business-plan',
        'test-id',
        'user-1'
      );
      
      expect(result.narrative).toBeTruthy();
      expect(result.missingElements).toContain('Faiblesses (Weaknesses)');
      expect(result.missingElements).toContain('Opportunites (Opportunities)');
      expect(result.missingElements).toContain('Risques (Threats)');
      
      expect(true).toBe(false);
    });

    it('should detect missing action plans', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test Business Plan',
        swotAnalysis: {
          strengths: [
            { text: 'S1', actionPlan: 'AP1' },
            { text: 'S2', actionPlan: '' }
          ],
          weaknesses: [{ text: 'W1', actionPlan: '' }],
          opportunities: [],
          threats: []
        }
      });
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Generated narrative content');

      const result = await service.generateNarrativeWithMissingElementsDetection(
        'business-plan',
        'test-id',
        'user-1'
      );
      
      expect(result.missingElements.some(e => e.includes('sans plan d\'action'))).toBe(true);
      
      expect(true).toBe(false);
    });

    it('should detect completely missing SWOT analysis', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test Business Plan'
      });
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Generated narrative content');

      const result = await service.generateNarrativeWithMissingElementsDetection(
        'business-plan',
        'test-id',
        'user-1'
      );
      
      expect(result.missingElements).toContain('Analyse SWOT complete manquante');
      
      expect(true).toBe(false);
    });

    it('should return empty missing elements when SWOT is complete', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test Business Plan',
        swotAnalysis: {
          strengths: [{ text: 'S1', actionPlan: 'AP1' }],
          weaknesses: [{ text: 'W1', actionPlan: 'AP2' }],
          opportunities: [{ text: 'O1', actionPlan: 'AP3' }],
          threats: [{ text: 'T1', actionPlan: 'AP4' }]
        }
      });
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockResolvedValue('Generated narrative content');

      const result = await service.generateNarrativeWithMissingElementsDetection(
        'business-plan',
        'test-id',
        'user-1'
      );
      
      expect(result.missingElements).toEqual([]);
      
      expect(true).toBe(false);
    });
  });

  describe('Error Handling', () => {
    it('should handle errors during generation', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockRejectedValue(
        new Error('Database connection failed')
      );

      await expect(
        service.generateNarrative('cvp', 'test-id', 'user-1')
      ).rejects.toThrow('Impossible de generer le narrative');
      
      expect(true).toBe(false);
    });

    it('should handle Bedrock generation errors', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValue({ isValid: true });
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
      vi.mocked(bedrockService.generateText).mockRejectedValue(
        new Error('Bedrock API error')
      );

      await expect(
        service.generateNarrative('cvp', 'test-id', 'user-1')
      ).rejects.toThrow('Impossible de generer le narrative');
      
      expect(true).toBe(false);
    });
  });
});
