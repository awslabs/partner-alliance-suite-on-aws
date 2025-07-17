import { PromptBuilderService } from '../../../../src/domains/narratives/services/prompt-builder.service';
import { narrativeConfigService } from '../../../../src/domains/narratives/config/narrative-config';
import { SourceType, SourceData, RoadmapData } from '../../../../src/domains/narratives/types/narrative.types';

// Mock du service de configuration
jest.mock('../../../../src/domains/narratives/config/narrative-config', () => {
  return {
    narrativeConfigService: {
      getFullConfig: jest.fn(),
      getRulesAsPrompt: jest.fn(),
      getAllSections: jest.fn(),
      getMaxLength: jest.fn(),
      getFormat: jest.fn()
    }
  };
});

describe('PromptBuilderService', () => {
  let service: PromptBuilderService;
  const mockNarrativeConfigService = narrativeConfigService as jest.Mocked<typeof narrativeConfigService>;

  beforeEach(() => {
    // Réinitialiser les mocks
    jest.clearAllMocks();
    
    // Configurer les mocks avec des valeurs par défaut
    mockNarrativeConfigService.getFullConfig.mockReturnValue({
      rules: ['Rule 1', 'Rule 2'],
      maxLength: 3500,
      format: 'markdown',
      structure: {
        sections: [
          { name: 'Section 1', required: true },
          { name: 'Section 2', required: false }
        ]
      }
    });
    
    mockNarrativeConfigService.getRulesAsPrompt.mockReturnValue('Rule 1\n- Rule 2');
    mockNarrativeConfigService.getAllSections.mockReturnValue([
      { name: 'Section 1', required: true },
      { name: 'Section 2', required: false }
    ]);
    mockNarrativeConfigService.getMaxLength.mockReturnValue(3500);
    mockNarrativeConfigService.getFormat.mockReturnValue('markdown');
    
    // Créer une nouvelle instance du service
    service = new PromptBuilderService();
  });

  describe('buildNarrativePrompt', () => {
    it('should build a complete prompt for solution matrix', () => {
      // Créer des données de test pour une matrice de solutions
      const mockSourceData: SourceData = {
        id: 'matrix-123',
        name: 'Test Matrix',
        description: 'Test Description',
        data: {
          verticalHeaders: ['Row 1', 'Row 2'],
          horizontalHeaders: ['Col 1', 'Col 2'],
          cells: {
            '0-0': 'Cell 0-0',
            '0-1': 'Cell 0-1',
            '1-0': 'Cell 1-0'
          },
          status: 'active'
        },
        roadmap: {
          workstreams: [
            {
              id: 'ws-1',
              name: 'Workstream 1',
              description: 'Description 1',
              activities: [
                {
                  id: 'act-1',
                  name: 'Activity 1',
                  description: 'Activity Description',
                  startDate: '2023-02-01',
                  endDate: '2023-03-01'
                }
              ]
            }
          ],
          milestones: [
            {
              id: 'ms-1',
              name: 'Milestone 1',
              description: 'Milestone Description',
              targetDate: '2023-03-15',
              workstreamId: 'ws-1'
            }
          ]
        }
      };

      // Appeler la méthode
      const prompt = service.buildNarrativePrompt(mockSourceData, SourceType.SOLUTION_MATRIX);

      // Vérifier que le prompt contient toutes les sections attendues
      expect(prompt).toContain('Vous êtes un expert en rédaction');
      expect(prompt).toContain('RÈGLES À SUIVRE');
      expect(prompt).toContain('Rule 1');
      expect(prompt).toContain('STRUCTURE REQUISE');
      expect(prompt).toContain('Section 1 (OBLIGATOIRE)');
      expect(prompt).toContain('Section 2 (optionnel)');
      expect(prompt).toContain('CONTRAINTES');
      expect(prompt).toContain('Format de sortie: markdown');
      expect(prompt).toContain('Longueur maximale: 3500');
      expect(prompt).toContain('DONNÉES DE LA SOURCE');
      expect(prompt).toContain('Test Matrix');
      expect(prompt).toContain('Test Description');
      expect(prompt).toContain('STRUCTURE DE LA MATRICE');
      expect(prompt).toContain('Row 1');
      expect(prompt).toContain('Col 1');
      expect(prompt).toContain('Cell 0-0');
      expect(prompt).toContain('DONNÉES DE LA ROADMAP');
      expect(prompt).toContain('Workstream 1');
      expect(prompt).toContain('Activity 1');
      expect(prompt).toContain('Milestone 1');
      expect(prompt).toContain('Générez maintenant le narrative');
    });

    it('should build a complete prompt for CVP', () => {
      // Créer des données de test pour un CVP
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        description: 'Test Description',
        data: {
          problem: 'Customer problem',
          solution: 'Our solution',
          benefits: 'Key benefits',
          status: 'active'
        },
        roadmap: {
          workstreams: [
            {
              id: 'ws-1',
              name: 'Workstream 1',
              description: 'Description 1',
              activities: [
                {
                  id: 'act-1',
                  name: 'Activity 1',
                  description: 'Activity Description',
                  startDate: '2023-02-01',
                  endDate: '2023-03-01'
                }
              ]
            }
          ],
          milestones: [
            {
              id: 'ms-1',
              name: 'Milestone 1',
              description: 'Milestone Description',
              targetDate: '2023-03-15',
              workstreamId: 'ws-1'
            }
          ]
        }
      };

      // Appeler la méthode
      const prompt = service.buildNarrativePrompt(mockSourceData, SourceType.CVP);

      // Vérifier que le prompt contient toutes les sections attendues
      expect(prompt).toContain('Vous êtes un expert en rédaction');
      expect(prompt).toContain('CVP (Customer Value Proposition)');
      expect(prompt).toContain('RÈGLES À SUIVRE');
      expect(prompt).toContain('STRUCTURE REQUISE');
      expect(prompt).toContain('CONTRAINTES');
      expect(prompt).toContain('DONNÉES DE LA SOURCE');
      expect(prompt).toContain('Test CVP');
      expect(prompt).toContain('PROBLÈME CLIENT');
      expect(prompt).toContain('Customer problem');
      expect(prompt).toContain('SOLUTION PROPOSÉE');
      expect(prompt).toContain('Our solution');
      expect(prompt).toContain('BÉNÉFICES');
      expect(prompt).toContain('Key benefits');
      expect(prompt).toContain('DONNÉES DE LA ROADMAP');
      expect(prompt).toContain('Workstream 1');
      expect(prompt).toContain('Milestone 1');
    });

    it('should handle missing roadmap data', () => {
      // Créer des données de test sans roadmap
      const mockSourceData: SourceData = {
        id: 'matrix-123',
        name: 'Test Matrix',
        description: 'Test Description',
        data: {
          verticalHeaders: ['Row 1', 'Row 2'],
          horizontalHeaders: ['Col 1', 'Col 2'],
          cells: { '0-0': 'Cell 0-0' },
          status: 'active'
        }
      };

      // Appeler la méthode
      const prompt = service.buildNarrativePrompt(mockSourceData, SourceType.SOLUTION_MATRIX);

      // Vérifier que le prompt contient un message pour la roadmap manquante
      expect(prompt).toContain('DONNÉES DE LA ROADMAP');
      expect(prompt).toContain('Aucune donnée de roadmap disponible');
    });

    it('should handle errors during prompt building', () => {
      // Configurer le mock pour lancer une erreur
      mockNarrativeConfigService.getFullConfig.mockImplementationOnce(() => {
        throw new Error('Configuration error');
      });

      // Créer des données de test
      const mockSourceData: SourceData = {
        id: 'matrix-123',
        name: 'Test Matrix',
        description: 'Test Description',
        data: {}
      };

      // Vérifier que la méthode lance une erreur
      expect(() => service.buildNarrativePrompt(mockSourceData, SourceType.SOLUTION_MATRIX))
        .toThrow('Impossible de construire le prompt');
    });
  });
});