import { NarrativeGenerationService } from '../../../../src/domains/narratives/services/narrative-generation.service';
import { bedrockService } from '../../../../src/domains/narratives/services/bedrock.service';
import { promptBuilderService } from '../../../../src/domains/narratives/services/prompt-builder.service';
import { sourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { validationService } from '../../../../src/domains/narratives/services/validation.service';
import { SourceType, SourceData } from '../../../../src/domains/narratives/types/narrative.types';

// Mock des services
jest.mock('../../../../src/domains/narratives/services/bedrock.service', () => ({
  bedrockService: {
    generateText: jest.fn(),
    isConfigured: jest.fn()
  }
}));

jest.mock('../../../../src/domains/narratives/services/prompt-builder.service', () => ({
  promptBuilderService: {
    buildNarrativePrompt: jest.fn()
  }
}));

jest.mock('../../../../src/domains/narratives/services/source-data.service', () => ({
  sourceDataService: {
    getSourceData: jest.fn()
  }
}));

jest.mock('../../../../src/domains/narratives/services/validation.service', () => ({
  validationService: {
    validateSourceData: jest.fn()
  }
}));

// Mock de uuid
jest.mock('uuid', () => ({
  v4: jest.fn(() => 'mock-uuid')
}));

describe('NarrativeGenerationService', () => {
  let service: NarrativeGenerationService;
  const mockBedrockService = bedrockService as jest.Mocked<typeof bedrockService>;
  const mockPromptBuilderService = promptBuilderService as jest.Mocked<typeof promptBuilderService>;
  const mockSourceDataService = sourceDataService as jest.Mocked<typeof sourceDataService>;
  const mockValidationService = validationService as jest.Mocked<typeof validationService>;

  beforeEach(() => {
    // Réinitialiser les mocks
    jest.clearAllMocks();
    
    // Créer une nouvelle instance du service
    service = new NarrativeGenerationService();
    
    // Configurer les mocks avec des valeurs par défaut
    mockValidationService.validateSourceData.mockResolvedValue({ isValid: true });
    mockSourceDataService.getSourceData.mockResolvedValue({
      id: 'source-123',
      name: 'Test Source',
      description: 'Test Description',
      data: {}
    });
    mockPromptBuilderService.buildNarrativePrompt.mockReturnValue('Test prompt');
    mockBedrockService.isConfigured.mockReturnValue(true);
    mockBedrockService.generateText.mockResolvedValue('Generated narrative content');
  });

  describe('generateNarrative', () => {
    it('should generate a narrative for a solution matrix', async () => {
      // Appeler la méthode
      const result = await service.generateNarrative('solution-matrix', 'matrix-123', 'user-123');
      
      // Vérifier que les services ont été appelés correctement
      expect(mockValidationService.validateSourceData).toHaveBeenCalledWith('solution-matrix', 'matrix-123');
      expect(mockSourceDataService.getSourceData).toHaveBeenCalledWith(SourceType.SOLUTION_MATRIX, 'matrix-123');
      expect(mockPromptBuilderService.buildNarrativePrompt).toHaveBeenCalled();
      expect(mockBedrockService.isConfigured).toHaveBeenCalled();
      expect(mockBedrockService.generateText).toHaveBeenCalledWith('Test prompt');
      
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
      expect(mockValidationService.validateSourceData).toHaveBeenCalledWith('cvp', 'cvp-123');
      expect(mockSourceDataService.getSourceData).toHaveBeenCalledWith(SourceType.CVP, 'cvp-123');
      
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
      mockValidationService.validateSourceData.mockResolvedValue({
        isValid: false,
        errorCode: 'SOURCE_INCOMPLETE',
        errorMessage: 'Les données de la source sont incomplètes'
      });
      
      // Vérifier que la méthode lance une erreur
      await expect(service.generateNarrative('solution-matrix', 'matrix-123', 'user-123'))
        .rejects
        .toThrow('Validation échouée: Les données de la source sont incomplètes');
      
      // Vérifier que les autres services n'ont pas été appelés
      expect(mockSourceDataService.getSourceData).not.toHaveBeenCalled();
      expect(mockPromptBuilderService.buildNarrativePrompt).not.toHaveBeenCalled();
      expect(mockBedrockService.generateText).not.toHaveBeenCalled();
    });

    it('should throw an error when Bedrock is not configured', async () => {
      // Configurer le mock pour simuler une configuration manquante
      mockBedrockService.isConfigured.mockReturnValue(false);
      
      // Vérifier que la méthode lance une erreur
      await expect(service.generateNarrative('solution-matrix', 'matrix-123', 'user-123'))
        .rejects
        .toThrow('Le service Amazon Bedrock n\'est pas correctement configuré');
      
      // Vérifier que generateText n'a pas été appelé
      expect(mockBedrockService.generateText).not.toHaveBeenCalled();
    });

    it('should handle errors during text generation', async () => {
      // Configurer le mock pour lancer une erreur
      mockBedrockService.generateText.mockRejectedValue(new Error('Bedrock API error'));
      
      // Vérifier que la méthode lance une erreur
      await expect(service.generateNarrative('solution-matrix', 'matrix-123', 'user-123'))
        .rejects
        .toThrow('Impossible de générer le narrative');
    });
  });
});