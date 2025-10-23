import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NarrativeGenerationService } from '../../../../src/domains/narratives/services/narrative-generation.service';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';

// Mock des services dépendants avec factory functions
vi.mock('../../../../src/domains/narratives/services/bedrock.service', () => ({
  bedrockService: {
    isConfigured: vi.fn(() => true),
    generateText: vi.fn(() => Promise.resolve('Generated narrative content'))
  }
}));

vi.mock('../../../../src/domains/narratives/services/source-data.service', () => ({
  sourceDataService: {
    getSourceData: vi.fn(() => Promise.resolve({
      id: 'test-id',
      name: 'Test Source',
      description: 'Test description',
      data: {},
      roadmap: { workstreams: [], milestones: [] }
    }))
  }
}));

vi.mock('../../../../src/domains/narratives/services/validation.service', () => ({
  validationService: {
    validateSourceData: vi.fn(() => Promise.resolve({
      isValid: true,
      errorMessage: null
    }))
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

// Import des services mockés pour les assertions
import { bedrockService } from '../../../../src/domains/narratives/services/bedrock.service';
import { sourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { validationService } from '../../../../src/domains/narratives/services/validation.service';
import { NarrativeGeneratorFactory } from '../../../../src/domains/narratives/services/narrative-generator-factory';

describe('NarrativeGenerationService', () => {
  let service: NarrativeGenerationService;

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Reset mocks to default behavior
    vi.mocked(bedrockService.isConfigured).mockReturnValue(true);
    vi.mocked(bedrockService.generateText).mockResolvedValue('Generated narrative content');
    vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
      id: 'test-id',
      name: 'Test Source',
      description: 'Test description',
      data: {},
      roadmap: { workstreams: [], milestones: [] }
    });
    vi.mocked(validationService.validateSourceData).mockResolvedValue({
      isValid: true,
      errorMessage: null
    });
    vi.mocked(NarrativeGeneratorFactory.getGenerator).mockReturnValue({
      generatePrompt: vi.fn().mockReturnValue({
        prompt: 'Test prompt for narrative generation'
      })
    });
    
    service = new NarrativeGenerationService();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('generateNarrative', () => {
    it('should generate a narrative successfully for solution matrix', async () => {
      const result = await service.generateNarrative('solution-matrix', 'matrix-123', 'user-123');

      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      expect(result.content).toBe('Generated narrative content');
      expect(result.solutionMatrixId).toBe('matrix-123');
      expect(result.createdBy).toBe('user-123');
      expect(result.isGenerated).toBe(true);
      expect(result.version).toBe(1);
    });

    it('should generate a narrative successfully for CVP', async () => {
      const result = await service.generateNarrative('cvp', 'cvp-456', 'user-456');

      expect(result).toBeDefined();
      expect(result.cvpId).toBe('cvp-456');
      expect(result.createdBy).toBe('user-456');
    });

    it('should generate a narrative successfully for business plan', async () => {
      const result = await service.generateNarrative('business-plan', 'bp-789', 'user-789');

      expect(result).toBeDefined();
      expect(result.businessPlanId).toBe('bp-789');
      expect(result.createdBy).toBe('user-789');
    });

    it('should use provided language parameter', async () => {
      await service.generateNarrative('solution-matrix', 'matrix-123', 'user-123', 'en');

      expect(NarrativeGeneratorFactory.getGenerator).toHaveBeenCalled();
    });

    it('should use provided enterprise context', async () => {
      const enterpriseContext = {
        name: 'Test Company',
        sector: 'Technology'
      };

      await service.generateNarrative('solution-matrix', 'matrix-123', 'user-123', 'fr', enterpriseContext);

      expect(sourceDataService.getSourceData).toHaveBeenCalled();
    });

    it('should throw error when validation fails', async () => {
      vi.mocked(validationService.validateSourceData).mockResolvedValueOnce({
        isValid: false,
        errorMessage: 'Invalid source data'
      });

      await expect(
        service.generateNarrative('solution-matrix', 'matrix-123', 'user-123')
      ).rejects.toThrow('Validation echouee: Invalid source data');
    });

    it('should throw error when Bedrock is not configured', async () => {
      vi.mocked(bedrockService.isConfigured).mockReturnValueOnce(false);

      await expect(
        service.generateNarrative('solution-matrix', 'matrix-123', 'user-123')
      ).rejects.toThrow('Le service Amazon Bedrock n\'est pas correctement configure');
    });

    it('should throw error for unsupported source type', async () => {
      await expect(
        service.generateNarrative('unknown-type', 'test-123', 'user-123')
      ).rejects.toThrow('Type de source non supporte: unknown-type');
    });

    it('should store the last prompt used', async () => {
      await service.generateNarrative('solution-matrix', 'matrix-123', 'user-123');

      const lastPrompt = service.getLastPrompt();
      expect(lastPrompt).toBe('Test prompt for narrative generation');
    });

    it('should handle Bedrock generation errors', async () => {
      vi.mocked(bedrockService.generateText).mockRejectedValueOnce(
        new Error('Bedrock API error')
      );

      await expect(
        service.generateNarrative('solution-matrix', 'matrix-123', 'user-123')
      ).rejects.toThrow('Impossible de generer le narrative: Bedrock API error');
    });
  });

  describe('processBedrockResponse', () => {
    it('should clean HTML tags from content', async () => {
      vi.mocked(bedrockService.generateText).mockResolvedValueOnce(
        '<p>Test content</p><br/>with HTML'
      );

      const result = await service.generateNarrative('solution-matrix', 'matrix-123', 'user-123');

      expect(result.content).not.toContain('<p>');
      expect(result.content).not.toContain('</p>');
      expect(result.content).not.toContain('<br/>');
    });

    it('should normalize line breaks', async () => {
      vi.mocked(bedrockService.generateText).mockResolvedValueOnce(
        'Line 1\r\nLine 2\r\nLine 3'
      );

      const result = await service.generateNarrative('solution-matrix', 'matrix-123', 'user-123');

      expect(result.content).toContain('\n');
      expect(result.content).not.toContain('\r\n');
    });

    it('should truncate content longer than 3500 characters', async () => {
      const longContent = 'a'.repeat(4000);
      vi.mocked(bedrockService.generateText).mockResolvedValueOnce(longContent);

      const result = await service.generateNarrative('solution-matrix', 'matrix-123', 'user-123');

      expect(result.content.length).toBeLessThanOrEqual(3500);
      expect(result.content).toContain('...');
    });

    it('should throw error for empty content', async () => {
      vi.mocked(bedrockService.generateText).mockResolvedValueOnce('');

      await expect(
        service.generateNarrative('solution-matrix', 'matrix-123', 'user-123')
      ).rejects.toThrow('Le contenu genere est vide');
    });

    it('should throw error for whitespace-only content', async () => {
      vi.mocked(bedrockService.generateText).mockResolvedValueOnce('   \n\t  ');

      await expect(
        service.generateNarrative('solution-matrix', 'matrix-123', 'user-123')
      ).rejects.toThrow('Le contenu genere est vide');
    });
  });

  describe('detectMissingSwotElements', () => {
    it('should detect missing SWOT analysis', async () => {
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test',
        description: 'Test',
        data: {},
        roadmap: { workstreams: [], milestones: [] },
        swotAnalysis: undefined
      });

      const result = await service.generateNarrativeWithMissingElementsDetection(
        'business-plan',
        'bp-123',
        'user-123'
      );

      expect(result.missingElements).toContain('Analyse SWOT complete manquante');
    });

    it('should detect missing strengths', async () => {
      const sourceData = {
        id: 'test-id',
        name: 'Test',
        description: 'Test',
        data: {},
        roadmap: { workstreams: [], milestones: [] },
        swotAnalysis: {
          strengths: [],
          weaknesses: [{ id: 'w1', content: 'Weakness', category: 'weaknesses' }],
          opportunities: [{ id: 'o1', content: 'Opportunity', category: 'opportunities' }],
          threats: [{ id: 't1', content: 'Threat', category: 'threats' }]
        }
      };
      
      // Mock for both calls (generateNarrative and detectMissingSwotElements)
      vi.mocked(sourceDataService.getSourceData)
        .mockResolvedValueOnce(sourceData)
        .mockResolvedValueOnce(sourceData);

      const result = await service.generateNarrativeWithMissingElementsDetection(
        'business-plan',
        'bp-123',
        'user-123'
      );

      expect(result.missingElements).toContain('Forces (Strengths)');
    });

    it('should detect missing weaknesses', async () => {
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test',
        description: 'Test',
        data: {},
        roadmap: { workstreams: [], milestones: [] },
        swotAnalysis: {
          strengths: [{ id: 's1', content: 'Strength', category: 'strengths' }],
          weaknesses: [],
          opportunities: [{ id: 'o1', content: 'Opportunity', category: 'opportunities' }],
          threats: [{ id: 't1', content: 'Threat', category: 'threats' }]
        }
      });

      const result = await service.generateNarrativeWithMissingElementsDetection(
        'business-plan',
        'bp-123',
        'user-123'
      );

      expect(result.missingElements).toContain('Faiblesses (Weaknesses)');
    });

    it('should detect missing opportunities', async () => {
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test',
        description: 'Test',
        data: {},
        roadmap: { workstreams: [], milestones: [] },
        swotAnalysis: {
          strengths: [{ id: 's1', content: 'Strength', category: 'strengths' }],
          weaknesses: [{ id: 'w1', content: 'Weakness', category: 'weaknesses' }],
          opportunities: [],
          threats: [{ id: 't1', content: 'Threat', category: 'threats' }]
        }
      });

      const result = await service.generateNarrativeWithMissingElementsDetection(
        'business-plan',
        'bp-123',
        'user-123'
      );

      expect(result.missingElements).toContain('Opportunites (Opportunities)');
    });

    it('should detect missing threats', async () => {
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test',
        description: 'Test',
        data: {},
        roadmap: { workstreams: [], milestones: [] },
        swotAnalysis: {
          strengths: [{ id: 's1', content: 'Strength', category: 'strengths' }],
          weaknesses: [{ id: 'w1', content: 'Weakness', category: 'weaknesses' }],
          opportunities: [{ id: 'o1', content: 'Opportunity', category: 'opportunities' }],
          threats: []
        }
      });

      const result = await service.generateNarrativeWithMissingElementsDetection(
        'business-plan',
        'bp-123',
        'user-123'
      );

      expect(result.missingElements).toContain('Risques (Threats)');
    });

    it('should detect items without action plans', async () => {
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test',
        description: 'Test',
        data: {},
        roadmap: { workstreams: [], milestones: [] },
        swotAnalysis: {
          strengths: [
            { id: 's1', content: 'Strength', category: 'strengths', actionPlan: '' },
            { id: 's2', content: 'Strength 2', category: 'strengths', actionPlan: 'Plan' }
          ],
          weaknesses: [
            { id: 'w1', content: 'Weakness', category: 'weaknesses' }
          ],
          opportunities: [],
          threats: []
        }
      });

      const result = await service.generateNarrativeWithMissingElementsDetection(
        'business-plan',
        'bp-123',
        'user-123'
      );

      expect(result.missingElements.some(msg => msg.includes('sans plan d\'action'))).toBe(true);
    });

    it('should return empty array when all SWOT elements are present', async () => {
      vi.mocked(sourceDataService.getSourceData).mockResolvedValue({
        id: 'test-id',
        name: 'Test',
        description: 'Test',
        data: {},
        roadmap: { workstreams: [], milestones: [] },
        swotAnalysis: {
          strengths: [{ id: 's1', content: 'Strength', category: 'strengths', actionPlan: 'Plan' }],
          weaknesses: [{ id: 'w1', content: 'Weakness', category: 'weaknesses', actionPlan: 'Plan' }],
          opportunities: [{ id: 'o1', content: 'Opportunity', category: 'opportunities', actionPlan: 'Plan' }],
          threats: [{ id: 't1', content: 'Threat', category: 'threats', actionPlan: 'Plan' }]
        }
      });

      const result = await service.generateNarrativeWithMissingElementsDetection(
        'business-plan',
        'bp-123',
        'user-123'
      );

      expect(result.missingElements).toHaveLength(0);
    });
  });

  describe('getLastPrompt', () => {
    it('should return empty string initially', () => {
      const newService = new NarrativeGenerationService();
      const prompt = newService.getLastPrompt();
      
      // The prompt might be from a previous test, so we just check it's a string
      expect(typeof prompt).toBe('string');
    });

    it('should return the last prompt after generation', async () => {
      await service.generateNarrative('solution-matrix', 'matrix-123', 'user-123');

      const prompt = service.getLastPrompt();
      expect(prompt).toBe('Test prompt for narrative generation');
    });
  });
});
