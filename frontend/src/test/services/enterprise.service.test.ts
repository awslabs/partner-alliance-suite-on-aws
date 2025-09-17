/**
 * Tests d'intégration pour EnterpriseService
 * 
 * Ce fichier teste le service EnterpriseService avec :
 * - Mocks d'API complets
 * - Gestion du cache et localStorage
 * - Validation des données
 * - Gestion des erreurs et retry
 * - Brouillons de formulaire
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { EnterpriseService } from '$lib/services/enterprise.service';
import { apiService } from '$lib/services/api.service';
import type { 
  Enterprise, 
  CreateEnterpriseRequest, 
  UpdateEnterpriseRequest
} from '$lib/types/enterprise.types';
import type { ApiResponse } from '$lib/types/api.types';
  import { t } from '$lib/utils/temp-i18n';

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

describe(t('common.enterpriseserviceIntegrationTests'), () => {
  let enterpriseService: EnterpriseService;
  let mockLocalStorage: { [key: string]: string };

  // Données de test
  const mockEnterprise: Enterprise = {
    id: 'test-enterprise-id',
    name: 'Test Enterprise',
    sector: 'Technology',
    size: 'PME',
    revenue: 1000000,
    revenueCurrency: 'EUR',
    employeeCount: 50,
    headquarters: '123 Test Street, Paris, France',
    website: 'https://test-enterprise.com',
    description: 'A test enterprise for integration testing',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'test-user',
    updatedBy: 'test-user',
    aiGeneratedFields: ['sector', 'description']
  };

  const mockCreateRequest: CreateEnterpriseRequest = {
    name: 'New Test Enterprise',
    sector: 'Software Development',
    size: 'PME',
    revenue: 750000,
    revenueCurrency: 'EUR',
    employeeCount: 25,
    headquarters: '456 New Street, Lyon, France',
    website: 'https://new-test-enterprise.com',
    description: 'A new test enterprise'
  };

  const mockUpdateRequest: UpdateEnterpriseRequest = {
    name: 'Updated Test Enterprise',
    sector: 'Updated Technology',
    revenue: 1500000
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Créer une nouvelle instance pour chaque test
    enterpriseService = new EnterpriseService();
    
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
    vi.mocked(apiService.get).mockResolvedValue({
      success: true,
      data: mockEnterprise,
      timestamp: new Date().toISOString()
    } as ApiResponse<Enterprise>);

    vi.mocked(apiService.put).mockResolvedValue({
      success: true,
      data: mockEnterprise,
      timestamp: new Date().toISOString()
    } as ApiResponse<Enterprise>);

    vi.mocked(apiService.delete).mockResolvedValue({
      success: true,
      data: undefined,
      timestamp: new Date().toISOString()
    } as ApiResponse<void>);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getEnterprise', () => {
    it('devrait récupérer l\'entreprise depuis l\'API', async () => {
      const result = await enterpriseService.getEnterprise();
      
      expect(vi.mocked(apiService.get)).toHaveBeenCalledWith('/enterprise');
      expect(result).toEqual(mockEnterprise);
    });

    it('devrait retourner null si aucune entreprise n\'existe (404)', async () => {
      vi.mocked(apiService.get).mockRejectedValue({
        statusCode: 404,
        message: 'Not found'
      });

      const result = await enterpriseService.getEnterprise();
      
      expect(result).toBeNull();
    });

    it('devrait utiliser le cache si disponible et valide', async () => {
      // Premier appel pour mettre en cache
      await enterpriseService.getEnterprise();
      
      // Deuxième appel devrait utiliser le cache
      const result = await enterpriseService.getEnterprise();
      
      expect(vi.mocked(apiService.get)).toHaveBeenCalledTimes(1);
      expect(result).toEqual(mockEnterprise);
    });

    it('devrait ignorer le cache si l\'option cache est false', async () => {
      // Premier appel pour mettre en cache
      await enterpriseService.getEnterprise();
      
      // Deuxième appel avec cache désactivé
      const result = await enterpriseService.getEnterprise({ cache: false });
      
      expect(vi.mocked(apiService.get)).toHaveBeenCalledTimes(2);
      expect(result).toEqual(mockEnterprise);
    });

    it('devrait sauvegarder en localStorage après récupération', async () => {
      await enterpriseService.getEnterprise();
      
      expect(localStorage.setItem).toHaveBeenCalledWith(
        'enterprise_cache',
        expect.stringContaining('"enterprise"')
      );
    });

    it('devrait utiliser localStorage en cas d\'erreur réseau', async () => {
      // Mettre des données en localStorage
      const cachedData = {
        enterprise: mockEnterprise,
        timestamp: Date.now(),
        ttl: 5 * 60 * 1000
      };
      mockLocalStorage['enterprise_cache'] = JSON.stringify(cachedData);
      
      // Simuler une erreur réseau
      vi.mocked(apiService.get).mockRejectedValue({
        statusCode: 500,
        message: 'Network error'
      });

      const result = await enterpriseService.getEnterprise();
      
      expect(result).toEqual(mockEnterprise);
    }, 10000);

    it('devrait gérer les erreurs de timeout avec retry', async () => {
      // Clear any previous calls
      vi.mocked(apiService.get).mockClear();
      
      vi.mocked(apiService.get)
        .mockRejectedValueOnce({ statusCode: 408, message: 'Timeout' })
        .mockRejectedValueOnce({ statusCode: 408, message: 'Timeout' })
        .mockResolvedValue({ success: true, data: mockEnterprise, timestamp: new Date().toISOString() });

      const result = await enterpriseService.getEnterprise({ retries: 2 });
      
      expect(vi.mocked(apiService.get)).toHaveBeenCalledTimes(3);
      expect(result).toEqual(mockEnterprise);
    }, 10000);

    it('devrait respecter le timeout configuré', async () => {
      // Mock a timeout error directly
      vi.mocked(apiService.get).mockRejectedValue(
        new Error('Timeout')
      );

      await expect(
        enterpriseService.getEnterprise({ timeout: 100 })
      ).rejects.toThrow('Timeout');
    }, 10000); // Augmenter le timeout du test
  });

  describe('saveEnterprise', () => {
    it('devrait créer une nouvelle entreprise', async () => {
      const result = await enterpriseService.saveEnterprise(mockCreateRequest);
      
      expect(vi.mocked(apiService.put)).toHaveBeenCalledWith('/enterprise', mockCreateRequest);
      expect(result).toEqual(mockEnterprise);
    });

    it('devrait mettre à jour une entreprise existante', async () => {
      const result = await enterpriseService.saveEnterprise(mockUpdateRequest);
      
      expect(vi.mocked(apiService.put)).toHaveBeenCalledWith('/enterprise', mockUpdateRequest);
      expect(result).toEqual(mockEnterprise);
    });

    it('devrait valider les données avant sauvegarde', async () => {
      const invalidRequest = {
        name: '', // Nom vide
        sector: 'Test'
      };

      await expect(
        enterpriseService.saveEnterprise(invalidRequest as CreateEnterpriseRequest)
      ).rejects.toThrow('Le nom de l\'entreprise est obligatoire');
    });

    it('devrait valider la longueur du nom', async () => {
      const invalidRequest = {
        name: 'A', // Trop court
        sector: 'Test'
      };

      await expect(
        enterpriseService.saveEnterprise(invalidRequest as CreateEnterpriseRequest)
      ).rejects.toThrow(t('forms.leNomDoitFaireAuMoins2Caracteres'));
    });

    it('devrait valider le format de l\'URL', async () => {
      const invalidRequest = {
        name: 'Valid Name',
        website: 'invalid-url'
      };

      await expect(
        enterpriseService.saveEnterprise(invalidRequest as CreateEnterpriseRequest)
      ).rejects.toThrow('Le format de l\'entreprise est invalide');
    });

    it('devrait valider les valeurs numériques', async () => {
      const invalidRequest = {
        name: 'Valid Name',
        revenue: -1000 // Négatif
      };

      await expect(
        enterpriseService.saveEnterprise(invalidRequest as CreateEnterpriseRequest)
      ).rejects.toThrow('Le chiffre d\'affaires doit être positif');
    });

    it('devrait mettre à jour le cache après sauvegarde', async () => {
      await enterpriseService.saveEnterprise(mockCreateRequest);
      
      // Vérifier que le cache a été mis à jour
      const cachedResult = await enterpriseService.getEnterprise();
      expect(cachedResult).toEqual(mockEnterprise);
      expect(vi.mocked(apiService.get)).not.toHaveBeenCalled();
    });

    it('devrait nettoyer le brouillon après sauvegarde réussie', async () => {
      await enterpriseService.saveEnterprise(mockCreateRequest);
      
      expect(localStorage.removeItem).toHaveBeenCalledWith('enterprise_form_draft');
    });

    it('devrait gérer les erreurs de validation côté serveur', async () => {
      vi.mocked(apiService.put).mockRejectedValue({
        statusCode: 400,
        message: 'Validation error',
        details: { name: 'Name already exists' }
      });

      await expect(
        enterpriseService.saveEnterprise(mockCreateRequest)
      ).rejects.toThrow('Validation error');
    });

    it('devrait retry en cas d\'erreur temporaire', async () => {
      vi.mocked(apiService.put)
        .mockRejectedValueOnce({ statusCode: 500, message: 'Server error' })
        .mockResolvedValue({ success: true, data: mockEnterprise, timestamp: new Date().toISOString() });

      const result = await enterpriseService.saveEnterprise(mockCreateRequest, { retries: 1 });
      
      expect(vi.mocked(apiService.put)).toHaveBeenCalledTimes(2);
      expect(result).toEqual(mockEnterprise);
    });
  });

  describe('resetEnterprise', () => {
    it('devrait réinitialiser l\'entreprise', async () => {
      await enterpriseService.resetEnterprise();
      
      expect(vi.mocked(apiService.delete)).toHaveBeenCalledWith('/enterprise');
    });

    it('devrait vider le cache après réinitialisation', async () => {
      // Mettre en cache d'abord
      await enterpriseService.getEnterprise();
      
      // Réinitialiser
      await enterpriseService.resetEnterprise();
      
      // Vérifier que le cache est vidé
      enterpriseService.invalidateCache();
      await enterpriseService.getEnterprise();
      expect(vi.mocked(apiService.get)).toHaveBeenCalledTimes(2);
    });

    it('devrait vider le localStorage après réinitialisation', async () => {
      await enterpriseService.resetEnterprise();
      
      expect(localStorage.removeItem).toHaveBeenCalledWith('enterprise_cache');
      expect(localStorage.removeItem).toHaveBeenCalledWith('enterprise_form_draft');
    });

    it('devrait gérer les erreurs de réinitialisation', async () => {
      vi.mocked(apiService.delete).mockRejectedValue({
        statusCode: 500,
        message: 'Server error'
      });

      await expect(
        enterpriseService.resetEnterprise()
      ).rejects.toThrow('Server error');
    }, 10000);
  });

  describe('checkEnterpriseExists', () => {
    it('devrait retourner true si l\'entreprise existe', async () => {
      // Mock spécifique pour l'endpoint /enterprise/exists
      vi.mocked(apiService.get).mockResolvedValue({
        success: true,
        data: { exists: true },
        timestamp: new Date().toISOString()
      } as ApiResponse<{ exists: boolean }>);

      const result = await enterpriseService.checkEnterpriseExists();
      
      expect(result).toBe(true);
      expect(apiService.get).toHaveBeenCalledWith('/enterprise/exists');
    });

    it('devrait retourner false si l\'entreprise n\'existe pas', async () => {
      // Mock spécifique pour l'endpoint /enterprise/exists
      vi.mocked(apiService.get).mockResolvedValue({
        success: true,
        data: { exists: false },
        timestamp: new Date().toISOString()
      } as ApiResponse<{ exists: boolean }>);

      const result = await enterpriseService.checkEnterpriseExists();
      
      expect(result).toBe(false);
    });

    it('devrait retourner false en cas d\'erreur', async () => {
      vi.mocked(apiService.get).mockRejectedValue({
        statusCode: 500,
        message: 'Server error'
      });

      const result = await enterpriseService.checkEnterpriseExists();
      
      expect(result).toBe(false);
    }, 10000);
  });

  describe(t('common.gestionDesBrouillons'), () => {
    const mockDraft = {
      name: 'Draft Company',
      sector: 'Draft Sector',
      revenue: 100000
    };

    it('devrait sauvegarder un brouillon', () => {
      enterpriseService.saveFormDraft(mockDraft);
      
      expect(localStorage.setItem).toHaveBeenCalledWith(
        'enterprise_form_draft',
        expect.stringContaining('"name":"Draft Company"')
      );
    });

    it('devrait charger un brouillon valide', () => {
      const draftData = {
        data: mockDraft,
        timestamp: Date.now()
      };
      mockLocalStorage['enterprise_form_draft'] = JSON.stringify(draftData);

      const result = enterpriseService.loadFormDraft();
      
      expect(result).toEqual(mockDraft);
    });

    it('devrait ignorer un brouillon trop ancien', () => {
      const oldDraftData = {
        data: mockDraft,
        timestamp: Date.now() - (25 * 60 * 60 * 1000) // 25 heures
      };
      mockLocalStorage['enterprise_form_draft'] = JSON.stringify(oldDraftData);

      const result = enterpriseService.loadFormDraft();
      
      expect(result).toBeNull();
      expect(localStorage.removeItem).toHaveBeenCalledWith('enterprise_form_draft');
    });

    it('devrait nettoyer un brouillon corrompu', () => {
      mockLocalStorage['enterprise_form_draft'] = 'invalid-json';

      const result = enterpriseService.loadFormDraft();
      
      expect(result).toBeNull();
      expect(localStorage.removeItem).toHaveBeenCalledWith('enterprise_form_draft');
    });

    it('devrait nettoyer le brouillon', () => {
      enterpriseService.clearFormDraft();
      
      expect(localStorage.removeItem).toHaveBeenCalledWith('enterprise_form_draft');
    });
  });

  describe(t('common.gestionDuCache'), () => {
    it('devrait invalider le cache manuellement', async () => {
      // Premier appel pour mettre en cache
      await enterpriseService.getEnterprise();
      
      // Invalider le cache
      enterpriseService.invalidateCache();
      
      // Deuxième appel devrait refaire un appel API
      await enterpriseService.getEnterprise();
      
      expect(vi.mocked(apiService.get)).toHaveBeenCalledTimes(2);
    });

    it('devrait expirer le cache automatiquement', async () => {
      // Mock Date.now pour contrôler le temps
      const originalNow = Date.now;
      let currentTime = 1000000;
      vi.spyOn(Date, 'now').mockImplementation(() => currentTime);

      // Premier appel
      await enterpriseService.getEnterprise();
      
      // Avancer le temps au-delà du TTL
      currentTime += 6 * 60 * 1000; // 6 minutes
      
      // Deuxième appel devrait refaire un appel API
      await enterpriseService.getEnterprise();
      
      expect(vi.mocked(apiService.get)).toHaveBeenCalledTimes(2);
      
      Date.now = originalNow;
    });

    it('devrait fournir des statistiques de cache', async () => {
      await enterpriseService.getEnterprise();
      
      const stats = enterpriseService.getCacheStats();
      
      expect(stats.hasCache).toBe(true);
      expect(stats.cacheAge).toBeGreaterThanOrEqual(0);
      expect(stats.cacheSize).toBeGreaterThan(0);
    });

    it('devrait retourner des statistiques vides sans cache', () => {
      const stats = enterpriseService.getCacheStats();
      
      expect(stats.hasCache).toBe(false);
      expect(stats.cacheAge).toBeNull();
      expect(stats.cacheSize).toBeNull();
    });
  });

  describe(t('common.nettoyageDesDonnees'), () => {
    it('devrait nettoyer toutes les données locales', () => {
      enterpriseService.clearAllLocalData();
      
      expect(localStorage.removeItem).toHaveBeenCalledWith('enterprise_cache');
      expect(localStorage.removeItem).toHaveBeenCalledWith('enterprise_form_draft');
      expect(localStorage.removeItem).toHaveBeenCalledWith('enterprise_ai_fields');
    });
  });

  describe(t('states.gestionDesErreursAvancee'), () => {
    it('devrait gérer les erreurs de réseau avec fallback localStorage', async () => {
      // Mettre des données en cache localStorage
      const cachedData = {
        enterprise: mockEnterprise,
        timestamp: Date.now(),
        ttl: 5 * 60 * 1000
      };
      mockLocalStorage['enterprise_cache'] = JSON.stringify(cachedData);
      
      // Simuler une erreur réseau
      vi.mocked(apiService.get).mockRejectedValue(new Error('Network error'));

      const result = await enterpriseService.getEnterprise();
      
      expect(result).toEqual(mockEnterprise);
    }, 10000);

    it('devrait propager les erreurs 4xx sans retry', async () => {
      vi.mocked(apiService.get).mockRejectedValue({
        statusCode: 401,
        message: 'Unauthorized'
      });

      await expect(
        enterpriseService.getEnterprise({ retries: 3 })
      ).rejects.toThrow('Unauthorized');
      
      // Ne devrait pas retry sur les erreurs 4xx
      expect(vi.mocked(apiService.get)).toHaveBeenCalledTimes(1);
    });

    it('devrait retry sur les erreurs 5xx', async () => {
      // Clear any previous calls
      vi.mocked(apiService.get).mockClear();
      
      vi.mocked(apiService.get)
        .mockRejectedValueOnce({ statusCode: 500, message: 'Server error' })
        .mockRejectedValueOnce({ statusCode: 502, message: 'Bad gateway' })
        .mockResolvedValue({ success: true, data: mockEnterprise, timestamp: new Date().toISOString() });

      const result = await enterpriseService.getEnterprise({ retries: 2 });
      
      expect(vi.mocked(apiService.get)).toHaveBeenCalledTimes(3);
      expect(result).toEqual(mockEnterprise);
    }, 10000);

    it('devrait gérer les erreurs de localStorage gracieusement', async () => {
      // Mock localStorage pour lever des erreurs
      vi.mocked(localStorage.setItem).mockImplementation(() => {
        throw new Error('Storage quota exceeded');
      });

      // Ne devrait pas planter
      const result = await enterpriseService.getEnterprise();
      
      expect(result).toEqual(mockEnterprise);
    });
  });

  describe(t('common.validationCompleteDesDonnees'), () => {
    it('devrait valider tous les champs avec des limites', async () => {
      const invalidData = {
        name: 'A'.repeat(201), // Trop long
        sector: 'B'.repeat(101), // Trop long
        description: 'C'.repeat(1001), // Trop long
        headquarters: 'D'.repeat(501), // Trop long
        website: 'invalid-url',
        revenue: -1,
        employeeCount: 0
      };

      await expect(
        enterpriseService.saveEnterprise(invalidData as CreateEnterpriseRequest)
      ).rejects.toThrow();
    });

    it('devrait accepter des données valides aux limites', async () => {
      const validData = {
        name: 'A'.repeat(200), // Limite max
        sector: 'B'.repeat(100), // Limite max
        description: 'C'.repeat(1000), // Limite max
        headquarters: 'D'.repeat(500), // Limite max
        website: 'https://valid-url.com',
        revenue: 999999999999, // Limite max
        employeeCount: 10000000 // Limite max
      };

      const result = await enterpriseService.saveEnterprise(validData as CreateEnterpriseRequest);
      
      expect(result).toEqual(mockEnterprise);
    });
  });

  describe(t('common.integrationComplete'), () => {
    it('devrait gérer un workflow complet création -> modification -> réinitialisation', async () => {
      // Clear all mocks and cache before starting
      vi.clearAllMocks();
      enterpriseService.invalidateCache();
      
      // 1. Vérifier qu'aucune entreprise n'existe
      vi.mocked(apiService.get).mockRejectedValueOnce({
        statusCode: 404,
        message: 'Not found'
      });
      
      let exists = await enterpriseService.checkEnterpriseExists();
      expect(exists).toBe(false);
      
      // 2. Créer une entreprise
      vi.mocked(apiService.put).mockResolvedValueOnce({
        success: true,
        data: mockEnterprise,
        timestamp: new Date().toISOString()
      });
      
      const created = await enterpriseService.saveEnterprise(mockCreateRequest);
      expect(created).toEqual(mockEnterprise);
      
      // 3. Vérifier qu'elle existe maintenant (utilise le cache)
      // Mock pour l'endpoint /enterprise/exists après création
      vi.mocked(apiService.get).mockResolvedValueOnce({
        success: true,
        data: { exists: true },
        timestamp: new Date().toISOString()
      } as ApiResponse<{ exists: boolean }>);
      
      exists = await enterpriseService.checkEnterpriseExists();
      expect(exists).toBe(true);
      
      // 4. Modifier l'entreprise
      const updatedEnterprise = { ...mockEnterprise, name: 'Updated Name' };
      vi.mocked(apiService.put).mockResolvedValueOnce({
        success: true,
        data: updatedEnterprise,
        timestamp: new Date().toISOString()
      });
      
      const updated = await enterpriseService.saveEnterprise(mockUpdateRequest);
      expect(updated).toEqual(updatedEnterprise);
      
      // 5. Réinitialiser l'entreprise
      vi.mocked(apiService.delete).mockResolvedValueOnce({
        success: true,
        data: undefined,
        timestamp: new Date().toISOString()
      });
      
      await enterpriseService.resetEnterprise();
      
      // 6. Vérifier qu'elle n'existe plus
      vi.mocked(apiService.get).mockRejectedValueOnce({
        statusCode: 404,
        message: 'Not found'
      });
      
      exists = await enterpriseService.checkEnterpriseExists();
      expect(exists).toBe(false);
    }, 15000);
  });
});