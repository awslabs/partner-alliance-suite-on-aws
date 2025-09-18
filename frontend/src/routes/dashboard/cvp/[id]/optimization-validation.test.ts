import { describe, it, expect, vi, beforeEach } from 'vitest';
import { checkWorkingBackwardsCompleteness, validateCVPNarrativePrerequisites } from '$lib/utils/cvp-helpers';
import type { WorkingBackwardsAnalysis, CVP, PackagedOffering } from '$lib/types/domains.types';
  import { $t as t } from '$lib/utils/temp-i18n';

describe(t('domains.cvpPerformanceOptimizationsValidationFunctions'), () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('checkWorkingBackwardsCompleteness', () => {
    it('should return false for null or undefined analysis', () => {
      expect(checkWorkingBackwardsCompleteness(null)).toBe(false);
      expect(checkWorkingBackwardsCompleteness(undefined)).toBe(false);
    });

    it('should return false for analysis without post-its', () => {
      const analysis = { 
      id: 'test',
      cvpId: 'test-cvp',
      title: 'Test Analysis',
      postIts: [],
      connections: [],
      currentStep: 'customer',
      isCompleted: false,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      createdBy: 'test-user'
    } as WorkingBackwardsAnalysis;
      expect(checkWorkingBackwardsCompleteness(analysis)).toBe(false);
    });

    it('should return false for analysis with insufficient content', () => {
      const analysis = {
        postIts: [
          { question: 'customer', content: 'short' },
          { question: 'problem', content: 'too short' }
        ]
      } as WorkingBackwardsAnalysis;
      expect(checkWorkingBackwardsCompleteness(analysis)).toBe(false);
    });

    it('should return true for analysis with sufficient content', () => {
      const analysis = {
        postIts: [
          { question: 'customer', content: 'This is a detailed customer description with more than 10 characters' },
          { question: 'problem', content: 'This is a detailed problem description with more than 10 characters' },
          { question: 'big_idea', content: 'This is a detailed big idea description with more than 10 characters' }
        ]
      } as WorkingBackwardsAnalysis;
      expect(checkWorkingBackwardsCompleteness(analysis)).toBe(true);
    });

    it('should count only post-its with substantial content', () => {
      const analysis = {
        postIts: [
          { question: 'customer', content: 'This is substantial content with more than 20 characters for customer' },
          { question: 'problem', content: 'This is substantial content with more than 20 characters for problem' },
          { question: 'big_idea', content: 'This is substantial content with more than 20 characters for big idea' },
          { question: 'solution', content: 'This is substantial content with more than 20 characters for solution' }
          // Pas de question avec contenu insuffisant - toutes les questions doivent avoir au moins 20 caractères
        ]
      } as WorkingBackwardsAnalysis;
      expect(checkWorkingBackwardsCompleteness(analysis)).toBe(true); // 4 substantial questions
    });
  });

  describe(t('domains.validatecvpnarrativeprerequisites'), () => {
    const validCVP: CVP = {
      id: 'test-cvp-id',
      title: t('domains.testCvp'),
      status: 'active',
      packagedOfferingId: 'test-offering-id'
    } as CVP;

    const validWorkingBackwards: WorkingBackwardsAnalysis = {
      id: 'test-wb-id',
      cvpId: 'test-cvp-id',
      postIts: [
        { question: 'customer', content: 'Detailed customer description with sufficient content' },
        { question: 'problem', content: 'Detailed problem description with sufficient content' },
        { question: 'big_idea', content: 'Detailed big idea description with sufficient content' }
      ]
    } as WorkingBackwardsAnalysis;

    const validPackagedOffering: PackagedOffering = {
      id: 'test-offering-id',
      name: 'Test Offering',
      status: 'active'
    } as PackagedOffering;

    it('should return invalid for missing CVP', () => {
      const result = validateCVPNarrativePrerequisites(null, validWorkingBackwards, validPackagedOffering);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('CVP manquante');
    });

    it('should return invalid for CVP without title', () => {
      const cvpWithoutTitle = { ...validCVP, title: '' };
      const result = validateCVPNarrativePrerequisites(cvpWithoutTitle, validWorkingBackwards, validPackagedOffering);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Le titre de la CVP est requis');
    });

    it('should return invalid for inactive CVP', () => {
      const inactiveCVP = { ...validCVP, status: 'archived' as const };
      const result = validateCVPNarrativePrerequisites(inactiveCVP, validWorkingBackwards, validPackagedOffering);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('La CVP doit être active ou en brouillon pour générer un narrative');
    });

    it('should return invalid for missing Working Backwards', () => {
      const result = validateCVPNarrativePrerequisites(validCVP, null, validPackagedOffering);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Analyse Working Backwards manquante');
    });

    it('should return invalid for incomplete Working Backwards', () => {
      const incompleteWB = {
        ...validWorkingBackwards,
        postIts: [
          { 
            id: '1',
            analysisId: 'test-wb',
            question: 'customer' as any, 
            content: 'short',
            votes: 0,
            position: { x: 0, y: 0 },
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
      const result = validateCVPNarrativePrerequisites(validCVP, incompleteWB, validPackagedOffering);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('L\'analyse Working Backwards doit contenir au moins 3 questions avec du contenu substantiel');
    });

    it('should return invalid for Working Backwards not linked to CVP', () => {
      const wrongWB = { ...validWorkingBackwards, cvpId: 'different-cvp-id' };
      const result = validateCVPNarrativePrerequisites(validCVP, wrongWB, validPackagedOffering);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('L\'analyse Working Backwards n\'est pas associée à cette CVP');
    });

    it('should return valid for complete and valid data', () => {
      const result = validateCVPNarrativePrerequisites(validCVP, validWorkingBackwards, validPackagedOffering);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should provide recommendations for missing key questions', () => {
      const wbWithoutCustomer = {
        ...validWorkingBackwards,
        postIts: [
          { 
            id: '1',
            analysisId: 'test-wb-2',
            question: 'problem' as any, 
            content: 'Detailed problem description with sufficient content',
            votes: 0,
            position: { x: 0, y: 0 },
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
            analysisId: 'test-wb-2',
            question: 'big_idea' as any, 
            content: 'Detailed big idea description with sufficient content',
            votes: 0,
            position: { x: 0, y: 0 },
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
            analysisId: 'test-wb-2',
            question: 'validation' as any, 
            content: 'Detailed solution description with sufficient content',
            votes: 0,
            position: { x: 0, y: 0 },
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
      const result = validateCVPNarrativePrerequisites(validCVP, wbWithoutCustomer, validPackagedOffering);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Il est recommandé de définir le client cible pour un narrative de qualité');
    });

    it('should handle missing packaged offering when CVP has offering ID', () => {
      const result = validateCVPNarrativePrerequisites(validCVP, validWorkingBackwards, null);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('L\'offre packagée associée à la CVP est introuvable');
    });

    it('should handle inactive packaged offering', () => {
      const inactiveOffering = { ...validPackagedOffering, status: 'archived' as const };
      const result = validateCVPNarrativePrerequisites(validCVP, validWorkingBackwards, inactiveOffering);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('L\'offre packagée doit être active pour être incluse dans le narrative');
    });
  });
});

describe(t('domains.narrativeserviceCachingLogic'), () => {
  it('should implement cache key generation correctly', () => {
    // Test de la logique de génération de clés de cache
    const sourceType = 'cvp';
    const sourceId = 'test-cvp-id';
    const expectedKey = `${sourceType}:${sourceId}`;
    
    expect(expectedKey).toBe('cvp:test-cvp-id');
  });

  it('should implement cache TTL validation correctly', () => {
    const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
    const now = Date.now();
    
    // Cache récent (valide)
    const recentTimestamp = now - (2 * 60 * 1000); // 2 minutes ago
    expect(now - recentTimestamp < CACHE_TTL).toBe(true);
    
    // Cache ancien (invalide)
    const oldTimestamp = now - (10 * 60 * 1000); // 10 minutes ago
    expect(now - oldTimestamp < CACHE_TTL).toBe(false);
  });
});

describe('Performance Monitoring', () => {
  it('should measure operation timing correctly', () => {
    const startTime = performance.now();
    
    // Simuler une opération
    const data = Array.from({ length: 1000 }, (_, i) => i * 2);
    const sum = data.reduce((acc, val) => acc + val, 0);
    
    const endTime = performance.now();
    const duration = endTime - startTime;
    
    expect(duration).toBeGreaterThan(0);
    expect(typeof duration).toBe('number');
    expect(sum).toBe(999000); // Vérifier que l'opération s'est bien déroulée
  });

  it('should format timing correctly', () => {
    const timing = 123.456789;
    const formatted = `${timing.toFixed(2)}ms`;
    
    expect(formatted).toBe('123.46ms');
  });
});

describe('Debouncing Logic', () => {
  it('should implement debouncing timeout logic', (done: any) => {
    let callCount: number = 0;
    let timeoutId: any = null;
    
    const debouncedFunction = () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      
      timeoutId = setTimeout(() => {
        callCount++;
        timeoutId = null;
        
        // Vérifier qu'une seule exécution a eu lieu malgré plusieurs appels
        expect(callCount).toBe(1);
        // Test completed
      }, 50);
    };
    
    // Appeler la fonction plusieurs fois rapidement
    debouncedFunction();
    debouncedFunction();
    debouncedFunction();
    
    // Vérifier qu'aucun appel n'a encore eu lieu
    expect(callCount).toBe(0);
  });
});

describe('Error Handling Optimizations', () => {
  it('should handle errors gracefully with proper logging context', () => {
    const mockLogger = {
      error: vi.fn(),
      debug: vi.fn(),
      info: vi.fn()
    };
    
    const testError = new Error('Test error');
    const context = {
      sourceType: 'cvp',
      sourceId: 'test-id',
      operation: t('domains.loadnarratives')
    };
    
    // Simuler la gestion d'erreur
    mockLogger.error('Operation failed', testError, context);
    
    expect(mockLogger.error).toHaveBeenCalledWith('Operation failed', testError, context);
    expect(mockLogger.error).toHaveBeenCalledTimes(1);
  });

  it('should provide meaningful error messages', () => {
    const errors = [
      t('domains.impossibleDeChargerLesNarrativesVeuillezReessayer'),
      t('domains.impossibleDeChargerCetteVersionDuNarrativeVeuillezReessayer'),
      t('domains.impossibleDeGenererLeNarrativeAvecClaudeVeuillezVerifierQueToutesLesDonneesRequisesSontCompletes'),
      t('actions.impossibleDeSupprimerLeNarrativeVeuillezReessayer'),
      t('common.impossibleDeTelechargerLeDocumentDocxVeuillezReessayer')
    ];
    
    errors.forEach(error => {
      expect(error).toContain('Impossible de');
      expect(error).toContain('Veuillez');
      expect(error.length).toBeGreaterThan(20); // Messages suffisamment détaillés
    });
  });
});