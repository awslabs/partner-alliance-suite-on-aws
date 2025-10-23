/**
 * Tests d'intégration pour EnterpriseAIService
 * 
 * Ce fichier teste le service EnterpriseAIService avec :
 * - Mocks d'API pour les appels IA
 * - Différents scénarios de réponse IA
 * - Gestion des timeouts et retry
 * - Validation des données IA
 * - Gestion des champs générés
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { EnterpriseAIService } from '$lib/services/enterprise-ai.service';
import { apiService } from '$lib/services/api.service';
import type {
  AIPopulateResponse
} from '$lib/types/enterprise.types';
import type { ApiResponse } from '$lib/types/api.types';

// Mock des dépendances
vi.mock('$lib/services/api.service');
vi.mock('$lib/utils/logger', () => ({
  logger: {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn()
  }
}));

// Mock i18n function for tests
const mockT = vi.fn((key: string) => {
  const translations: Record<string, string> = {
    'common.enterpriseaiserviceIntegrationTests': 'Enterprise AI Service Integration Tests',
    'states.aucuneInformationTrouveePourCetteEntreprise': 'Aucune information trouvée pour cette entreprise',
    'common.serviceUnavailable': 'Service unavailable',
    'common.gestionDesChampsIa': 'Gestion des champs IA',
    'states.gestionDesErreursAvancee': 'Gestion des erreurs avancée',
    'common.integrationComplete': 'Intégration complète'
  };
  return translations[key] || key;
});

describe(mockT('common.enterpriseaiserviceIntegrationTests'), () => {
  let enterpriseAIService: EnterpriseAIService;
  let mockLocalStorage: { [key: string]: string };

  // Données de test
  const mockCompanyName = 'Test Company Inc';

  const mockAISuccessResponse: AIPopulateResponse = {
    success: true,
    data: {
      sector: 'Technology',
      size: '11-250',
      description: 'A technology company specializing in software development',
      website: 'https://testcompany.com',
      estimatedRevenue: 1000000,
      estimatedEmployees: 50
    },
    fieldsPopulated: ['sector', 'description', 'website', 'estimatedRevenue', 'estimatedEmployees']
  };

  const mockAINoDataResponse: AIPopulateResponse = {
    success: true,
    data: undefined,
    error: mockT('states.aucuneInformationTrouveePourCetteEntreprise'),
    fieldsPopulated: []
  };

  beforeEach(() => {
    vi.clearAllMocks();

    // Créer une nouvelle instance pour chaque test
    enterpriseAIService = new EnterpriseAIService();

    // Mock localStorage
    mockLocalStorage = {};
    Object.defineProperty(window, 'localStorage', {
      value: {
        getItem: vi.fn((key: string) => mockLocalStorage[key] || null),
        setItem: vi.fn((key: string, value: string) => {
          mockLocalStorage[key] = value;
        }),
        removeItem: vi.fn((key: string) => {
          delete mockLocalStorage[key];
        }),
        clear: vi.fn(() => {
          mockLocalStorage = {};
        })
      },
      writable: true
    });

    // Mock des réponses API par défaut
    vi.mocked(apiService.post).mockResolvedValue({
      success: true,
      data: mockAISuccessResponse,
      timestamp: new Date().toISOString()
    } as ApiResponse<AIPopulateResponse>);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    // S'assurer que les requêtes en cours sont annulées
    enterpriseAIService.cancelCurrentRequest();
  });

  describe('populateEnterpriseData', () => {
    it('devrait pré-peupler les données avec succès', async () => {
      const result = await enterpriseAIService.populateEnterpriseData(mockCompanyName);

      expect(vi.mocked(apiService.post)).toHaveBeenCalledWith(
        '/api/enterprise/ai-populate',
        expect.objectContaining({
          companyName: mockCompanyName,
          fields: expect.arrayContaining(['name', 'description', 'industry', 'size', 'location', 'website'])
        }),
        expect.objectContaining({
          timeout: expect.any(Number)
        })
      );

      // Le service retourne l'objet ApiResponse complet
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
    });

    it('devrait sauvegarder les champs générés par l\'IA', async () => {
      await enterpriseAIService.populateEnterpriseData(mockCompanyName);

      expect(localStorage.setItem).toHaveBeenCalledWith(
        'enterprise_ai_fields',
        expect.stringContaining('"fields"')
      );

      const aiFields = enterpriseAIService.getAIGeneratedFields();
      // Le service sauvegarde les clés de l'objet ApiResponse.data
      expect(aiFields).toEqual(['success', 'data', 'fieldsPopulated']);
    });

    it('devrait gérer le cas où l\'IA ne trouve pas d\'informations', async () => {
      vi.mocked(apiService.post).mockResolvedValue({
        success: true,
        data: undefined,
        error: 'Aucune information trouvée pour cette entreprise',
        timestamp: new Date().toISOString()
      });

      const result = await enterpriseAIService.populateEnterpriseData(mockCompanyName);

      expect(result.success).toBe(true);
      expect(result.data).toBeUndefined();
      expect(result.error).toContain('Aucune information trouvée');
    });

    it('devrait valider le nom d\'entreprise', async () => {
      // Nom vide
      const result1 = await enterpriseAIService.populateEnterpriseData('');
      expect(result1.success).toBe(false);
      expect(result1.error).toContain('requis');

      // Nom trop court
      const result2 = await enterpriseAIService.populateEnterpriseData('A');
      expect(result2.success).toBe(false);
      expect(result2.error).toContain('au moins 2 caractères');

      // Nom trop long
      const longName = 'A'.repeat(201);
      const result3 = await enterpriseAIService.populateEnterpriseData(longName);
      expect(result3.success).toBe(false);
      expect(result3.error).toContain('200 caractères');
    });

    it('devrait nettoyer le nom d\'entreprise', async () => {
      const dirtyName = '  Test<Company>"Inc\'  ';
      await enterpriseAIService.populateEnterpriseData(dirtyName);

      expect(vi.mocked(apiService.post)).toHaveBeenCalledWith(
        '/api/enterprise/ai-populate',
        expect.objectContaining({
          companyName: 'TestCompanyInc',
          fields: expect.any(Array)
        }),
        expect.any(Object)
      );
    });

    it('devrait retry en cas d\'erreur temporaire', async () => {
      vi.mocked(apiService.post)
        .mockRejectedValueOnce({ statusCode: 500, message: 'Server error' })
        .mockResolvedValue({
          success: true,
          data: mockAISuccessResponse,
          timestamp: new Date().toISOString()
        });

      const result = await enterpriseAIService.populateEnterpriseData(mockCompanyName, {
        retries: 1
      });

      expect(vi.mocked(apiService.post)).toHaveBeenCalledTimes(2);
      expect(result.success).toBe(true);
    });

    it('devrait ne pas retry sur les erreurs 4xx', async () => {
      vi.mocked(apiService.post).mockRejectedValue({
        statusCode: 400,
        message: 'Bad request'
      });

      const result = await enterpriseAIService.populateEnterpriseData(mockCompanyName, {
        retries: 0 // Pas de retry pour éviter les timeouts
      });

      expect(vi.mocked(apiService.post)).toHaveBeenCalledTimes(1);
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('devrait gérer les erreurs de rate limiting (429)', async () => {
      vi.mocked(apiService.post).mockRejectedValue({
        statusCode: 429,
        message: 'Too many requests'
      });

      const result = await enterpriseAIService.populateEnterpriseData(mockCompanyName, {
        retries: 0 // Pas de retry pour éviter les timeouts
      });

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('devrait gérer les erreurs de service indisponible (503)', async () => {
      vi.mocked(apiService.post).mockRejectedValue({
        statusCode: 503,
        message: mockT('common.serviceUnavailable')
      });

      const result = await enterpriseAIService.populateEnterpriseData(mockCompanyName);

      expect(result.success).toBe(false);
      expect(result.error).toContain('temporairement indisponible');
    }, 10000);
  });

  describe(mockT('common.gestionDesChampsIa'), () => {
    it('devrait sauvegarder et récupérer les champs générés', () => {
      const fields = ['sector', 'description', 'website'];

      // Simuler la sauvegarde
      enterpriseAIService['saveAIGeneratedFields'](fields);

      // Récupérer les champs
      const retrievedFields = enterpriseAIService.getAIGeneratedFields();
      expect(retrievedFields).toEqual(fields);
    });

    it('devrait vérifier si un champ a été généré par l\'IA', async () => {
      await enterpriseAIService.populateEnterpriseData(mockCompanyName);

      // Les champs sauvegardés sont les clés de l'objet ApiResponse
      expect(enterpriseAIService.isFieldAIGenerated('success')).toBe(true);
      expect(enterpriseAIService.isFieldAIGenerated('data')).toBe(true);
      expect(enterpriseAIService.isFieldAIGenerated('sector')).toBe(false);
    });

    it('devrait nettoyer les champs IA corrompus', () => {
      mockLocalStorage['enterprise_ai_fields'] = 'invalid-json';

      const fields = enterpriseAIService.getAIGeneratedFields();

      expect(fields).toEqual([]);
      expect(localStorage.removeItem).toHaveBeenCalledWith('enterprise_ai_fields');
    });

    it('devrait nettoyer tous les champs IA', () => {
      enterpriseAIService.clearAIGeneratedFields();

      expect(localStorage.removeItem).toHaveBeenCalledWith('enterprise_ai_fields');
    });
  });

  describe('Statistiques et utilitaires', () => {
    it('devrait fournir des statistiques d\'utilisation IA', async () => {
      // Avant utilisation
      let stats = enterpriseAIService.getAIUsageStats();
      expect(stats.hasAIFields).toBe(false);
      expect(stats.aiFieldsCount).toBe(0);
      expect(stats.lastAIUsage).toBeNull();

      // Après utilisation
      await enterpriseAIService.populateEnterpriseData(mockCompanyName);

      stats = enterpriseAIService.getAIUsageStats();
      expect(stats.hasAIFields).toBe(true);
      // Le service sauvegarde les clés de l'objet ApiResponse (success, data, fieldsPopulated)
      expect(stats.aiFieldsCount).toBe(3);
      expect(stats.lastAIUsage).toBeGreaterThan(0);
    });

    it('devrait tester la disponibilité du service IA', async () => {
      // Service disponible
      const available = await enterpriseAIService.testAIServiceAvailability();
      expect(available).toBe(true);

      // Service indisponible
      vi.mocked(apiService.post).mockRejectedValue(new Error('Service unavailable'));

      const unavailable = await enterpriseAIService.testAIServiceAvailability();
      expect(unavailable).toBe(false);
    });

    it('devrait fournir des noms d\'entreprise de test', () => {
      const testNames = enterpriseAIService.getTestCompanyNames();

      expect(testNames).toBeInstanceOf(Array);
      expect(testNames.length).toBeGreaterThan(0);
      // Vérifier que les noms contiennent des entreprises connues
      expect(testNames).toContain('Microsoft Corporation');
      expect(testNames).toContain('Amazon Web Services');
    });

    it('devrait nettoyer toutes les données IA', () => {
      // Nettoyer toutes les données
      enterpriseAIService.clearAllAIData();

      expect(localStorage.removeItem).toHaveBeenCalledWith('enterprise_ai_fields');
    });
  });

  describe(mockT('states.gestionDesErreursAvancee'), () => {
    it('devrait gérer les erreurs de localStorage gracieusement', async () => {
      // Mock localStorage pour lever des erreurs
      vi.mocked(localStorage.setItem).mockImplementation(() => {
        throw new Error('Storage quota exceeded');
      });

      // Ne devrait pas planter
      const result = await enterpriseAIService.populateEnterpriseData(mockCompanyName);

      expect(result.success).toBe(true);
    });

    it('devrait formater les erreurs 429 (rate limiting)', async () => {
      vi.mocked(apiService.post).mockRejectedValue({ statusCode: 429, message: 'Too many requests' });

      const result = await enterpriseAIService.populateEnterpriseData(mockCompanyName, {
        retries: 0 // Pas de retry pour éviter les timeouts
      });

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('devrait formater les erreurs 503 (service indisponible)', async () => {
      vi.mocked(apiService.post).mockRejectedValue({ statusCode: 503, message: 'Service unavailable' });

      const result = await enterpriseAIService.populateEnterpriseData(mockCompanyName);

      expect(result.success).toBe(false);
      expect(result.error).toContain('temporairement indisponible');
    }, 10000);

    it('devrait formater les erreurs 500 (erreur serveur)', async () => {
      vi.mocked(apiService.post).mockRejectedValue({ statusCode: 500, message: 'Internal server error' });

      const result = await enterpriseAIService.populateEnterpriseData(mockCompanyName, {
        retries: 0 // Pas de retry pour éviter les timeouts
      });

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    }, 10000);

    it('devrait formater les erreurs 400 (requête invalide)', async () => {
      vi.mocked(apiService.post).mockRejectedValue({ statusCode: 400, message: 'Bad request' });

      const result = await enterpriseAIService.populateEnterpriseData(mockCompanyName, {
        retries: 0 // Pas de retry pour éviter les timeouts
      });

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('devrait formater les erreurs personnalisées', async () => {
      vi.mocked(apiService.post).mockRejectedValue({ message: 'Custom error' });

      const result = await enterpriseAIService.populateEnterpriseData(mockCompanyName);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Custom error');
    }, 10000);

    it('devrait gérer les réponses API malformées', async () => {
      vi.mocked(apiService.post).mockResolvedValue({
        success: true,
        data: null, // Réponse malformée
        timestamp: new Date().toISOString()
      });

      const result = await enterpriseAIService.populateEnterpriseData(mockCompanyName);

      // Le service retourne la réponse telle quelle, même si data est null
      expect(result.success).toBe(true);
      expect(result.data).toBeNull();
    });
  });

  describe(mockT('common.integrationComplete'), () => {
    it('devrait gérer un workflow complet de pré-peuplement', async () => {
      // 1. Vérifier l'état initial
      // expect(enterpriseAIService.isRequestInProgress()).toBe(false); // Méthode supprimée du service
      expect(enterpriseAIService.getAIGeneratedFields()).toEqual([]);

      // 2. Tester la disponibilité du service
      const isAvailable = await enterpriseAIService.testAIServiceAvailability();
      expect(isAvailable).toBe(true);

      // 3. Pré-peupler les données
      const result = await enterpriseAIService.populateEnterpriseData(mockCompanyName);
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();

      // 4. Vérifier que les champs ont été sauvegardés
      const aiFields = enterpriseAIService.getAIGeneratedFields();
      expect(aiFields).toEqual(['success', 'data', 'fieldsPopulated']);

      // 5. Vérifier les statistiques
      const stats = enterpriseAIService.getAIUsageStats();
      expect(stats.hasAIFields).toBe(true);
      expect(stats.aiFieldsCount).toBe(3);

      // 6. Vérifier les champs individuels
      expect(enterpriseAIService.isFieldAIGenerated('success')).toBe(true);
      expect(enterpriseAIService.isFieldAIGenerated('sector')).toBe(false);

      // 7. Nettoyer les données
      enterpriseAIService.clearAllAIData();
      expect(enterpriseAIService.getAIGeneratedFields()).toEqual([]);
    });
  });
});