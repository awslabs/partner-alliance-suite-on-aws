import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';

// Mock des services
const mockValidateSourceData = jest.fn();
const mockGetSourceData = jest.fn();
const mockBuildNarrativePrompt = jest.fn();
const mockIsConfigured = jest.fn();
const mockGenerateText = jest.fn();
const mockUuidV4 = jest.fn();

// Créer une version simplifiée du service de génération de narratives
class SimpleNarrativeGenerationService {
  /**
   * Génère un narrative pour une matrice de solutions ou un CVP
   * @param sourceType Type de source (solution-matrix ou cvp)
   * @param sourceId Identifiant de la source
   * @param userId Identifiant de l'utilisateur qui génère le narrative
   * @returns Le narrative généré
   */
  public async generateNarrative(sourceType: string, sourceId: string, userId: string) {
    try {
      // Valider les données de la source
      const validationResult = await mockValidateSourceData(sourceType, sourceId);
      
      if (!validationResult.isValid) {
        throw new Error(`Validation échouée: ${validationResult.errorMessage}`);
      }
      
      // Vérifier que le service Bedrock est configuré
      if (!mockIsConfigured()) {
        throw new Error('Le service Amazon Bedrock n\'est pas correctement configuré');
      }
      
      // Récupérer les données de la source
      const sourceTypeEnum = sourceType === 'solution-matrix' ? SourceType.SOLUTION_MATRIX : SourceType.CVP;
      const sourceData = await mockGetSourceData(sourceTypeEnum, sourceId);
      
      // Construire le prompt
      const prompt = mockBuildNarrativePrompt(sourceType, sourceData);
      
      // Générer le texte avec Bedrock
      const content = await mockGenerateText(prompt);
      
      // Créer le narrative
      const now = new Date().toISOString();
      const narrative = {
        id: mockUuidV4(),
        version: 1,
        content,
        createdAt: now,
        updatedAt: now,
        createdBy: userId,
        isGenerated: true
      };
      
      // Ajouter l'ID de la source selon le type
      if (sourceType === 'solution-matrix') {
        return {
          ...narrative,
          solutionMatrixId: sourceId
        };
      } else {
        return {
          ...narrative,
          cvpId: sourceId
        };
      }
    } catch (error) {
      console.error('Erreur lors de la génération du narrative:', error);
      
      if (error instanceof Error && error.message.includes('Validation échouée')) {
        throw error;
      }
      
      throw new Error(`Impossible de générer le narrative: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }
}

describe('SimpleNarrativeGenerationService', () => {
  let service: SimpleNarrativeGenerationService;

  beforeEach(() => {
    // Réinitialiser les mocks
    jest.clearAllMocks();
    
    // Créer une nouvelle instance du service
    service = new SimpleNarrativeGenerationService();
    
    // Configurer les mocks avec des valeurs par défaut
    mockValidateSourceData.mockResolvedValue({ isValid: true });
    mockGetSourceData.mockResolvedValue({
      id: 'source-123',
      name: 'Test Source',
      description: 'Test Description',
      data: {}
    });
    mockBuildNarrativePrompt.mockReturnValue('Test prompt');
    mockIsConfigured.mockReturnValue(true);
    mockGenerateText.mockResolvedValue('Generated narrative content');
    mockUuidV4.mockReturnValue('mock-uuid');
  });

  describe('generateNarrative', () => {
    it('should generate a narrative for a solution matrix', async () => {
      // Appeler la méthode
      const result = await service.generateNarrative('solution-matrix', 'matrix-123', 'user-123');
      
      // Vérifier que les services ont été appelés correctement
      expect(mockValidateSourceData).toHaveBeenCalledWith('solution-matrix', 'matrix-123');
      expect(mockGetSourceData).toHaveBeenCalledWith(SourceType.SOLUTION_MATRIX, 'matrix-123');
      expect(mockBuildNarrativePrompt).toHaveBeenCalled();
      expect(mockIsConfigured).toHaveBeenCalled();
      expect(mockGenerateText).toHaveBeenCalledWith('Test prompt');
      
      // Vérifier le résultat
      expect(result).toEqual({
        id: 'mock-uuid',
        version: 1,
        solutionMatrixId: 'matrix-123',
        content: 'Generated narrative content',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
        createdBy: 'user-123',
        isGenerated: true
      });
    });

    it('should generate a narrative for a CVP', async () => {
      // Appeler la méthode
      const result = await service.generateNarrative('cvp', 'cvp-123', 'user-123');
      
      // Vérifier que les services ont été appelés correctement
      expect(mockValidateSourceData).toHaveBeenCalledWith('cvp', 'cvp-123');
      expect(mockGetSourceData).toHaveBeenCalledWith(SourceType.CVP, 'cvp-123');
      
      // Vérifier le résultat
      expect(result).toEqual({
        id: 'mock-uuid',
        version: 1,
        cvpId: 'cvp-123',
        content: 'Generated narrative content',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
        createdBy: 'user-123',
        isGenerated: true
      });
    });

    it('should throw an error when validation fails', async () => {
      // Configurer le mock pour simuler un échec de validation
      mockValidateSourceData.mockResolvedValue({
        isValid: false,
        errorMessage: 'Les données de la source sont incomplètes'
      });
      
      // Vérifier que la méthode lance une erreur
      await expect(service.generateNarrative('solution-matrix', 'matrix-123', 'user-123'))
        .rejects
        .toThrow('Validation échouée: Les données de la source sont incomplètes');
      
      // Vérifier que les autres services n'ont pas été appelés
      expect(mockGetSourceData).not.toHaveBeenCalled();
      expect(mockBuildNarrativePrompt).not.toHaveBeenCalled();
      expect(mockGenerateText).not.toHaveBeenCalled();
    });

    it('should throw an error when Bedrock is not configured', async () => {
      // Configurer le mock pour simuler une configuration manquante
      mockIsConfigured.mockReturnValue(false);
      
      // Vérifier que la méthode lance une erreur
      await expect(service.generateNarrative('solution-matrix', 'matrix-123', 'user-123'))
        .rejects
        .toThrow('Le service Amazon Bedrock n\'est pas correctement configuré');
      
      // Vérifier que generateText n'a pas été appelé
      expect(mockGenerateText).not.toHaveBeenCalled();
    });

    it('should handle errors during text generation', async () => {
      // Configurer le mock pour lancer une erreur
      mockGenerateText.mockRejectedValue(new Error('Bedrock API error'));
      
      // Vérifier que la méthode lance une erreur
      await expect(service.generateNarrative('solution-matrix', 'matrix-123', 'user-123'))
        .rejects
        .toThrow('Impossible de générer le narrative');
    });
  });
});