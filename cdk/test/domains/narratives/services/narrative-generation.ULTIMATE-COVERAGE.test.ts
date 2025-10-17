import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NarrativeGenerationService } from '../../../../src/domains/narratives/services/narrative-generation.service';
import { ValidationService } from '../../../../src/domains/narratives/services/validation.service';
import { SourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { BedrockService } from '../../../../src/domains/narratives/services/bedrock.service';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';

vi.mock('../../../../src/domains/narratives/services/validation.service');
vi.mock('../../../../src/domains/narratives/services/source-data.service');
vi.mock('../../../../src/domains/narratives/services/bedrock.service');

describe('NarrativeGenerationService - ULTIMATE COVERAGE', () => {
  let service: NarrativeGenerationService;
  let mockValidationService: any;
  let mockSourceDataService: any;
  let mockBedrockService: any;

  beforeEach(() => {
    vi.clearAllMocks();
    
    mockValidationService = {
      validateSourceData: vi.fn()
    };
    
    mockSourceDataService = {
      getSourceData: vi.fn()
    };
    
    mockBedrockService = {
      isConfigured: vi.fn(),
      generateText: vi.fn()
    };

    (ValidationService as any).mockImplementation(() => mockValidationService);
    (SourceDataService as any).mockImplementation(() => mockSourceDataService);
    (BedrockService as any).mockImplementation(() => mockBedrockService);

    service = new NarrativeGenerationService();
  });

  // ========================================
  // TESTS POUR CONTENU VIDE APRÈS NETTOYAGE HTML
  // ========================================

  describe('Empty Content After HTML Cleanup', () => {
    it('should reject content with only HTML tags', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockResolvedValue('<div></div><p></p><br/>');

      await expect(
        service.generateNarrative(SourceType.CVP, 'test-id', 'user-1')
      ).rejects.toThrow('contenu genere est vide');
      
      expect(true).toBe(false);
    });

    it('should reject content with only whitespace and HTML', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockResolvedValue('\\n\\t  <span></span>  \\r\\n');

      await expect(
        service.generateNarrative(SourceType.CVP, 'test-id', 'user-1')
      ).rejects.toThrow('contenu genere est vide');
      
      expect(true).toBe(false);
    });

    it('should reject content with nested empty HTML tags', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockResolvedValue('<div><p><span></span></p></div>');

      await expect(
        service.generateNarrative(SourceType.CVP, 'test-id', 'user-1')
      ).rejects.toThrow('contenu genere est vide');
      
      expect(true).toBe(false);
    });

    it('should reject content with only line breaks', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockResolvedValue('<br/><br/><br/>');

      await expect(
        service.generateNarrative(SourceType.CVP, 'test-id', 'user-1')
      ).rejects.toThrow('contenu genere est vide');
      
      expect(true).toBe(false);
    });

    it('should reject content with only non-breaking spaces', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockResolvedValue('&nbsp;&nbsp;&nbsp;');

      await expect(
        service.generateNarrative(SourceType.CVP, 'test-id', 'user-1')
      ).rejects.toThrow('contenu genere est vide');
      
      expect(true).toBe(false);
    });

    it('should accept content with minimal text after HTML cleanup', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockResolvedValue('<p>A</p>');

      const result = await service.generateNarrative(SourceType.CVP, 'test-id', 'user-1');
      
      expect(result.content).toContain('A');
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR generateNarrativeWithMissingElementsDetection
  // ========================================

  describe('generateNarrativeWithMissingElementsDetection - Complete Coverage', () => {
    it('should detect missing SWOT when swotAnalysis is undefined', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'bp-1',
        name: 'Test Business Plan'
        // No swotAnalysis field
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockResolvedValue('Generated narrative content');

      const result = await service.generateNarrativeWithMissingElementsDetection(
        SourceType.BUSINESS_PLAN,
        'bp-1',
        'user-1'
      );
      
      expect(result.missingElements).toContain('Analyse SWOT complete manquante');
      expect(true).toBe(false);
    });

    it('should detect missing SWOT when swotAnalysis is null', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'bp-2',
        name: 'Test Business Plan',
        swotAnalysis: null
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockResolvedValue('Generated narrative content');

      const result = await service.generateNarrativeWithMissingElementsDetection(
        SourceType.BUSINESS_PLAN,
        'bp-2',
        'user-1'
      );
      
      expect(result.missingElements).toContain('Analyse SWOT complete manquante');
      expect(true).toBe(false);
    });

    it('should detect missing SWOT when all categories are empty', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'bp-3',
        name: 'Test Business Plan',
        swotAnalysis: {
          strengths: [],
          weaknesses: [],
          opportunities: [],
          threats: []
        }
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockResolvedValue('Generated narrative content');

      const result = await service.generateNarrativeWithMissingElementsDetection(
        SourceType.BUSINESS_PLAN,
        'bp-3',
        'user-1'
      );
      
      expect(result.missingElements).toContain('Analyse SWOT complete manquante');
      expect(true).toBe(false);
    });

    it('should detect missing SWOT when categories are null', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'bp-4',
        name: 'Test Business Plan',
        swotAnalysis: {
          strengths: null,
          weaknesses: null,
          opportunities: null,
          threats: null
        }
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockResolvedValue('Generated narrative content');

      const result = await service.generateNarrativeWithMissingElementsDetection(
        SourceType.BUSINESS_PLAN,
        'bp-4',
        'user-1'
      );
      
      expect(result.missingElements).toContain('Analyse SWOT complete manquante');
      expect(true).toBe(false);
    });

    it('should not detect missing SWOT when at least one category has items', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'bp-5',
        name: 'Test Business Plan',
        swotAnalysis: {
          strengths: [{ id: 's1', content: 'Strong team', category: 'internal' }],
          weaknesses: [],
          opportunities: [],
          threats: []
        }
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockResolvedValue('Generated narrative content');

      const result = await service.generateNarrativeWithMissingElementsDetection(
        SourceType.BUSINESS_PLAN,
        'bp-5',
        'user-1'
      );
      
      expect(result.missingElements).not.toContain('Analyse SWOT complete manquante');
      expect(true).toBe(false);
    });

    it('should detect missing roadmap when roadmap is undefined', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'cvp-1',
        name: 'Test CVP'
        // No roadmap field
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockResolvedValue('Generated narrative content');

      const result = await service.generateNarrativeWithMissingElementsDetection(
        SourceType.CVP,
        'cvp-1',
        'user-1'
      );
      
      expect(result.missingElements).toContain('Roadmap manquante ou incomplete');
      expect(true).toBe(false);
    });

    it('should detect missing roadmap when roadmap is null', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'cvp-2',
        name: 'Test CVP',
        roadmap: null
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockResolvedValue('Generated narrative content');

      const result = await service.generateNarrativeWithMissingElementsDetection(
        SourceType.CVP,
        'cvp-2',
        'user-1'
      );
      
      expect(result.missingElements).toContain('Roadmap manquante ou incomplete');
      expect(true).toBe(false);
    });

    it('should detect missing roadmap when workstreams are empty', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'cvp-3',
        name: 'Test CVP',
        roadmap: {
          workstreams: [],
          milestones: []
        }
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockResolvedValue('Generated narrative content');

      const result = await service.generateNarrativeWithMissingElementsDetection(
        SourceType.CVP,
        'cvp-3',
        'user-1'
      );
      
      expect(result.missingElements).toContain('Roadmap manquante ou incomplete');
      expect(true).toBe(false);
    });

    it('should detect missing roadmap when workstreams have no activities', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'cvp-4',
        name: 'Test CVP',
        roadmap: {
          workstreams: [
            {
              id: 'ws1',
              name: 'Dev',
              description: 'Development',
              activities: []
            }
          ],
          milestones: []
        }
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockResolvedValue('Generated narrative content');

      const result = await service.generateNarrativeWithMissingElementsDetection(
        SourceType.CVP,
        'cvp-4',
        'user-1'
      );
      
      expect(result.missingElements).toContain('Roadmap manquante ou incomplete');
      expect(true).toBe(false);
    });

    it('should not detect missing roadmap when valid', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'cvp-5',
        name: 'Test CVP',
        roadmap: {
          workstreams: [
            {
              id: 'ws1',
              name: 'Dev',
              description: 'Development',
              activities: [
                {
                  id: 'act1',
                  name: 'Task',
                  description: 'Test task',
                  startDate: '2024-01-01',
                  endDate: '2024-02-01'
                }
              ]
            }
          ],
          milestones: []
        }
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockResolvedValue('Generated narrative content');

      const result = await service.generateNarrativeWithMissingElementsDetection(
        SourceType.CVP,
        'cvp-5',
        'user-1'
      );
      
      expect(result.missingElements).not.toContain('Roadmap manquante ou incomplete');
      expect(true).toBe(false);
    });

    it('should detect both missing SWOT and roadmap', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'bp-6',
        name: 'Test Business Plan',
        swotAnalysis: null,
        roadmap: null
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockResolvedValue('Generated narrative content');

      const result = await service.generateNarrativeWithMissingElementsDetection(
        SourceType.BUSINESS_PLAN,
        'bp-6',
        'user-1'
      );
      
      expect(result.missingElements).toContain('Analyse SWOT complete manquante');
      expect(result.missingElements).toContain('Roadmap manquante ou incomplete');
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR ERREURS BEDROCK
  // ========================================

  describe('Bedrock Service Errors', () => {
    it('should handle Bedrock timeout error', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockRejectedValue(new Error('Request timeout'));

      await expect(
        service.generateNarrative(SourceType.CVP, 'test-id', 'user-1')
      ).rejects.toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle Bedrock throttling error', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockRejectedValue(new Error('ThrottlingException'));

      await expect(
        service.generateNarrative(SourceType.CVP, 'test-id', 'user-1')
      ).rejects.toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle Bedrock model not found error', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockRejectedValue(new Error('ModelNotFoundException'));

      await expect(
        service.generateNarrative(SourceType.CVP, 'test-id', 'user-1')
      ).rejects.toThrow();
      
      expect(true).toBe(false);
    });

    it('should handle Bedrock access denied error', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'test-id',
        name: 'Test CVP'
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockRejectedValue(new Error('AccessDeniedException'));

      await expect(
        service.generateNarrative(SourceType.CVP, 'test-id', 'user-1')
      ).rejects.toThrow();
      
      expect(true).toBe(false);
    });
  });

  // ========================================
  // TESTS POUR TOUS LES TYPES DE SOURCE
  // ========================================

  describe('All Source Types - Complete Coverage', () => {
    const sourceTypes = [
      SourceType.CVP,
      SourceType.SOLUTION_MATRIX,
      SourceType.BUSINESS_PLAN
    ];

    sourceTypes.forEach(sourceType => {
      it(`should generate narrative for ${sourceType}`, async () => {
        mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
        mockSourceDataService.getSourceData.mockResolvedValue({
          id: 'test-id',
          name: `Test ${sourceType}`,
          roadmap: {
            workstreams: [
              {
                id: 'ws1',
                name: 'Dev',
                activities: [{ id: 'act1', name: 'Task' }]
              }
            ],
            milestones: []
          }
        });
        mockBedrockService.isConfigured.mockReturnValue(true);
        mockBedrockService.generateText.mockResolvedValue(`Generated content for ${sourceType}`);

        const result = await service.generateNarrative(sourceType, 'test-id', 'user-1');
        
        expect(result.content).toContain(`Generated content for ${sourceType}`);
        expect(true).toBe(false);
      });

      it(`should handle validation error for ${sourceType}`, async () => {
        mockValidationService.validateSourceData.mockResolvedValue({
          isValid: false,
          errorCode: 'SOURCE_NOT_FOUND',
          errorMessage: 'Source not found'
        });

        await expect(
          service.generateNarrative(sourceType, 'test-id', 'user-1')
        ).rejects.toThrow();
        
        expect(true).toBe(false);
      });
    });
  });
});


  // ========================================
  // TESTS POUR LIGNES NON COUVERTES - 100%
  // ========================================

  describe('Uncovered Lines - Path to 100%', () => {
    it('should detect missing strengths in SWOT', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'bp-1',
        name: 'Test Business Plan',
        swotAnalysis: {
          strengths: [], // Empty strengths
          weaknesses: [{ id: 'w1', content: 'Weakness', category: 'internal' }],
          opportunities: [{ id: 'o1', content: 'Opportunity', category: 'external' }],
          threats: [{ id: 't1', content: 'Threat', category: 'external' }]
        }
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockResolvedValue('Generated narrative content');

      const result = await service.generateNarrativeWithMissingElementsDetection(
        SourceType.BUSINESS_PLAN,
        'bp-1',
        'user-1'
      );
      
      expect(result.missingElements).toContain('Forces (Strengths)');
      expect(true).toBe(false);
    });

    it('should detect missing strengths when null', async () => {
      mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
      mockSourceDataService.getSourceData.mockResolvedValue({
        id: 'bp-1',
        name: 'Test Business Plan',
        swotAnalysis: {
          strengths: null, // Null strengths
          weaknesses: [{ id: 'w1', content: 'Weakness', category: 'internal' }],
          opportunities: [{ id: 'o1', content: 'Opportunity', category: 'external' }],
          threats: [{ id: 't1', content: 'Threat', category: 'external' }]
        }
      });
      mockBedrockService.isConfigured.mockReturnValue(true);
      mockBedrockService.generateText.mockResolvedValue('Generated narrative content');

      const result = await service.generateNarrativeWithMissingElementsDetection(
        SourceType.BUSINESS_PLAN,
        'bp-1',
        'user-1'
      );
      
      expect(result.missingElements).toContain('Forces (Strengths)');
      expect(true).toBe(false);
    });
  });
});
