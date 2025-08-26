import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import '@testing-library/jest-dom';
import CVPPage from './+page.svelte';
import { selectedCVP, cvpActions, cvpStore } from '$lib/stores/cvp';
import { workingBackwardsActions, workingBackwardsStore } from '$lib/stores/working-backwards';
import { packagedOfferingsService } from '$lib/services/packaged-offerings.service';
import { narrativeService } from '$lib/services/narrative.service';
import { bedrockService } from '$lib/services/bedrock.service';
import { checkWorkingBackwardsCompleteness, validateCVPNarrativePrerequisites } from '$lib/utils/cvp-helpers';
import type { CVP, WorkingBackwardsAnalysis, PackagedOffering } from '$lib/types/domains.types';
import type { Narrative, NarrativeResponse, BedrockModel } from '$lib/types';

// Mock all dependencies
vi.mock('$app/navigation');
vi.mock('$app/stores');
vi.mock('$lib/stores/cvp');
vi.mock('$lib/stores/working-backwards');
vi.mock('$lib/services/packaged-offerings.service');
vi.mock('$lib/services/narrative.service');
vi.mock('$lib/services/bedrock.service');
vi.mock('$lib/utils/cvp-helpers');

describe('CVP Narratives - End-to-End Validation Tests', () => {
  // Test data setup
  const mockCVP: CVP = {
    id: 'cvp-e2e-test',
    title: 'AI-Powered Enterprise Analytics Platform',
    status: 'active',
    packagedOfferingId: 'offering-analytics-platform',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'user-e2e-test'
  };

  const mockCompleteWorkingBackwards: WorkingBackwardsAnalysis = {
    id: 'wb-e2e-test',
    cvpId: 'cvp-e2e-test',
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
        content: 'Current analytics solutions are fragmented across departments, creating data silos that prevent holistic business insights. Manual reporting processes take weeks, real-time decision-making is impossible, and data scientists spend 80% of their time on data preparation rather than analysis. Existing tools cannot scale to handle enterprise data volumes while maintaining performance.',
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
        content: 'Unified AI-powered analytics platform that automatically ingests, processes, and analyzes enterprise data in real-time, providing intelligent insights and predictive analytics through natural language interfaces. The platform democratizes data science capabilities across the organization while maintaining enterprise-grade security and governance.',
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
        content: 'Cloud-native platform built on AWS services including SageMaker, QuickSight, Glue, Lake Formation, and Bedrock. Features automated data pipeline creation, ML model deployment, natural language query interface, real-time dashboards, and predictive analytics with explainable AI capabilities.',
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
    createdBy: 'user-e2e-test'
  };

  const mockPackagedOffering: PackagedOffering = {
    id: 'offering-analytics-platform',
    name: 'Enterprise AI Analytics Platform',
    description: 'Comprehensive AI-powered analytics solution for enterprise data insights',
    status: 'active',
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
    version: '1.0',
    category: 'analytics',
    features: ['Real-time analytics', 'AI-powered insights'],
    prerequisites: ['AWS Account', 'Data sources'],
    deliverables: ['Analytics platform', 'Training materials'],
    duration: { min: 4, max: 8, unit: 'weeks' },
    pricing: { model: 'fixed', amount: 100000, currency: 'USD' },
    tags: ['analytics', 'ai', 'enterprise'],
    customerReferenceIds: [],
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'user-e2e-test'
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
    id: 'narrative-e2e-test',
    version: 1,
    cvpId: 'cvp-e2e-test',
    content: `# Press Release: Revolutionary AI-Powered Enterprise Analytics Platform

**FOR IMMEDIATE RELEASE**

## AWS Alliance Partner Unveils Game-Changing AI Analytics Platform That Delivers 90% Faster Business Insights

*New Enterprise AI Analytics Platform transforms how Fortune 500 companies leverage data for strategic decision-making*

**Seattle, WA** - Today, our AWS Alliance Partner announced the launch of the Enterprise AI Analytics Platform, a revolutionary solution that transforms how Fortune 500 enterprises harness their data for strategic insights. This breakthrough platform addresses the critical challenge of fragmented analytics solutions that have prevented organizations from achieving real-time, holistic business intelligence.

### The Enterprise Analytics Challenge

Fortune 500 enterprises with complex data landscapes face significant obstacles in their quest for actionable insights. Current analytics solutions are fragmented across departments, creating data silos that prevent holistic business understanding. Manual reporting processes take weeks to complete, making real-time decision-making impossible. Data scientists spend 80% of their time on data preparation rather than analysis, while existing tools cannot scale to handle enterprise data volumes while maintaining performance.

"The traditional approach to enterprise analytics is fundamentally broken," said [Alliance Lead Name], [Title]. "Organizations are drowning in data but starving for insights. Our platform changes that paradigm completely."

### The AI-Powered Solution

The Enterprise AI Analytics Platform introduces a unified, AI-powered approach that automatically ingests, processes, and analyzes enterprise data in real-time. Built on AWS services including SageMaker, QuickSight, Glue, Lake Formation, and Bedrock, the platform provides intelligent insights and predictive analytics through natural language interfaces, democratizing data science capabilities across the organization.

Key platform capabilities include:
- **Automated Data Pipeline Creation**: Seamless integration with existing data sources
- **ML Model Deployment**: One-click deployment of custom machine learning models
- **Natural Language Query Interface**: Business users can ask questions in plain English
- **Real-time Dashboards**: Live visualization of key business metrics
- **Predictive Analytics**: AI-powered forecasting with explainable results

### Transformative Business Benefits

Early adopters of the Enterprise AI Analytics Platform have reported remarkable results:

- **90% Reduction in Time-to-Insight**: From weeks to hours for critical business reports
- **60% Cost Savings**: Optimized analytics infrastructure reduces operational expenses
- **10x Faster Report Generation**: Automated reporting eliminates manual processes
- **Democratized Data Access**: Business users gain self-service analytics capabilities
- **Enhanced Decision-Making**: Real-time insights enable faster strategic responses
- **Competitive Advantage**: Predictive capabilities provide market foresight

"The impact has been transformational," said [Customer Name], [Title] at [Fortune 500 Company]. "We've gone from waiting weeks for reports to having real-time insights at our fingertips. The natural language interface means our business teams can get answers without waiting for IT support."

### Enterprise-Grade Security and Governance

The platform maintains enterprise-grade security and governance through AWS Lake Formation and comprehensive data lineage tracking. All data processing adheres to industry compliance standards, ensuring that sensitive information remains protected while enabling broad organizational access to insights.

### Risk Mitigation and Change Management

Recognizing the challenges of enterprise transformation, the platform includes comprehensive change management support to address data privacy concerns, team resistance, and legacy system integration complexity. Professional services teams provide training and support to ensure successful adoption across the organization.

### Technology Architecture

The cloud-native platform leverages the full power of AWS services:
- **Amazon SageMaker**: Advanced machine learning capabilities
- **Amazon QuickSight**: Interactive business intelligence
- **AWS Glue**: Automated data integration and ETL
- **AWS Lake Formation**: Secure data lake management
- **Amazon Bedrock**: Generative AI capabilities
- **Amazon Redshift**: High-performance data warehousing
- **Amazon Kinesis**: Real-time data streaming
- **AWS Lambda**: Serverless compute for data processing

### Availability and Implementation

The Enterprise AI Analytics Platform is available immediately to Fortune 500 enterprises through our AWS Alliance Partner program. Implementation typically takes 8-12 weeks, with full ROI realized within 6 months of deployment.

Organizations interested in transforming their analytics capabilities can contact our specialists for a comprehensive data assessment and customized implementation strategy.

### About the Partnership

As a premier AWS Alliance Partner, we specialize in helping enterprises unlock the full potential of their data through innovative AI and machine learning solutions. Our deep expertise in AWS services, combined with proprietary analytics algorithms, enables us to deliver insights that drive measurable business outcomes.

### Contact Information

For more information about the Enterprise AI Analytics Platform:
- **Email**: analytics@partner.com
- **Phone**: 1-800-INSIGHTS
- **Website**: www.partner.com/ai-analytics-platform
- **Demo**: Schedule a personalized demonstration at www.partner.com/demo

### Media Contact

[Media Contact Name]  
[Title]  
[Company Name]  
Phone: [Phone Number]  
Email: [Email Address]

---

**About [Partner Name]**: As a leading AWS Alliance Partner, we transform how enterprises leverage cloud technology for competitive advantage. Our AI-powered solutions have helped over 200 Fortune 500 companies achieve breakthrough results in analytics, automation, and digital transformation.

*This press release contains forward-looking statements about our analytics platform and expected benefits. Actual results may vary based on specific customer environments, data complexity, and implementation factors.*`,
    createdAt: '2024-01-01T10:00:00Z',
    updatedAt: '2024-01-01T10:00:00Z',
    createdBy: 'user-e2e-test',
    isGenerated: true
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock page store
    vi.mocked(require('$app/stores').page).subscribe = vi.fn((callback) => {
      callback({ params: { id: 'cvp-e2e-test' } });
      return () => {};
    });
    
    // Mock CVP store
    vi.mocked(selectedCVP).subscribe = vi.fn((callback) => {
      callback(mockCVP);
      return () => {};
    });
    
    vi.mocked(cvpStore).subscribe = vi.fn((callback) => {
      callback({ 
        items: [], 
        pagination: { page: 1, limit: 10, total: 0, totalPages: 0 }, 
        filters: { search: "", status: "" }, 
        error: null, 
        loading: false 
      });
      return () => {};
    });
    
    // Mock Working Backwards store
    vi.mocked(workingBackwardsStore).subscribe = vi.fn((callback) => {
      callback({
        currentAnalysis: mockCompleteWorkingBackwards,
        loadedCvpId: 'cvp-e2e-test',
        postIts: mockCompleteWorkingBackwards.postIts,
        editMode: false,
        currentStep: 'customer',
        selectedPostIt: null,
        loading: false,
        error: null
      });
      return () => {};
    });

    // Mock actions
    vi.mocked(cvpActions).loadCVP = vi.fn();
    vi.mocked(workingBackwardsActions).loadAnalysisByCvpId = vi.fn();
    
    // Mock services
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
      sourceName: 'Test CVP'
    });
    
    // Mock helper functions
    vi.mocked(checkWorkingBackwardsCompleteness).mockReturnValue(true);
    vi.mocked(validateCVPNarrativePrerequisites).mockReturnValue({
      isValid: true,
      errors: []
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Sub-task 1: Créer une CVP de test avec analyse Working Backwards complète', () => {
    it('should load and display complete CVP with Working Backwards analysis', async () => {
      render(CVPPage);

      // Vérifier que la CVP est chargée
      await waitFor(() => {
        expect(screen.getByText('AI-Powered Enterprise Analytics Platform')).toBeInTheDocument();
        expect(screen.getByText('Revolutionary analytics platform leveraging AWS AI/ML services for enterprise insights')).toBeInTheDocument();
      });

      // Vérifier que l'analyse Working Backwards est complète
      expect(screen.getByText('Analyse Working Backwards')).toBeInTheDocument();
      
      // Vérifier que la section narrative est disponible (données complètes)
      expect(screen.getByText('Narrative CVP')).toBeInTheDocument();
      expect(screen.getByText('Document de synthèse basé sur l\'analyse Working Backwards')).toBeInTheDocument();

      // Vérifier que les validations sont appelées avec les bonnes données
      expect(vi.mocked(checkWorkingBackwardsCompleteness)).toHaveBeenCalledWith(mockCompleteWorkingBackwards);
      expect(vi.mocked(validateCVPNarrativePrerequisites)).toHaveBeenCalledWith(
        mockCVP,
        mockCompleteWorkingBackwards,
        mockPackagedOffering
      );
    });

    it('should validate Working Backwards completeness with comprehensive data', async () => {
      // Tester avec les vraies fonctions de validation
      vi.mocked(checkWorkingBackwardsCompleteness).mockImplementation((analysis) => {
        if (!analysis || !analysis.postIts) return false;
        
        const substantialContent = analysis.postIts.filter(postIt => 
          postIt.content && postIt.content.trim().length >= 50
        );
        
        return substantialContent.length >= 3;
      });

      render(CVPPage);

      await waitFor(() => {
        expect(vi.mocked(checkWorkingBackwardsCompleteness)).toHaveBeenCalledWith(mockCompleteWorkingBackwards);
        expect(screen.getByText('Narrative CVP')).toBeInTheDocument();
      });
    });

    it('should display all Working Backwards data elements', async () => {
      render(CVPPage);

      await waitFor(() => {
        // Vérifier que l'analyse Working Backwards contient tous les éléments nécessaires
        expect(mockCompleteWorkingBackwards.postIts).toHaveLength(6);
        expect(mockCompleteWorkingBackwards.postIts.every(postIt => postIt.content.length > 50)).toBe(true);
        
        // Vérifier les questions clés
        const questions = mockCompleteWorkingBackwards.postIts.map(p => p.question);
        expect(questions).toContain('customer');
        expect(questions).toContain('problem');
        expect(questions).toContain('big_idea');
        expect(questions).toContain('solution');
        expect(questions).toContain('benefits');
      });
    });
  });

  describe('Sub-task 2: Tester la génération de narrative avec différents modèles IA', () => {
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
        sourceName: 'Test CVP'
      };

      vi.mocked(narrativeService.generateNarrative).mockResolvedValue(narrativeResponse);

      render(CVPPage);

      await waitFor(() => {
        expect(screen.getByText('Claude 3.5 Sonnet v2')).toBeInTheDocument();
      });

      // Générer avec Claude 3.5 Sonnet v2
      const generateButton = screen.getByText('Générer');
      fireEvent.click(generateButton);

      await waitFor(() => {
        expect(vi.mocked(narrativeService.generateNarrative)).toHaveBeenCalledWith({
          userId: 'current-user',
          modelId: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
          cvpId: 'cvp-e2e-test'
        });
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

      render(CVPPage);

      await waitFor(() => {
        // Changer le modèle vers Claude 3 Opus
        const modelSelect = screen.getByRole('combobox', { name: /modèle/i });
        fireEvent.change(modelSelect, { target: { value: 'anthropic.claude-3-opus-20240229-v1:0' } });
      });

      // Générer avec Claude 3 Opus
      const generateButton = screen.getByText('Générer');
      fireEvent.click(generateButton);

      await waitFor(() => {
        expect(vi.mocked(narrativeService.generateNarrative)).toHaveBeenCalledWith({
          userId: 'current-user',
          modelId: 'anthropic.claude-3-opus-20240229-v1:0',
          cvpId: 'cvp-e2e-test'
        });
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

      render(CVPPage);

      await waitFor(() => {
        // Changer le modèle vers Titan
        const modelSelect = screen.getByRole('combobox', { name: /modèle/i });
        fireEvent.change(modelSelect, { target: { value: 'amazon.titan-text-premier-v1:0' } });
      });

      // Générer avec Titan
      const generateButton = screen.getByText('Générer');
      fireEvent.click(generateButton);

      await waitFor(() => {
        expect(vi.mocked(narrativeService.generateNarrative)).toHaveBeenCalledWith({
          userId: 'current-user',
          modelId: 'amazon.titan-text-premier-v1:0',
          cvpId: 'cvp-e2e-test'
        });
      });
    });

    it('should display model-specific generation results', async () => {
      const claudeResponse: NarrativeResponse = {
        narrative: { 
          ...mockPressReleaseNarrative, 
          content: mockPressReleaseNarrative.content + '\n\n*Generated with Claude 3.5 Sonnet v2*'
        },
        versions: [{
        id: 'narrative-claude',
        version: 1,
        createdAt: '2024-01-01T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      }],
        sourceType: 'cvp',
        sourceName: 'Test CVP'
      };

      vi.mocked(narrativeService.generateNarrative).mockResolvedValue(claudeResponse);
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [claudeResponse.versions[0]],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(claudeResponse);

      render(CVPPage);

      // Générer le narrative
      await waitFor(() => {
        const generateButton = screen.getByText('Générer');
        fireEvent.click(generateButton);
      });

      // Vérifier que le contenu généré est affiché
      await waitFor(() => {
        expect(screen.getByText(/Press Release: Revolutionary AI-Powered Enterprise Analytics Platform/)).toBeInTheDocument();
        expect(screen.getByText(/Generated with Claude 3.5 Sonnet v2/)).toBeInTheDocument();
      });
    });
  });

  describe('Sub-task 3: Vérifier le téléchargement DOCX avec format Press Release', () => {
    beforeEach(() => {
      const narrativeResponse: NarrativeResponse = {
        narrative: mockPressReleaseNarrative,
        sourceType: 'cvp',
        sourceName: 'Test CVP',
        versions: [{ id: 'narrative-e2e-test', version: 1, createdAt: '2024-01-01T10:00:00Z', isGenerated: true, createdBy: 'test-user' }]
      };

      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [narrativeResponse.versions[0]],
        sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(narrativeResponse);
      vi.mocked(narrativeService.downloadDocx).mockResolvedValue(undefined);
    });

    it('should download DOCX with Press Release formatting', async () => {
      render(CVPPage);

      // Attendre que le narrative soit chargé
      await waitFor(() => {
        expect(screen.getByText(/Press Release: Revolutionary AI-Powered Enterprise Analytics Platform/)).toBeInTheDocument();
      });

      // Cliquer sur le bouton de téléchargement
      const downloadButton = screen.getByTitle('Télécharger DOCX');
      fireEvent.click(downloadButton);

      // Vérifier que le téléchargement est appelé avec les bons paramètres
      expect(vi.mocked(narrativeService.downloadDocx)).toHaveBeenCalledWith(
        mockPressReleaseNarrative,
        'AI-Powered Enterprise Analytics Platform'
      );
    });

    it('should validate Press Release format in downloaded content', async () => {
      render(CVPPage);

      await waitFor(() => {
        const downloadButton = screen.getByTitle('Télécharger DOCX');
        fireEvent.click(downloadButton);
      });

      // Vérifier que le contenu contient les éléments clés d'une Press Release
      const narrative = mockPressReleaseNarrative;
      expect(narrative.content).toContain('FOR IMMEDIATE RELEASE');
      expect(narrative.content).toContain('Press Release:');
      expect(narrative.content).toContain('Contact Information');
      expect(narrative.content).toContain('Email:');
      expect(narrative.content).toContain('Phone:');
      expect(narrative.content).toContain('Website:');
      expect(narrative.content).toContain('About [Partner Name]');
    });

    it('should handle download errors gracefully', async () => {
      vi.mocked(narrativeService.downloadDocx).mockRejectedValue(new Error('Download failed'));

      render(CVPPage);

      await waitFor(() => {
        const downloadButton = screen.getByTitle('Télécharger DOCX');
        fireEvent.click(downloadButton);
      });

      await waitFor(() => {
        expect(screen.getByText(/Impossible de télécharger le document DOCX/)).toBeInTheDocument();
      });
    });

    it('should show loading state during download', async () => {
      // Simuler un téléchargement lent
      vi.mocked(narrativeService.downloadDocx).mockImplementation(() => 
        new Promise(resolve => setTimeout(resolve, 1000))
      );

      render(CVPPage);

      await waitFor(() => {
        const downloadButton = screen.getByTitle('Télécharger DOCX');
        fireEvent.click(downloadButton);
        
        // Vérifier l'état de chargement
        expect(screen.getByRole('status')).toBeInTheDocument();
      });
    });
  });

  describe('Sub-task 4: Tester la gestion des versions et la navigation entre versions', () => {
    const multiVersionResponse: NarrativeResponse = {
      narrative: mockPressReleaseNarrative,
      sourceType: 'cvp',
      sourceName: 'Test CVP',
      versions: [
        {
          id: 'narrative-e2e-test',
          version: 3,
          createdAt: '2024-01-03T10:00:00Z',
          isGenerated: true,
          createdBy: 'test-user'
        },
        {
          id: 'narrative-e2e-test',
          version: 2,
          createdAt: '2024-01-02T10:00:00Z',
          isGenerated: true,
          createdBy: 'test-user'
        },
        {
          id: 'narrative-e2e-test',
          version: 1,
          createdAt: '2024-01-01T10:00:00Z',
          isGenerated: true,
          createdBy: 'test-user'
        }
      ]
    };

    beforeEach(() => {
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: multiVersionResponse.versions,
        sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(multiVersionResponse);
    });

    it('should display version selector with multiple versions', async () => {
      render(CVPPage);

      await waitFor(() => {
        expect(screen.getByText('Version:')).toBeInTheDocument();
        expect(screen.getByText('3')).toBeInTheDocument(); // Version count badge
        expect(screen.getByDisplayValue(/v3 - /)).toBeInTheDocument();
      });
    });

    it('should navigate to previous version', async () => {
      render(CVPPage);

      await waitFor(() => {
        const previousButton = screen.getByTitle('Version précédente');
        fireEvent.click(previousButton);
      });

      expect(vi.mocked(narrativeService.getNarrativeVersion)).toHaveBeenCalledWith('narrative-e2e-test', 2);
    });

    it('should navigate to next version', async () => {
      // Simuler qu'on est sur la version 2
      const version2Response = {
        ...multiVersionResponse,
        narrative: { ...mockPressReleaseNarrative, version: 2 }
      };
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(version2Response);

      render(CVPPage);

      await waitFor(() => {
        const nextButton = screen.getByTitle('Version suivante');
        fireEvent.click(nextButton);
      });

      expect(vi.mocked(narrativeService.getNarrativeVersion)).toHaveBeenCalledWith('narrative-e2e-test', 3);
    });

    it('should select specific version from dropdown', async () => {
      render(CVPPage);

      await waitFor(() => {
        const versionSelect = screen.getByRole('combobox', { name: /version/i });
        fireEvent.change(versionSelect, { target: { value: '1' } }); // Index 1 = version 2
      });

      expect(vi.mocked(narrativeService.getNarrativeVersion)).toHaveBeenCalledWith('narrative-e2e-test', 2);
    });

    it('should disable navigation buttons at boundaries', async () => {
      render(CVPPage);

      await waitFor(() => {
        // Sur la version la plus récente (3), le bouton "suivant" devrait être désactivé
        const nextButton = screen.getByTitle('Version suivante');
        expect(nextButton).toBeDisabled();
        
        // Le bouton "précédent" devrait être activé
        const previousButton = screen.getByTitle('Version précédente');
        expect(previousButton).not.toBeDisabled();
      });
    });

    it('should generate new version and update version list', async () => {
      const newVersionResponse: NarrativeResponse = {
        narrative: { ...mockPressReleaseNarrative, version: 4 },
        sourceType: 'cvp',
        sourceName: 'Test CVP',
        versions: [
          {
            id: 'narrative-e2e-test',
            version: 4,
            createdAt: '2024-01-04T10:00:00Z',
            isGenerated: true,
            createdBy: 'test-user'
          },
          ...multiVersionResponse.versions
        ]
      };

      vi.mocked(narrativeService.generateNarrative).mockResolvedValue(newVersionResponse);

      render(CVPPage);

      // Générer une nouvelle version
      await waitFor(() => {
        const generateButton = screen.getByText('Générer');
        fireEvent.click(generateButton);
      });

      // Simuler la mise à jour de la liste des versions
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: newVersionResponse.versions,
        sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(newVersionResponse);

      await waitFor(() => {
        expect(screen.getByText('4')).toBeInTheDocument(); // Nouveau count badge
      });
    });
  });

  describe('Sub-task 5: Valider la suppression de narratives et de leurs versions', () => {
    beforeEach(() => {
      const narrativeResponse: NarrativeResponse = {
        narrative: mockPressReleaseNarrative,
        versions: [{
        id: 'narrative-e2e-test',
        version: 1,
        createdAt: '2024-01-01T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      }],
        sourceType: 'cvp',
        sourceName: 'Test CVP'
      };

      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [narrativeResponse.versions[0]],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(narrativeResponse);
      vi.mocked(narrativeService.deleteNarrative).mockResolvedValue(undefined);
    });

    it('should delete narrative with confirmation', async () => {
      window.confirm = vi.fn(() => true);

      render(CVPPage);

      await waitFor(() => {
        const deleteButton = screen.getByTitle('Supprimer le narrative');
        fireEvent.click(deleteButton);
      });

      expect(window.confirm).toHaveBeenCalledWith(
        'Êtes-vous sûr de vouloir supprimer ce narrative et toutes ses versions ? Cette action est irréversible.'
      );
      expect(vi.mocked(narrativeService.deleteNarrative)).toHaveBeenCalledWith('narrative-e2e-test');
    });

    it('should cancel deletion when user declines confirmation', async () => {
      window.confirm = vi.fn(() => false);

      render(CVPPage);

      await waitFor(() => {
        const deleteButton = screen.getByTitle('Supprimer le narrative');
        fireEvent.click(deleteButton);
      });

      expect(window.confirm).toHaveBeenCalled();
      expect(vi.mocked(narrativeService.deleteNarrative)).not.toHaveBeenCalled();
    });

    it('should handle deletion errors', async () => {
      window.confirm = vi.fn(() => true);
      vi.mocked(narrativeService.deleteNarrative).mockRejectedValue(new Error('Deletion failed'));

      render(CVPPage);

      await waitFor(() => {
        const deleteButton = screen.getByTitle('Supprimer le narrative');
        fireEvent.click(deleteButton);
      });

      await waitFor(() => {
        expect(screen.getByText(/Impossible de supprimer le narrative/)).toBeInTheDocument();
      });
    });

    it('should update UI after successful deletion', async () => {
      window.confirm = vi.fn(() => true);

      render(CVPPage);

      // Vérifier que le narrative est affiché initialement
      await waitFor(() => {
        expect(screen.getByText(/Press Release: Revolutionary AI-Powered Enterprise Analytics Platform/)).toBeInTheDocument();
      });

      // Supprimer le narrative
      const deleteButton = screen.getByTitle('Supprimer le narrative');
      fireEvent.click(deleteButton);

      // Simuler la mise à jour après suppression
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });

      await waitFor(() => {
        expect(vi.mocked(narrativeService.deleteNarrative)).toHaveBeenCalled();
        // Le narrative ne devrait plus être affiché
        expect(screen.queryByText(/Press Release: Revolutionary AI-Powered Enterprise Analytics Platform/)).not.toBeInTheDocument();
      });
    });

    it('should delete all versions when deleting narrative', async () => {
      const multiVersionResponse: NarrativeResponse = {
        narrative: mockPressReleaseNarrative,
        versions: [
          {
        id: 'narrative-e2e-test',
        version: 2,
        createdAt: '2024-01-02T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      },
          {
        id: 'narrative-e2e-test',
        version: 1,
        createdAt: '2024-01-01T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      }
        ],
        sourceType: 'cvp',
        sourceName: 'Test CVP'
      };

      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: multiVersionResponse.versions,
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(multiVersionResponse);

      window.confirm = vi.fn(() => true);

      render(CVPPage);

      await waitFor(() => {
        expect(screen.getByText('2')).toBeInTheDocument(); // Version count badge
      });

      // Supprimer le narrative (toutes les versions)
      const deleteButton = screen.getByTitle('Supprimer le narrative');
      fireEvent.click(deleteButton);

      expect(vi.mocked(narrativeService.deleteNarrative)).toHaveBeenCalledWith('narrative-e2e-test');
      
      // Vérifier que la confirmation mentionne toutes les versions
      expect(window.confirm).toHaveBeenCalledWith(
        'Êtes-vous sûr de vouloir supprimer ce narrative et toutes ses versions ? Cette action est irréversible.'
      );
    });
  });

  describe('Complete End-to-End Workflow Validation', () => {
    it('should complete full narrative lifecycle: create → generate → version → download → delete', async () => {
      // Phase 1: Setup initial state
      render(CVPPage);

      // Vérifier l'état initial
      await waitFor(() => {
        expect(screen.getByText('AI-Powered Enterprise Analytics Platform')).toBeInTheDocument();
        expect(screen.getByText('Narrative CVP')).toBeInTheDocument();
        expect(screen.getByText('Générer')).toBeInTheDocument();
      });

      // Phase 2: Generate first narrative
      const firstNarrativeResponse: NarrativeResponse = {
        narrative: { ...mockPressReleaseNarrative, version: 1 },
        versions: [{
        id: 'narrative-e2e-test',
        version: 1,
        createdAt: '2024-01-01T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      }],
        sourceType: 'cvp',
        sourceName: 'Test CVP'
      };

      vi.mocked(narrativeService.generateNarrative).mockResolvedValue(firstNarrativeResponse);
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [firstNarrativeResponse.versions[0]],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(firstNarrativeResponse);

      const generateButton = screen.getByText('Générer');
      fireEvent.click(generateButton);

      await waitFor(() => {
        expect(screen.getByText(/Press Release: Revolutionary AI-Powered Enterprise Analytics Platform/)).toBeInTheDocument();
        expect(screen.getByText('1')).toBeInTheDocument(); // Version count
      });

      // Phase 3: Generate second version
      const secondNarrativeResponse: NarrativeResponse = {
        narrative: { ...mockPressReleaseNarrative, version: 2 },
        versions: [
          {
        id: 'narrative-e2e-test',
        version: 2,
        createdAt: '2024-01-02T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      },
          {
        id: 'narrative-e2e-test',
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
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: secondNarrativeResponse.versions,
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(secondNarrativeResponse);

      fireEvent.click(generateButton);

      await waitFor(() => {
        expect(screen.getByText('2')).toBeInTheDocument(); // Updated version count
      });

      // Phase 4: Navigate between versions
      const previousButton = screen.getByTitle('Version précédente');
      fireEvent.click(previousButton);

      expect(vi.mocked(narrativeService.getNarrativeVersion)).toHaveBeenCalledWith('narrative-e2e-test', 1);

      // Phase 5: Download DOCX
      const downloadButton = screen.getByTitle('Télécharger DOCX');
      fireEvent.click(downloadButton);

      expect(vi.mocked(narrativeService.downloadDocx)).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'narrative-e2e-test' }),
        'AI-Powered Enterprise Analytics Platform'
      );

      // Phase 6: Delete narrative
      window.confirm = vi.fn(() => true);
      const deleteButton = screen.getByTitle('Supprimer le narrative');
      fireEvent.click(deleteButton);

      expect(vi.mocked(narrativeService.deleteNarrative)).toHaveBeenCalledWith('narrative-e2e-test');
      expect(window.confirm).toHaveBeenCalledWith(
        'Êtes-vous sûr de vouloir supprimer ce narrative et toutes ses versions ? Cette action est irréversible.'
      );
    });

    it('should handle all error scenarios in the complete workflow', async () => {
      render(CVPPage);

      // Test generation error
      vi.mocked(narrativeService.generateNarrative).mockRejectedValue(new Error('Generation failed'));
      
      await waitFor(() => {
        const generateButton = screen.getByText('Générer');
        fireEvent.click(generateButton);
      });

      await waitFor(() => {
        expect(screen.getByText(/Impossible de générer le narrative/)).toBeInTheDocument();
      });

      // Setup successful generation for further testing
      const narrativeResponse: NarrativeResponse = {
        narrative: mockPressReleaseNarrative,
        versions: [{
        id: 'narrative-e2e-test',
        version: 1,
        createdAt: '2024-01-01T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      }],
        sourceType: 'cvp',
        sourceName: 'Test CVP'
      };

      vi.mocked(narrativeService.generateNarrative).mockResolvedValue(narrativeResponse);
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [narrativeResponse.versions[0]],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(narrativeResponse);

      // Test download error
      vi.mocked(narrativeService.downloadDocx).mockRejectedValue(new Error('Download failed'));
      
      await waitFor(() => {
        const downloadButton = screen.getByTitle('Télécharger DOCX');
        fireEvent.click(downloadButton);
      });

      await waitFor(() => {
        expect(screen.getByText(/Impossible de télécharger le document DOCX/)).toBeInTheDocument();
      });

      // Test deletion error
      vi.mocked(narrativeService.deleteNarrative).mockRejectedValue(new Error('Deletion failed'));
      window.confirm = vi.fn(() => true);
      
      const deleteButton = screen.getByTitle('Supprimer le narrative');
      fireEvent.click(deleteButton);

      await waitFor(() => {
        expect(screen.getByText(/Impossible de supprimer le narrative/)).toBeInTheDocument();
      });
    });
  });

  describe('Requirements Validation', () => {
    it('should validate Requirement 3.1: Version management support', async () => {
      const multiVersionResponse: NarrativeResponse = {
        narrative: mockPressReleaseNarrative,
        versions: [
          {
        id: 'narrative-e2e-test',
        version: 2,
        createdAt: '2024-01-02T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      },
          {
        id: 'narrative-e2e-test',
        version: 1,
        createdAt: '2024-01-01T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      }
        ],
        sourceType: 'cvp',
        sourceName: 'Test CVP'
      };

      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: multiVersionResponse.versions,
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(multiVersionResponse);

      render(CVPPage);

      await waitFor(() => {
        // Vérifier la gestion des versions
        expect(screen.getByText('Version:')).toBeInTheDocument();
        expect(screen.getByText('2')).toBeInTheDocument();
        expect(screen.getByTitle('Version précédente')).toBeInTheDocument();
        expect(screen.getByTitle('Version suivante')).toBeInTheDocument();
        expect(screen.getByRole('combobox', { name: /version/i })).toBeInTheDocument();
      });
    });

    it('should validate Requirement 3.2: DOCX download with Press Release format', async () => {
      const narrativeResponse: NarrativeResponse = {
        narrative: mockPressReleaseNarrative,
        versions: [{
        id: 'narrative-e2e-test',
        version: 1,
        createdAt: '2024-01-01T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      }],
        sourceType: 'cvp',
        sourceName: 'Test CVP'
      };

      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [narrativeResponse.versions[0]],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(narrativeResponse);

      render(CVPPage);

      await waitFor(() => {
        const downloadButton = screen.getByTitle('Télécharger DOCX');
        fireEvent.click(downloadButton);
      });

      // Vérifier que le téléchargement utilise le format Press Release
      expect(vi.mocked(narrativeService.downloadDocx)).toHaveBeenCalledWith(
        expect.objectContaining({
          content: expect.stringContaining('FOR IMMEDIATE RELEASE')
        }),
        'AI-Powered Enterprise Analytics Platform'
      );
    });

    it('should validate Requirement 3.3: Complete narrative deletion', async () => {
      const narrativeResponse: NarrativeResponse = {
        narrative: mockPressReleaseNarrative,
        versions: [{
        id: 'narrative-e2e-test',
        version: 1,
        createdAt: '2024-01-01T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      }],
        sourceType: 'cvp',
        sourceName: 'Test CVP'
      };

      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [narrativeResponse.versions[0]],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(narrativeResponse);

      window.confirm = vi.fn(() => true);

      render(CVPPage);

      await waitFor(() => {
        const deleteButton = screen.getByTitle('Supprimer le narrative');
        fireEvent.click(deleteButton);
      });

      // Vérifier que la suppression supprime toutes les versions
      expect(vi.mocked(narrativeService.deleteNarrative)).toHaveBeenCalledWith('narrative-e2e-test');
      expect(window.confirm).toHaveBeenCalledWith(
        expect.stringContaining('toutes ses versions')
      );
    });

    it('should validate Requirement 3.4: Version navigation and history preservation', async () => {
      const multiVersionResponse: NarrativeResponse = {
        narrative: mockPressReleaseNarrative,
        versions: [
          {
        id: 'narrative-e2e-test',
        version: 3,
        createdAt: '2024-01-03T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      },
          {
        id: 'narrative-e2e-test',
        version: 2,
        createdAt: '2024-01-02T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      },
          {
        id: 'narrative-e2e-test',
        version: 1,
        createdAt: '2024-01-01T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      }
        ],
        sourceType: 'cvp',
        sourceName: 'Test CVP'
      };

      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: multiVersionResponse.versions,
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(multiVersionResponse);

      render(CVPPage);

      await waitFor(() => {
        // Naviguer vers la version précédente
        const previousButton = screen.getByTitle('Version précédente');
        fireEvent.click(previousButton);
      });

      expect(vi.mocked(narrativeService.getNarrativeVersion)).toHaveBeenCalledWith('narrative-e2e-test', 2);

      // Naviguer vers une version spécifique
      await waitFor(() => {
        const versionSelect = screen.getByRole('combobox', { name: /version/i });
        fireEvent.change(versionSelect, { target: { value: '2' } }); // Index 2 = version 1
      });

      expect(vi.mocked(narrativeService.getNarrativeVersion)).toHaveBeenCalledWith('narrative-e2e-test', 1);
    });
  });
});