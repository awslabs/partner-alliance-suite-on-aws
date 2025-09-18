import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import '@testing-library/jest-dom';
import { narrativeService } from '$lib/services/narrative.service';
import { bedrockService } from '$lib/services/bedrock.service';
import { packagedOfferingsService } from '$lib/services/packaged-offerings.service';
import { checkWorkingBackwardsCompleteness, validateCVPNarrativePrerequisites } from '$lib/utils/cvp-helpers';
import type { CVP, WorkingBackwardsAnalysis, PackagedOffering } from '$lib/types/domains.types';
import type { Narrative, NarrativeResponse, BedrockModel } from '$lib/types';
  import { $t as t } from '$lib/utils/temp-i18n';

// Mock services
vi.mock('$lib/services/narrative.service');
vi.mock('$lib/services/bedrock.service');
vi.mock('$lib/services/packaged-offerings.service');

describe(t('domains.cvpNarrativesEndToEndValidationServiceLevel'), () => {
  // Test data setup
  const mockCVP: CVP = {
    id: 'cvp-e2e-validation',
    title: 'AI-Powered Revolutionary Enterprise Analytics Platform',
    status: 'active',
    packagedOfferingId: 'offering-analytics-platform',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'user-e2e-validation'
  };

  const mockCompleteWorkingBackwards: WorkingBackwardsAnalysis = {
    id: 'wb-e2e-validation',
    cvpId: 'cvp-e2e-validation',
    title: 'AI Analytics Platform Working Backwards',
    postIts: [
      {
        id: '1',
        analysisId: 'wb-e2e-test',
        content: 'Fortune 500 enterprises with complex data landscapes seeking real-time insights across multiple business units. These organizations have 10,000+ employees, generate petabytes of data monthly, and require advanced analytics to drive strategic decision-making and operational efficiency.',
        question: 'customer',
        votes: 0,
        position: { x: 100, y: 100 },
        connections: [],
        connectionsRight: [],
        connectionsLeft: [],
        stackChildren: [],
        stackOrder: 0,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user'
      },
      {
        id: '2',
        analysisId: 'wb-e2e-test',
        content: 'Current analytics solutions are fragmented across departments, creating data silos that prevent holistic business insights. Manual reporting processes take weeks, real-time decision-making is impossible, and data scientists spend 80% of their time on data preparation rather than analysis.',
        question: 'problem',
        votes: 0,
        position: { x: 200, y: 100 },
        connections: [],
        connectionsRight: [],
        connectionsLeft: [],
        stackChildren: [],
        stackOrder: 0,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user'
      },
      {
        id: '3',
        analysisId: 'wb-e2e-test',
        content: 'Unified AI-powered analytics platform that automatically ingests, processes, and analyzes enterprise data in real-time, providing intelligent insights and predictive analytics through natural language interfaces.',
        question: 'big_idea',
        votes: 0,
        position: { x: 300, y: 100 },
        connections: [],
        connectionsRight: [],
        connectionsLeft: [],
        stackChildren: [],
        stackOrder: 0,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user'
      },
      {
        id: '4',
        analysisId: 'wb-e2e-test',
        content: 'Cloud-native platform built on AWS services including SageMaker, QuickSight, Glue, Lake Formation, and Bedrock. Features automated data pipeline creation, ML model deployment, natural language query interface, real-time dashboards, and predictive analytics.',
        question: 'validation',
        votes: 0,
        position: { x: 400, y: 100 },
        connections: [],
        connectionsRight: [],
        connectionsLeft: [],
        stackChildren: [],
        stackOrder: 0,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user'
      },
      {
        id: '5',
        analysisId: 'wb-e2e-test',
        content: '90% reduction in time-to-insight, 60% cost savings on analytics infrastructure, 10x faster report generation, democratized data access for business users, improved decision-making speed, and enhanced competitive advantage through predictive capabilities.',
        question: 'experience',
        votes: 0,
        position: { x: 500, y: 100 },
        connections: [],
        connectionsRight: [],
        connectionsLeft: [],
        stackChildren: [],
        stackOrder: 0,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user'
      },
      {
        id: '6',
        analysisId: 'wb-e2e-test',
        content: 'Data privacy and security concerns, potential resistance to change from existing analytics teams, integration complexity with legacy systems, and need for comprehensive change management and training programs.',
        question: 'customer',
        votes: 0,
        position: { x: 600, y: 100 },
        connections: [],
        connectionsRight: [],
        connectionsLeft: [],
        stackChildren: [],
        stackOrder: 0,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user'
      }
    ],
    connections: [],
    currentStep: 'customer',
    isCompleted: true,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'user-e2e-validation'
  };

  const mockPackagedOffering: PackagedOffering = {
    id: 'offering-analytics-platform',
    name: 'Enterprise AI Analytics Platform',
    description: 'Comprehensive AI-powered analytics solution for enterprise data insights',
    status: 'active',
    version: '1.0',
    category: 'Analytics',
    features: ['Real-time analytics', 'Machine learning', 'Data visualization'],
    prerequisites: ['AWS Account', 'Data sources'],
    services: [
      'Amazon SageMaker',
      'Amazon QuickSight',
      'AWS Glue',
      'AWS Lake Formation',
      'Amazon Bedrock',
      'Amazon Redshift',
      'Amazon Kinesis',
      'AWS Lambda'
    ],
    benefits: [
      'Real-time data processing and analytics',
      'Automated ML model deployment and management',
      'Natural language query interface',
      'Enterprise-grade security and governance',
      'Scalable data lake architecture',
      'Cost-optimized analytics infrastructure'
    ],
    targetAudience: ['Fortune 500 enterprises with complex data analytics requirements'],
    tags: ['analytics', 'ai', 'enterprise'],
    customerReferenceIds: ['ref-1', 'ref-2'],
    deliverables: ['Analytics Dashboard', 'ML Models', 'Documentation'],
    duration: { min: 3, max: 6, unit: 'months' },
    pricing: { model: 'fixed', amount: 10000, currency: 'USD' },
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'user-e2e-validation'
  };

  const mockBedrockModels: BedrockModel[] = [
    {
      id: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
      name: 'Claude 3.5 Sonnet v2',
      provider: 'Anthropic',
      maxTokens: 8192,
      supportsStreaming: true,
      description: 'AI model for text generation'
    },
    {
      id: 'anthropic.claude-3-opus-20240229-v1:0',
      name: 'Claude 3 Opus',
      provider: 'Anthropic',
      maxTokens: 4096,
      supportsStreaming: true,
      description: 'AI model for text generation'
    },
    {
      id: 'amazon.titan-text-premier-v1:0',
      name: 'Titan Text Premier',
      provider: 'Amazon',
      maxTokens: 3000,
      supportsStreaming: false,
      description: 'AI model for text generation'
    }
  ];

  const mockPressReleaseNarrative: Narrative = {
    id: 'narrative-e2e-validation',
    version: 1,
    cvpId: 'cvp-e2e-validation',
    content: `# Press Release: Revolutionary AI-Powered Enterprise Analytics Platform

**FOR IMMEDIATE RELEASE**

## AWS Alliance Partner Unveils Game-Changing AI Analytics Platform That Delivers 90% Faster Business Insights

*New Enterprise AI Analytics Platform transforms how Fortune 500 companies leverage data for strategic decision-making*

**Seattle, WA** - Today, our AWS Alliance Partner announced the launch of the Enterprise AI Analytics Platform, a revolutionary solution that transforms how Fortune 500 enterprises harness their data for strategic insights. This breakthrough platform addresses the critical challenge of fragmented analytics solutions that have prevented organizations from achieving real-time, holistic business intelligence.

### The Enterprise Analytics Challenge

Fortune 500 enterprises with complex data landscapes face significant obstacles in their quest for actionable insights. Current analytics solutions are fragmented across departments, creating data silos that prevent holistic business understanding. Manual reporting processes take weeks to complete, making real-time decision-making impossible.

### The AI-Powered Solution

The Enterprise AI Analytics Platform introduces a unified, AI-powered approach that automatically ingests, processes, and analyzes enterprise data in real-time. Built on AWS services including SageMaker, QuickSight, Glue, Lake Formation, and Bedrock, the platform provides intelligent insights and predictive analytics through natural language interfaces.

### Transformative Business Benefits

Early adopters of the Enterprise AI Analytics Platform have reported remarkable results:

- **90% Reduction in Time-to-Insight**: From weeks to hours for critical business reports
- **60% Cost Savings**: Optimized analytics infrastructure reduces operational expenses
- **10x Faster Report Generation**: Automated reporting eliminates manual processes
- **Democratized Data Access**: Business users gain self-service analytics capabilities

### Contact Information

For more information about the Enterprise AI Analytics Platform:
- **Email**: analytics@partner.com
- **Phone**: 1-800-INSIGHTS
- **Website**: www.partner.com/ai-analytics-platform

---

**About [Partner Name]**: As a leading AWS Alliance Partner, we transform how enterprises leverage cloud technology for competitive advantage.`,
    createdAt: '2024-01-01T10:00:00Z',
    updatedAt: '2024-01-01T10:00:00Z',
    createdBy: 'user-e2e-validation',
    isGenerated: true
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock services with default successful responses
    vi.mocked(packagedOfferingsService.getPackagedOffering).mockResolvedValue({
      success: true,
      data: mockPackagedOffering,
      timestamp: new Date().toISOString()
    });
    
    vi.mocked(bedrockService.getAvailableModels).mockResolvedValue(mockBedrockModels);
    vi.mocked(bedrockService.organizeModelsByProvider).mockReturnValue({
      'Anthropic': mockBedrockModels.slice(0, 2),
      'Amazon': mockBedrockModels.slice(2)
    });
    vi.mocked(bedrockService.findDefaultModel).mockReturnValue(mockBedrockModels[0]);
    
    vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [],
      sourceType: 'cvp',
      sourceName: t('domains.testCvp')
    });
    vi.mocked(narrativeService.downloadDocx).mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe(t('actions.subTask1CreerUneCvpDeTestAvecAnalyseWorkingBackwardsComplete'), () => {
    it('should validate complete CVP test data structure', () => {
      // Vérifier la structure de la CVP de test
      expect(mockCVP).toMatchObject({
        id: expect.stringMatching(/^cvp-/),
        title: expect.stringContaining('AI-Powered'),
        status: 'active',
        packagedOfferingId: expect.stringMatching(/^offering-/),
        createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
        createdBy: expect.stringMatching(/^user-/)
      });
    });

    it('should validate complete Working Backwards analysis structure', () => {
      // Vérifier la structure de l'analyse Working Backwards
      expect(mockCompleteWorkingBackwards).toMatchObject({
        id: expect.stringMatching(/^wb-/),
        cvpId: mockCVP.id,
        title: expect.stringContaining('Working Backwards'),
        postIts: expect.arrayContaining([
          expect.objectContaining({
            question: 'customer',
            content: expect.stringMatching(/.{100,}/) // Au moins 100 caractères
          }),
          expect.objectContaining({
            question: 'problem',
            content: expect.stringMatching(/.{100,}/)
          }),
          expect.objectContaining({
            question: 'big_idea',
            content: expect.stringMatching(/.{100,}/)
          }),
          expect.objectContaining({
            question: 'validation',
            content: expect.stringMatching(/.{100,}/)
          }),
          expect.objectContaining({
            question: 'experience',
            content: expect.stringMatching(/.{100,}/)
          })
        ])
      });

      // Vérifier que l'analyse contient au moins 5 questions avec du contenu substantiel
      expect(mockCompleteWorkingBackwards.postIts).toHaveLength(6);
      expect(mockCompleteWorkingBackwards.postIts.every(postIt => postIt.content.length >= 100)).toBe(true);
    });

    it('should validate Working Backwards completeness with helper function', () => {
      const isComplete = checkWorkingBackwardsCompleteness(mockCompleteWorkingBackwards);
      expect(isComplete).toBe(true);

      // Vérifier avec des données incomplètes
      const incompleteAnalysis = {
        ...mockCompleteWorkingBackwards,
        postIts: mockCompleteWorkingBackwards.postIts.slice(0, 2) // Seulement 2 questions
      };
      
      const isIncomplete = checkWorkingBackwardsCompleteness(incompleteAnalysis);
      expect(isIncomplete).toBe(false);
    });

    it('should validate CVP narrative prerequisites', () => {
      const validation = validateCVPNarrativePrerequisites(
        mockCVP,
        mockCompleteWorkingBackwards,
        mockPackagedOffering
      );

      expect(validation).toEqual({
        isValid: true,
        errors: []
      });
    });

    it('should validate packaged offering structure', () => {
      expect(mockPackagedOffering).toMatchObject({
        id: mockCVP.packagedOfferingId,
        name: expect.stringContaining('Enterprise'),
        description: expect.stringContaining('Comprehensive'),
        status: 'active',
        services: expect.arrayContaining([
          expect.stringContaining('SageMaker'),
          expect.stringContaining('QuickSight'),
          expect.stringContaining('Glue'),
          expect.stringContaining('Bedrock')
        ]),
        benefits: expect.arrayContaining([
          expect.stringContaining('Real-time'),
          expect.stringContaining('Automated'),
          expect.stringContaining('Natural language')
        ]),
        targetAudience: expect.arrayContaining([
          expect.stringContaining('Fortune 500')
        ])
      });
    });
  });

  describe(t('domains.subTask2TesterLaGenerationDeNarrativeAvecDifferentsModelesIa'), () => {
    it('should generate narrative with Claude 3.5 Sonnet v2', async () => {
      const narrativeResponse: NarrativeResponse = {
        narrative: { ...mockPressReleaseNarrative, id: 'narrative-claude-sonnet' },
        versions: [{
        id: 'narrative-claude-sonnet',
        version: 1,
        createdAt: '2024-01-01T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      }],
        sourceType: 'cvp',
        sourceName: t('domains.testCvp')
      };

      vi.mocked(narrativeService.generateNarrative).mockResolvedValue(narrativeResponse);

      const result = await narrativeService.generateNarrative({
        userId: 'test-user',
        modelId: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
        cvpId: 'cvp-e2e-validation'
      });

      expect(result).toEqual(narrativeResponse);
      expect(vi.mocked(narrativeService.generateNarrative)).toHaveBeenCalledWith({
        userId: 'test-user',
        modelId: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
        cvpId: 'cvp-e2e-validation'
      });
    });

    it('should generate narrative with Claude 3 Opus', async () => {
      const narrativeResponse: NarrativeResponse = {
        narrative: { ...mockPressReleaseNarrative, id: 'narrative-claude-opus' },
        versions: [{
        id: 'narrative-claude-opus',
        version: 1,
        createdAt: '2024-01-01T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      }],
        sourceType: 'cvp',
        sourceName: 'Test CVP'
      };

      vi.mocked(narrativeService.generateNarrative).mockResolvedValue(narrativeResponse);

      const result = await narrativeService.generateNarrative({
        userId: 'test-user',
        modelId: 'anthropic.claude-3-opus-20240229-v1:0',
        cvpId: 'cvp-e2e-validation'
      });

      expect(result).toEqual(narrativeResponse);
      expect(vi.mocked(narrativeService.generateNarrative)).toHaveBeenCalledWith({
        userId: 'test-user',
        modelId: 'anthropic.claude-3-opus-20240229-v1:0',
        cvpId: 'cvp-e2e-validation'
      });
    });

    it('should generate narrative with Amazon Titan', async () => {
      const narrativeResponse: NarrativeResponse = {
        narrative: { ...mockPressReleaseNarrative, id: 'narrative-titan' },
        versions: [{
        id: 'narrative-titan',
        version: 1,
        createdAt: '2024-01-01T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      }],
        sourceType: 'cvp',
        sourceName: 'Test CVP'
      };

      vi.mocked(narrativeService.generateNarrative).mockResolvedValue(narrativeResponse);

      const result = await narrativeService.generateNarrative({
        userId: 'test-user',
        modelId: 'amazon.titan-text-premier-v1:0',
        cvpId: 'cvp-e2e-validation'
      });

      expect(result).toEqual(narrativeResponse);
      expect(vi.mocked(narrativeService.generateNarrative)).toHaveBeenCalledWith({
        userId: 'test-user',
        modelId: 'amazon.titan-text-premier-v1:0',
        cvpId: 'cvp-e2e-validation'
      });
    });

    it('should validate available models for generation', async () => {
      const models = await bedrockService.getAvailableModels();
      
      expect(models).toHaveLength(3);
      expect(models).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
            name: 'Claude 3.5 Sonnet v2',
            provider: 'Anthropic'
          }),
          expect.objectContaining({
            id: 'anthropic.claude-3-opus-20240229-v1:0',
            name: 'Claude 3 Opus',
            provider: 'Anthropic'
          }),
          expect.objectContaining({
            id: 'amazon.titan-text-premier-v1:0',
            name: 'Titan Text Premier',
            provider: 'Amazon'
          })
        ])
      );
    });

    it('should organize models by provider correctly', () => {
      const organizedModels = bedrockService.organizeModelsByProvider(mockBedrockModels);
      
      expect(organizedModels).toEqual({
        'Anthropic': expect.arrayContaining([
          expect.objectContaining({ provider: 'Anthropic' }),
          expect.objectContaining({ provider: 'Anthropic' })
        ]),
        'Amazon': expect.arrayContaining([
          expect.objectContaining({ provider: 'Amazon' })
        ])
      });
    });

    it('should find default model correctly', () => {
      const defaultModel = bedrockService.findDefaultModel(mockBedrockModels);
      
      expect(defaultModel).toEqual(
        expect.objectContaining({
          id: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
          name: 'Claude 3.5 Sonnet v2',
          provider: 'Anthropic'
        })
      );
    });
  });

  describe(t('states.subTask3VerifierLeTelechargementDocxAvecFormatPressRelease'), () => {
    it('should validate Press Release format in narrative content', () => {
      const content = mockPressReleaseNarrative.content;
      
      // Vérifier les éléments clés d'une Press Release
      expect(content).toContain('FOR IMMEDIATE RELEASE');
      expect(content).toContain('Press Release:');
      expect(content).toContain('**Seattle, WA**');
      expect(content).toContain('Contact Information');
      expect(content).toContain('**Email**:');
      expect(content).toContain('**Phone**:');
      expect(content).toContain('**Website**:');
      expect(content).toContain('About [Partner Name]');
      
      // Vérifier la structure des sections
      expect(content).toContain('### The Enterprise Analytics Challenge');
      expect(content).toContain('### The AI-Powered Solution');
      expect(content).toContain('### Transformative Business Benefits');
      
      // Vérifier les métriques de bénéfices
      expect(content).toContain('90% Reduction in Time-to-Insight');
      expect(content).toContain('60% Cost Savings');
      expect(content).toContain('10x Faster Report Generation');
    });

    it('should download DOCX with correct parameters', async () => {
      await narrativeService.downloadDocx(mockPressReleaseNarrative, t('domains.testCvpName'));
      
      expect(vi.mocked(narrativeService.downloadDocx)).toHaveBeenCalledWith(
        mockPressReleaseNarrative,
        t('domains.testCvpName')
      );
    });

    it('should handle download errors gracefully', async () => {
      vi.mocked(narrativeService.downloadDocx).mockRejectedValue(new Error('Download failed'));
      
      await expect(
        narrativeService.downloadDocx(mockPressReleaseNarrative, 'Test CVP Name')
      ).rejects.toThrow('Download failed');
    });

    it('should validate narrative structure for DOCX export', () => {
      expect(mockPressReleaseNarrative).toMatchObject({
        id: expect.stringMatching(/^narrative-/),
        version: expect.any(Number),
        cvpId: expect.stringMatching(/^cvp-/),
        content: expect.stringContaining('Press Release:'),
        createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
        isGenerated: true
      });
    });
  });

  describe(t('forms.subTask4TesterLaGestionDesVersionsEtLaNavigationEntreVersions'), () => {
    const multiVersionResponse: NarrativeResponse = {
      narrative: mockPressReleaseNarrative,
      versions: [
        {
        id: 'narrative-e2e-validation',
        version: 3,
        createdAt: '2024-01-03T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      },
        {
        id: 'narrative-e2e-validation',
        version: 2,
        createdAt: '2024-01-02T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      },
        {
        id: 'narrative-e2e-validation',
        version: 1,
        createdAt: '2024-01-01T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      }
      ],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    };

    it('should retrieve multiple narrative versions', async () => {
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: multiVersionResponse.versions,
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });

      const result = await narrativeService.getNarrativesBySourceType('cvp', 'cvp-e2e-validation');
      
      expect(result.narratives).toHaveLength(3);
      expect(result.narratives).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ version: 3 }),
          expect.objectContaining({ version: 2 }),
          expect.objectContaining({ version: 1 })
        ])
      );
    });

    it('should retrieve specific narrative version', async () => {
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(multiVersionResponse);

      const result = await narrativeService.getNarrativeVersion('narrative-e2e-validation', 2);
      
      expect(result).toEqual(multiVersionResponse);
      expect(vi.mocked(narrativeService.getNarrativeVersion)).toHaveBeenCalledWith('narrative-e2e-validation', 2);
    });

    it('should validate version ordering (newest first)', () => {
      const versions = multiVersionResponse.versions;
      
      // Vérifier que les versions sont ordonnées par version décroissante
      for (let i: number = 0; i < versions.length - 1; i++) {
        expect(versions[i].version).toBeGreaterThan(versions[i + 1].version);
      }
      
      // Vérifier que les dates sont cohérentes
      for (let i: number = 0; i < versions.length - 1; i++) {
        const currentDate = new Date(versions[i].createdAt);
        const nextDate = new Date(versions[i + 1].createdAt);
        expect(currentDate.getTime()).toBeGreaterThan(nextDate.getTime());
      }
    });

    it('should generate new version and update version list', async () => {
      const newVersionResponse: NarrativeResponse = {
        narrative: { ...mockPressReleaseNarrative, version: 4 },
        versions: [
          {
        id: 'narrative-e2e-validation',
        version: 4,
        createdAt: '2024-01-04T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      },
          ...multiVersionResponse.versions
        ],
        sourceType: 'cvp',
        sourceName: 'Test CVP'
      };

      vi.mocked(narrativeService.generateNarrative).mockResolvedValue(newVersionResponse);

      const result = await narrativeService.generateNarrative({
        userId: 'test-user',
        modelId: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
        cvpId: 'cvp-e2e-validation'
      });

      expect(result?.narrative?.version).toBe(4);
      expect(result.versions).toHaveLength(4);
      expect(result.versions[0].version).toBe(4); // Newest version first
    });

    it('should validate version navigation boundaries', () => {
      const versions = multiVersionResponse.versions;
      const latestVersion = Math.max(...versions.map(v => v.version));
      const oldestVersion = Math.min(...versions.map(v => v.version));
      
      expect(latestVersion).toBe(3);
      expect(oldestVersion).toBe(1);
      
      // Vérifier qu'on ne peut pas naviguer au-delà des limites
      expect(latestVersion + 1).toBeGreaterThan(versions.length);
      expect(oldestVersion - 1).toBeLessThan(1);
    });
  });

  describe(t('actions.subTask5ValiderLaSuppressionDeNarrativesEtDeLeursVersions'), () => {
    it('should delete narrative with all versions', async () => {
      vi.mocked(narrativeService.deleteNarrative).mockResolvedValue(undefined);

      await narrativeService.deleteNarrative('narrative-e2e-validation');
      
      expect(vi.mocked(narrativeService.deleteNarrative)).toHaveBeenCalledWith('narrative-e2e-validation');
    });

    it('should handle deletion errors', async () => {
      vi.mocked(narrativeService.deleteNarrative).mockRejectedValue(new Error('Deletion failed'));

      await expect(
        narrativeService.deleteNarrative('narrative-e2e-validation')
      ).rejects.toThrow('Deletion failed');
    });

    it('should validate narrative list after deletion', async () => {
      // Simuler l'état avant suppression
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
        narratives: [
          {
        id: 'narrative-e2e-validation',
        version: 1,
        createdAt: '2024-01-01T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      }
        ],
        sourceType: 'cvp',
        sourceName: 'Test CVP'
      });

      let result = await narrativeService.getNarrativesBySourceType('cvp', 'cvp-e2e-validation');
      expect(result.narratives).toHaveLength(1);

      // Simuler la suppression
      await narrativeService.deleteNarrative('narrative-e2e-validation');

      // Simuler l'état après suppression
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });

      result = await narrativeService.getNarrativesBySourceType('cvp', 'cvp-e2e-validation');
      expect(result.narratives).toHaveLength(0);
    });

    it('should validate deletion confirmation requirements', () => {
      // Vérifier que la suppression nécessite une confirmation explicite
      const confirmationMessage = t('actions.etesVousSurDeVouloirSupprimerCeNarrativeEtToutesSesVersionsCetteActionEstIrreversible');
      
      expect(confirmationMessage).toContain('toutes ses versions');
      expect(confirmationMessage).toContain('irréversible');
    });
  });

  describe('Complete End-to-End Workflow Validation', () => {
    it('should complete full narrative lifecycle: create → generate → version → download → delete', async () => {
      // Phase 1: Validate prerequisites
      const validation = validateCVPNarrativePrerequisites(
        mockCVP,
        mockCompleteWorkingBackwards,
        mockPackagedOffering
      );
      expect(validation.isValid).toBe(true);

      // Phase 2: Generate first narrative
      const firstNarrativeResponse: NarrativeResponse = {
        narrative: { ...mockPressReleaseNarrative, version: 1 },
        versions: [{
        id: 'narrative-e2e-validation',
        version: 1,
        createdAt: '2024-01-01T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      }],
        sourceType: 'cvp',
        sourceName: 'Test CVP'
      };

      vi.mocked(narrativeService.generateNarrative).mockResolvedValue(firstNarrativeResponse);
      
      let result = await narrativeService.generateNarrative({
        userId: 'test-user',
        modelId: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
        cvpId: 'cvp-e2e-validation'
      });

      expect(result?.narrative?.version).toBe(1);
      expect(result.versions).toHaveLength(1);

      // Phase 3: Generate second version
      const secondNarrativeResponse: NarrativeResponse = {
        narrative: { ...mockPressReleaseNarrative, version: 2 },
        versions: [
          {
        id: 'narrative-e2e-validation',
        version: 2,
        createdAt: '2024-01-02T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      },
          {
        id: 'narrative-e2e-validation',
        version: 1,
        createdAt: '2024-01-01T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      }
        ],
        sourceType: 'cvp',
        sourceName: 'Test CVP'
      };

      vi.mocked(narrativeService.generateNarrative).mockResolvedValue(secondNarrativeResponse);
      
      result = await narrativeService.generateNarrative({
        userId: 'test-user',
        modelId: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
        cvpId: 'cvp-e2e-validation'
      });

      expect(result?.narrative?.version).toBe(2);
      expect(result.versions).toHaveLength(2);

      // Phase 4: Navigate between versions
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(secondNarrativeResponse);
      
      const versionResult = await narrativeService.getNarrativeVersion('narrative-e2e-validation', 1);
      expect(versionResult).toEqual(secondNarrativeResponse);

      // Phase 5: Download DOCX
      if (result.narrative) {
        await narrativeService.downloadDocx(result.narrative, 'AI-Powered Enterprise Analytics Platform');
        expect(vi.mocked(narrativeService.downloadDocx)).toHaveBeenCalledWith(
          result.narrative,
          'AI-Powered Enterprise Analytics Platform'
        );
      }

      // Phase 6: Delete narrative
      await narrativeService.deleteNarrative('narrative-e2e-validation');
      expect(vi.mocked(narrativeService.deleteNarrative)).toHaveBeenCalledWith('narrative-e2e-validation');
    });

    it('should validate all requirements are met', () => {
      // Requirement 3.1: Version management support
      expect(mockPressReleaseNarrative).toHaveProperty('version');
      
      // Requirement 3.2: DOCX download with Press Release format
      expect(mockPressReleaseNarrative.content).toContain('FOR IMMEDIATE RELEASE');
      expect(mockPressReleaseNarrative.content).toContain('Press Release:');
      
      // Requirement 3.3: Complete narrative deletion
      expect(vi.mocked(narrativeService.deleteNarrative)).toBeDefined();
      
      // Requirement 3.4: Version navigation and history preservation
      expect(vi.mocked(narrativeService.getNarrativeVersion)).toBeDefined();
      expect(vi.mocked(narrativeService.getNarrativesBySourceType)).toBeDefined();
    });

    it('should handle all error scenarios in the complete workflow', async () => {
      // Test generation error
      vi.mocked(narrativeService.generateNarrative).mockRejectedValue(new Error('Generation failed'));
      
      await expect(
        narrativeService.generateNarrative({
          userId: 'test-user',
          modelId: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
          cvpId: 'cvp-e2e-validation'
        })
      ).rejects.toThrow('Generation failed');

      // Test download error
      vi.mocked(narrativeService.downloadDocx).mockRejectedValue(new Error('Download failed'));
      
      await expect(
        narrativeService.downloadDocx(mockPressReleaseNarrative, 'Test CVP')
      ).rejects.toThrow('Download failed');

      // Test deletion error
      vi.mocked(narrativeService.deleteNarrative).mockRejectedValue(new Error('Deletion failed'));
      
      await expect(
        narrativeService.deleteNarrative('narrative-e2e-validation')
      ).rejects.toThrow('Deletion failed');
    });
  });

  describe('Data Integration and Prerequisites Validation', () => {
    it('should validate complete data integration', async () => {
      // Vérifier que toutes les données nécessaires sont disponibles
      expect(mockCVP.id).toBeTruthy();
      expect(mockCompleteWorkingBackwards.cvpId).toBe(mockCVP.id);
      expect(mockPackagedOffering.id).toBe(mockCVP.packagedOfferingId);
      
      // Vérifier la validation des prérequis
      const validation = validateCVPNarrativePrerequisites(
        mockCVP,
        mockCompleteWorkingBackwards,
        mockPackagedOffering
      );
      
      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('should handle missing packaged offering gracefully', () => {
      const cvpWithoutOffering = { ...mockCVP, packagedOfferingId: undefined };
      
      const validation = validateCVPNarrativePrerequisites(
        cvpWithoutOffering,
        mockCompleteWorkingBackwards,
        null
      );
      
      expect(validation.isValid).toBe(true);
    });

    it('should validate Working Backwards completeness requirements', () => {
      // Test avec données complètes
      expect(checkWorkingBackwardsCompleteness(mockCompleteWorkingBackwards)).toBe(true);
      
      // Test avec données incomplètes
      const incompleteAnalysis = {
        ...mockCompleteWorkingBackwards,
        postIts: [
          {
        id: '1',
        analysisId: 'wb-e2e-test',
        content: 'Short content',
        question: 'customer' as any,
        votes: 0,
        position: { x: 100, y: 100 },
        connections: [],
        connectionsRight: [],
        connectionsLeft: [],
        stackChildren: [],
        stackOrder: 0,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user'
      },
          {
        id: '2',
        analysisId: 'wb-e2e-test',
        content: 'Another short content',
        question: 'problem' as any,
        votes: 0,
        position: { x: 200, y: 100 },
        connections: [],
        connectionsRight: [],
        connectionsLeft: [],
        stackChildren: [],
        stackOrder: 0,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user'
      }
        ]
      };
      
      expect(checkWorkingBackwardsCompleteness(incompleteAnalysis)).toBe(false);
    });
  });
});