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

describe('CVP Page - End-to-End Integration Tests', () => {
  const mockCVP: CVP = {
    id: 'cvp-123',
    title: 'Enterprise Cloud Migration Solution',
    status: 'active',
    packagedOfferingId: 'offering-123',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'user-123'
  };

  const mockWorkingBackwards: WorkingBackwardsAnalysis = {
    id: 'wb-123',
    cvpId: 'cvp-123',
    title: 'Enterprise Migration Working Backwards',
    postIts: [
      { 
        id: '1', 
        analysisId: 'wb-123',
        question: 'customer' as any, 
        content: 'Large enterprises (1000+ employees) with complex on-premises infrastructure looking to migrate to AWS for cost optimization, scalability, and innovation acceleration',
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
        analysisId: 'wb-123',
        question: 'problem' as any, 
        content: 'Current migration processes are taking 12-18 months, causing significant business disruption, high costs, and delayed time-to-value. Manual processes are error-prone and require extensive specialized expertise.',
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
        analysisId: 'wb-123',
        question: 'big_idea' as any, 
        content: 'AI-powered automated migration platform that reduces migration time by 70% while ensuring zero downtime and automatic optimization for cloud-native architectures.',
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
        analysisId: 'wb-123',
        question: 'validation' as any, 
        content: 'Integrated platform combining AWS Migration Hub, Database Migration Service, and proprietary AI algorithms for automated discovery, assessment, migration planning, and execution with continuous monitoring.',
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
        analysisId: 'wb-123',
        question: 'experience' as any, 
        content: '70% faster migration, 50% cost reduction, zero downtime, automatic rightsizing, built-in security compliance, and 24/7 monitoring with predictive issue resolution.',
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
      }
    ],
    connections: [],
    currentStep: 'customer',
    isCompleted: true,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'user-123'
  };

  const mockPackagedOffering: PackagedOffering = {
    id: 'offering-123',
    name: 'Cloud Migration Accelerator',
    description: 'Complete end-to-end cloud migration solution with AI-powered automation',
    status: 'active',
    services: [
      'AWS Migration Hub',
      'Database Migration Service',
      'Application Migration Service',
      'CloudFormation',
      'Systems Manager'
    ],
    benefits: [
      'Accelerated migration timeline',
      'Reduced operational risk',
      'Cost optimization',
      'Zero downtime migration',
      'Automated compliance validation'
    ],
    targetAudience: ['Enterprise customers with complex on-premises infrastructure'],
    version: '1.0',
    category: 'Migration',
    features: ['AI-powered automation', 'Zero downtime', 'Compliance validation'],
    prerequisites: ['AWS Account', 'On-premises infrastructure assessment'],
    tags: ['migration', 'ai', 'enterprise'],
    customerReferenceIds: ['ref-1', 'ref-2'],
    deliverables: ['Migration Plan', 'Automated Scripts', 'Documentation'],
    duration: { min: 3, max: 6, unit: 'months' },
    pricing: { model: 'custom', description: 'Contact for pricing' },
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'user-123'
  };

  const mockBedrockModels: BedrockModel[] = [
    {
      id: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
      name: 'Claude 3.5 Sonnet v2',
      provider: 'Anthropic',
      description: 'Advanced AI model for text generation',
      maxTokens: 200000,
      supportsStreaming: true
    }
  ];

  const mockGeneratedNarrative: Narrative = {
    id: 'narrative-123',
    version: 1,
    cvpId: 'cvp-123',
    content: `# Press Release: Revolutionary Enterprise Cloud Migration Solution

**FOR IMMEDIATE RELEASE**

## AWS Alliance Partner Launches AI-Powered Migration Platform That Reduces Enterprise Migration Time by 70%

*New Cloud Migration Accelerator eliminates traditional migration bottlenecks while ensuring zero downtime and automatic optimization*

**Seattle, WA** - Today, our AWS Alliance Partner announced the launch of the Cloud Migration Accelerator, a groundbreaking AI-powered platform that transforms how large enterprises migrate to AWS. This revolutionary solution addresses the critical challenge of lengthy, complex migration processes that have historically prevented organizations from fully realizing cloud benefits.

### The Challenge

Large enterprises with complex on-premises infrastructure face significant obstacles in their cloud transformation journey. Current migration processes are taking 12-18 months, causing substantial business disruption, high costs, and delayed time-to-value. Manual processes are error-prone and require extensive specialized expertise, creating bottlenecks that prevent organizations from achieving their digital transformation goals.

### The Solution

The Cloud Migration Accelerator introduces an AI-powered automated migration platform that reduces migration time by 70% while ensuring zero downtime and automatic optimization for cloud-native architectures. This innovative solution integrates AWS Migration Hub, Database Migration Service, and proprietary AI algorithms for automated discovery, assessment, migration planning, and execution with continuous monitoring.

"This platform represents a paradigm shift in how enterprises approach cloud migration," said [Alliance Lead Name], [Title]. "By combining AWS native services with our proprietary AI algorithms, we've eliminated the traditional bottlenecks that have made enterprise migration such a complex and time-consuming process."

### Key Benefits

The Cloud Migration Accelerator delivers unprecedented value to enterprise customers:

- **70% Faster Migration**: Reduce migration timelines from 12-18 months to 3-6 months
- **50% Cost Reduction**: Optimize costs through automated rightsizing and resource optimization
- **Zero Downtime**: Seamless migration with continuous business operations
- **Automatic Rightsizing**: AI-powered optimization for cloud-native performance
- **Built-in Security Compliance**: Automated validation against industry standards
- **24/7 Monitoring**: Predictive issue resolution and continuous optimization

### Technology Integration

The solution seamlessly integrates with core AWS services including Migration Hub, Database Migration Service, Application Migration Service, CloudFormation, and Systems Manager. This comprehensive approach ensures that every aspect of the migration process is automated, monitored, and optimized.

### Availability

The Cloud Migration Accelerator is available immediately to enterprise customers through our AWS Alliance Partner program. Organizations interested in accelerating their cloud transformation can contact our migration specialists for a comprehensive assessment and customized migration strategy.

### About the Partnership

As a premier AWS Alliance Partner, we specialize in helping enterprises unlock the full potential of cloud computing through innovative solutions and expert guidance. Our deep expertise in AWS services combined with proprietary AI technology enables us to deliver migration solutions that were previously impossible.

### Contact Information

For more information about the Cloud Migration Accelerator:
- Email: migrations@partner.com
- Phone: 1-800-MIGRATE
- Website: www.partner.com/migration-accelerator

---

*This press release contains forward-looking statements about our migration platform and expected benefits. Actual results may vary based on specific customer environments and requirements.*`,
    createdAt: '2024-01-01T10:00:00Z',
    updatedAt: '2024-01-01T10:00:00Z',
    createdBy: 'user-123',
    isGenerated: true
  };

  const mockNarrativeResponse: NarrativeResponse = {
    narrative: mockGeneratedNarrative,
    versions: [
      {
        id: 'narrative-123',
        version: 1,
        createdAt: '2024-01-01T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      }
    ],
    sourceType: 'cvp',
    sourceName: 'Test CVP'
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock page store
    vi.mocked(require('$app/stores').page).subscribe = vi.fn((callback) => {
      callback({ params: { id: 'cvp-123' } });
      return () => {};
    });
    
    // Mock CVP store
    vi.mocked(selectedCVP).subscribe = vi.fn((callback) => {
      callback(mockCVP);
      return () => {};
    });
    
    vi.mocked(cvpStore).subscribe = vi.fn((callback) => {
      callback({ 
        items: [mockCVP], 
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
        filters: { search: '', status: '' },
        error: null, 
        loading: false 
      });
      return () => {};
    });
    
    // Mock Working Backwards store
    vi.mocked(workingBackwardsStore).subscribe = vi.fn((callback) => {
      callback({ 
        currentAnalysis: mockWorkingBackwards,
        loadedCvpId: 'cvp-123',
        postIts: mockWorkingBackwards.postIts,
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
      timestamp: '2024-01-01T00:00:00Z'
    });
    
    vi.mocked(bedrockService.getAvailableModels).mockResolvedValue(mockBedrockModels);
    vi.mocked(bedrockService.organizeModelsByProvider).mockReturnValue({
      'Anthropic': mockBedrockModels
    });
    vi.mocked(bedrockService.findDefaultModel).mockReturnValue(mockBedrockModels[0]);
    
    vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
    vi.mocked(narrativeService.generateNarrative).mockResolvedValue(mockNarrativeResponse);
    vi.mocked(narrativeService.downloadDocx).mockResolvedValue(undefined);
    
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

  describe('Complete Workflow Tests', () => {
    it('should complete full narrative generation workflow', async () => {
      render(CVPPage);

      // 1. Vérifier que la page se charge correctement
      await waitFor(() => {
        expect(screen.getByText('Détails de la CVP')).toBeInTheDocument();
        expect(screen.getByText('Enterprise Cloud Migration Solution')).toBeInTheDocument();
      });

      // 2. Vérifier que la section Working Backwards est affichée
      expect(screen.getByText('Analyse Working Backwards')).toBeInTheDocument();

      // 3. Vérifier que la section Narrative est affichée (données complètes)
      expect(screen.getByText('Narrative CVP')).toBeInTheDocument();
      expect(screen.getByText('Document de synthèse basé sur l\'analyse Working Backwards')).toBeInTheDocument();

      // 4. Vérifier que le bouton de génération est présent
      await waitFor(() => {
        expect(screen.getByText('Générer')).toBeInTheDocument();
      });

      // 5. Générer un narrative
      const generateButton = screen.getByText('Générer');
      fireEvent.click(generateButton);

      // 6. Vérifier que la génération est appelée avec les bons paramètres
      await waitFor(() => {
        expect(vi.mocked(narrativeService.generateNarrative)).toHaveBeenCalledWith({
          userId: 'current-user',
          modelId: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
          cvpId: 'cvp-123'
        });
      });

      // 7. Simuler la réponse de génération
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [mockNarrativeResponse.versions[0]],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(mockNarrativeResponse);

      // 8. Vérifier que le contenu généré est affiché
      await waitFor(() => {
        expect(screen.getByText(/Press Release: Revolutionary Enterprise Cloud Migration Solution/)).toBeInTheDocument();
        expect(screen.getByText(/FOR IMMEDIATE RELEASE/)).toBeInTheDocument();
      });
    });

    it('should handle incomplete Working Backwards data workflow', async () => {
      // Simuler des données Working Backwards incomplètes
      vi.mocked(checkWorkingBackwardsCompleteness).mockReturnValue(false);
      vi.mocked(validateCVPNarrativePrerequisites).mockReturnValue({
        isValid: false,
        errors: [
          'L\'analyse Working Backwards doit contenir au moins 3 questions avec du contenu substantiel',
          'Il est recommandé de définir le client cible pour un narrative de qualité'
        ]
      });

      render(CVPPage);

      // 1. Vérifier que le placeholder est affiché
      await waitFor(() => {
        expect(screen.getByText('Narrative non disponible')).toBeInTheDocument();
        expect(screen.getByText('Complétez d\'abord l\'analyse Working Backwards')).toBeInTheDocument();
      });

      // 2. Vérifier que les erreurs spécifiques sont affichées
      expect(screen.getByText('L\'analyse Working Backwards doit contenir au moins 3 questions avec du contenu substantiel')).toBeInTheDocument();
      expect(screen.getByText('Il est recommandé de définir le client cible pour un narrative de qualité')).toBeInTheDocument();

      // 3. Vérifier l'état des données
      expect(screen.getByText('CVP disponible')).toBeInTheDocument();
      expect(screen.getByText('Analyse Working Backwards créée')).toBeInTheDocument();
      expect(screen.getByText('Contenu suffisant manquant')).toBeInTheDocument();
      expect(screen.getByText('Offre packagée associée')).toBeInTheDocument();

      // 4. Tester le bouton "Compléter l'analyse"
      const completeButton = screen.getByText('Compléter l\'analyse');
      expect(completeButton.getAttribute('href')).toBe('/dashboard/cvp/cvp-123/working-backwards');

      // 5. Tester le bouton "Voir l'analyse ci-dessus"
      const scrollButton = screen.getByText('Voir l\'analyse ci-dessus');
      
      // Mock scrollIntoView
      const mockScrollIntoView = vi.fn();
      Element.prototype.scrollIntoView = mockScrollIntoView;
      
      fireEvent.click(scrollButton);
      
      expect(mockScrollIntoView).toHaveBeenCalledWith({
        behavior: 'smooth',
        block: 'start'
      });
    });

    it('should handle narrative actions workflow', async () => {
      // Simuler un narrative existant
      vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: [mockNarrativeResponse.versions[0]],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    });
      vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(mockNarrativeResponse);

      render(CVPPage);

      // Attendre que le narrative soit chargé
      await waitFor(() => {
        expect(screen.getByText(/Press Release: Revolutionary Enterprise Cloud Migration Solution/)).toBeInTheDocument();
      });

      // 1. Tester le téléchargement DOCX
      const downloadButton = screen.getByTitle('Télécharger DOCX');
      fireEvent.click(downloadButton);

      expect(vi.mocked(narrativeService.downloadDocx)).toHaveBeenCalledWith(
        mockGeneratedNarrative,
        'Enterprise Cloud Migration Solution'
      );

      // 2. Tester l'affichage du prompt
      const promptButton = screen.getByTitle('Voir le prompt');
      fireEvent.click(promptButton);

      await waitFor(() => {
        expect(vi.mocked(narrativeService.getLastPrompt)).toHaveBeenCalledWith('narrative-123');
      });

      // 3. Tester la suppression
      window.confirm = vi.fn(() => true);
      
      const deleteButton = screen.getByTitle('Supprimer le narrative');
      fireEvent.click(deleteButton);

      expect(vi.mocked(narrativeService.deleteNarrative)).toHaveBeenCalledWith('narrative-123');
    });

    it('should handle version management workflow', async () => {
      // Simuler plusieurs versions
      const multiVersionResponse: NarrativeResponse = {
        narrative: mockGeneratedNarrative,
        versions: [
          {
        id: 'narrative-123',
        version: 2,
        createdAt: '2024-01-02T10:00:00Z',
        isGenerated: true,
        createdBy: 'test-user'
      },
          {
        id: 'narrative-123',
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

      // Attendre que les versions soient chargées
      await waitFor(() => {
        expect(screen.getByText('Version:')).toBeInTheDocument();
        expect(screen.getByText('2')).toBeInTheDocument(); // Badge de comptage
      });

      // 1. Tester la navigation vers la version précédente
      const previousButton = screen.getByTitle('Version précédente');
      fireEvent.click(previousButton);

      expect(vi.mocked(narrativeService.getNarrativeVersion)).toHaveBeenCalledWith('narrative-123', 1);

      // 2. Tester la sélection de version via dropdown
      const versionSelect = screen.getByRole('combobox');
      fireEvent.change(versionSelect, { target: { value: '0' } });

      expect(vi.mocked(narrativeService.getNarrativeVersion)).toHaveBeenCalledWith('narrative-123', 2);
    });
  });

  describe('Data Integration Tests', () => {
    it('should integrate all data sources correctly', async () => {
      render(CVPPage);

      // Vérifier que toutes les données sont chargées
      await waitFor(() => {
        expect(vi.mocked(cvpActions.loadCVP)).toHaveBeenCalledWith('cvp-123');
        expect(vi.mocked(workingBackwardsActions.loadAnalysisByCvpId)).toHaveBeenCalledWith('cvp-123');
        expect(vi.mocked(packagedOfferingsService.getPackagedOffering)).toHaveBeenCalledWith('offering-123');
      });

      // Vérifier que les validations sont appelées avec toutes les données
      expect(vi.mocked(validateCVPNarrativePrerequisites)).toHaveBeenCalledWith(
        mockCVP,
        mockWorkingBackwards,
        mockPackagedOffering
      );
    });

    it('should handle missing packaged offering gracefully', async () => {
      // Simuler une CVP sans offre packagée
      const cvpWithoutOffering = { ...mockCVP, packagedOfferingId: undefined };
      vi.mocked(selectedCVP).subscribe = vi.fn((callback) => {
        callback(cvpWithoutOffering);
        return () => {};
      });

      render(CVPPage);

      await waitFor(() => {
        expect(screen.getByText('Offre packagée optionnelle')).toBeInTheDocument();
      });

      // Vérifier que la validation est appelée sans offre packagée
      expect(vi.mocked(validateCVPNarrativePrerequisites)).toHaveBeenCalledWith(
        cvpWithoutOffering,
        mockWorkingBackwards,
        null
      );
    });

    it('should handle data loading errors', async () => {
      // Simuler une erreur de chargement de l'offre packagée
      vi.mocked(packagedOfferingsService.getPackagedOffering).mockRejectedValue(
        new Error('Failed to load packaged offering')
      );

      render(CVPPage);

      // L'erreur devrait être gérée silencieusement
      await waitFor(() => {
        expect(screen.getByText('Offre packagée optionnelle')).toBeInTheDocument();
      });
    });
  });

  describe('Performance and Optimization Tests', () => {
    it('should not reload data unnecessarily', async () => {
      const { rerender } = render(CVPPage);

      // Premier rendu
      expect(vi.mocked(cvpActions.loadCVP)).toHaveBeenCalledTimes(1);
      expect(vi.mocked(packagedOfferingsService.getPackagedOffering)).toHaveBeenCalledTimes(1);

      // Re-rendu sans changement
      rerender({});

      // Ne devrait pas recharger
      expect(vi.mocked(cvpActions.loadCVP)).toHaveBeenCalledTimes(1);
      expect(vi.mocked(packagedOfferingsService.getPackagedOffering)).toHaveBeenCalledTimes(1);
    });

    it('should handle concurrent data loading', async () => {
      render(CVPPage);

      // Vérifier que les chargements sont initiés en parallèle
      await waitFor(() => {
        expect(vi.mocked(cvpActions.loadCVP)).toHaveBeenCalled();
        expect(vi.mocked(workingBackwardsActions.loadAnalysisByCvpId)).toHaveBeenCalled();
        expect(vi.mocked(packagedOfferingsService.getPackagedOffering)).toHaveBeenCalled();
      });
    });
  });

  describe('User Experience Tests', () => {
    it('should provide clear feedback during operations', async () => {
      render(CVPPage);

      // Vérifier les états de chargement
      await waitFor(() => {
        expect(screen.getByText('Générer')).toBeInTheDocument();
      });

      // Simuler la génération
      const generateButton = screen.getByText('Générer');
      fireEvent.click(generateButton);

      // Vérifier l'état de chargement pendant la génération
      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('should maintain visual consistency', async () => {
      render(CVPPage);

      await waitFor(() => {
        // Vérifier que toutes les sections ont le même style de base
        const sections = screen.getAllByText(/Analyse Working Backwards|Narrative CVP/).map(
          el => el.closest('.bg-white')
        );

        sections.forEach(section => {
          expect(section).toHaveClass('rounded-lg', 'shadow-sm', 'border', 'border-gray-200', 'p-6');
        });
      });
    });

    it('should provide helpful guidance for incomplete data', async () => {
      vi.mocked(checkWorkingBackwardsCompleteness).mockReturnValue(false);

      render(CVPPage);

      await waitFor(() => {
        // Vérifier les messages d'aide
        expect(screen.getByText('Complétez d\'abord l\'analyse Working Backwards')).toBeInTheDocument();
        expect(screen.getByText('Le narrative nécessite une analyse Working Backwards avec au moins 3 questions renseignées pour générer un contenu de qualité.')).toBeInTheDocument();
        
        // Vérifier les boutons d'action
        expect(screen.getByText('Compléter l\'analyse')).toBeInTheDocument();
        expect(screen.getByText('Voir l\'analyse ci-dessus')).toBeInTheDocument();
      });
    });
  });
});