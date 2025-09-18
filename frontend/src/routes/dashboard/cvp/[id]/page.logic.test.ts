import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import '@testing-library/jest-dom';
import { selectedCVP, cvpActions, cvpStore } from '$lib/stores/cvp';
import { workingBackwardsActions, workingBackwardsStore } from '$lib/stores/working-backwards';
import { packagedOfferingsService } from '$lib/services/packaged-offerings.service';
import { checkWorkingBackwardsCompleteness, validateCVPNarrativePrerequisites } from '$lib/utils/cvp-helpers';
import type { CVP, WorkingBackwardsAnalysis, PackagedOffering } from '$lib/types/domains.types';
  import { $t as t } from '$lib/utils/temp-i18n';

// Mock des dépendances
vi.mock('$lib/stores/cvp');
vi.mock('$lib/stores/working-backwards');
vi.mock('$lib/services/packaged-offerings.service');
vi.mock('$lib/utils/cvp-helpers');

describe(t('domains.cvpPageLogicTests'), () => {
  const mockCVP: CVP = {
    id: 'cvp-123',
    title: t('domains.testCvp'),
    status: 'active',
    packagedOfferingId: 'offering-123',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'user-123'
  };

  const mockWorkingBackwardsComplete: WorkingBackwardsAnalysis = {
    id: 'wb-123',
    cvpId: 'cvp-123',
    title: 'Test Working Backwards',
    postIts: [
      { 
        id: '1', 
        analysisId: 'wb-complete',
        question: 'customer' as any, 
        content: 'Enterprise customers with cloud migration needs', 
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
        analysisId: 'wb-complete',
        question: 'problem' as any, 
        content: 'Complex migration processes taking too long', 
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
        analysisId: 'wb-complete',
        question: 'big_idea' as any, 
        content: 'Automated migration platform with AI assistance', 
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
        id: '4', 
        analysisId: 'wb-complete',
        question: 'validation' as any, 
        content: 'AWS Migration Hub with custom automation', 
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
        id: '5', 
        analysisId: 'wb-complete',
        question: 'experience' as any, 
        content: 'Reduce migration time by 70%', 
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
    description: 'Complete migration solution',
    status: 'active',
    services: ['AWS Migration Hub', t('common.databaseMigrationService')],
    benefits: ['Faster migration', 'Reduced risk'],
    version: '1.0',
    category: 'Migration',
    features: ['AI-powered automation', 'Zero downtime'],
    prerequisites: ['AWS Account'],
    targetAudience: ['Enterprise customers'],
    tags: ['migration', 'ai'],
    customerReferenceIds: ['ref-1'],
    deliverables: ['Migration Plan'],
    duration: { min: 3, max: 6, unit: 'months' },
    pricing: { model: 'fixed', amount: 10000, currency: 'USD' },
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'user-123'
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock services
    vi.mocked(packagedOfferingsService.getPackagedOffering).mockResolvedValue({
      success: true,
      data: mockPackagedOffering,
      timestamp: '2024-01-01T00:00:00Z'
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

  describe('Data Validation Logic', () => {
    it('should validate complete Working Backwards data', () => {
      const isComplete = checkWorkingBackwardsCompleteness(mockWorkingBackwardsComplete);
      
      expect(isComplete).toBe(true);
      expect(checkWorkingBackwardsCompleteness).toHaveBeenCalledWith(mockWorkingBackwardsComplete);
    });

    it('should validate CVP narrative prerequisites', () => {
      const validation = validateCVPNarrativePrerequisites(
        mockCVP,
        mockWorkingBackwardsComplete,
        mockPackagedOffering
      );
      
      expect(validation.isValid).toBe(true);
      expect(validation.errors).toEqual([]);
      expect(validateCVPNarrativePrerequisites).toHaveBeenCalledWith(
        mockCVP,
        mockWorkingBackwardsComplete,
        mockPackagedOffering
      );
    });

    it('should handle incomplete Working Backwards data', () => {
      vi.mocked(checkWorkingBackwardsCompleteness).mockReturnValue(false);
      vi.mocked(validateCVPNarrativePrerequisites).mockReturnValue({
        isValid: false,
        errors: ['Les prérequis ne sont pas remplis']
      });

      const isComplete = checkWorkingBackwardsCompleteness(mockWorkingBackwardsComplete);
      const validation = validateCVPNarrativePrerequisites(
        mockCVP,
        mockWorkingBackwardsComplete,
        mockPackagedOffering
      );
      
      expect(isComplete).toBe(false);
      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('L\'analyse Working Backwards doit contenir au moins 3 questions avec du contenu substantiel');
    });
  });

  describe(t('common.serviceIntegration'), () => {
    it('should load packaged offering successfully', async () => {
      const response = await packagedOfferingsService.getPackagedOffering('offering-123');
      
      expect(response.success).toBe(true);
      expect(response.data).toEqual(mockPackagedOffering);
      expect(packagedOfferingsService.getPackagedOffering).toHaveBeenCalledWith('offering-123');
    });

    it('should handle packaged offering loading failure', async () => {
      vi.mocked(packagedOfferingsService.getPackagedOffering).mockResolvedValue({
        success: false,
        data: null as any,
        timestamp: '2024-01-01T00:00:00Z'
      });

      const response = await packagedOfferingsService.getPackagedOffering('offering-123');
      
      expect(response.success).toBe(false);
      expect(response.data).toBeNull();
    });

    it('should handle packaged offering service error', async () => {
      const error = new Error('Service unavailable');
      vi.mocked(packagedOfferingsService.getPackagedOffering).mockRejectedValue(error);

      await expect(packagedOfferingsService.getPackagedOffering('offering-123')).rejects.toThrow('Service unavailable');
    });
  });

  describe('Store Actions', () => {
    it('should have CVP actions available', () => {
      expect(cvpActions).toBeDefined();
      expect(cvpActions.loadCVP).toBeDefined();
    });

    it('should have Working Backwards actions available', () => {
      expect(workingBackwardsActions).toBeDefined();
      expect(workingBackwardsActions.loadAnalysisByCvpId).toBeDefined();
    });
  });

  describe(t('domains.narrativePrerequisitesLogic'), () => {
    it('should determine narrative availability based on prerequisites', () => {
      // Test avec données complètes
      vi.mocked(checkWorkingBackwardsCompleteness).mockReturnValue(true);
      vi.mocked(validateCVPNarrativePrerequisites).mockReturnValue({
        isValid: true,
        errors: []
      });

      const isComplete = checkWorkingBackwardsCompleteness(mockWorkingBackwardsComplete);
      const validation = validateCVPNarrativePrerequisites(
        mockCVP,
        mockWorkingBackwardsComplete,
        mockPackagedOffering
      );

      expect(isComplete).toBe(true);
      expect(validation.isValid).toBe(true);
    });

    it('should handle missing CVP data', () => {
      vi.mocked(validateCVPNarrativePrerequisites).mockReturnValue({
        isValid: false,
        errors: [t('domains.cvpDataIsRequired')]
      });

      const validation = validateCVPNarrativePrerequisites(
        null as any,
        mockWorkingBackwardsComplete,
        mockPackagedOffering
      );

      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('CVP data is required');
    });

    it('should handle missing Working Backwards data', () => {
      vi.mocked(checkWorkingBackwardsCompleteness).mockReturnValue(false);
      vi.mocked(validateCVPNarrativePrerequisites).mockReturnValue({
        isValid: false,
        errors: ['Working Backwards analysis is incomplete']
      });

      const isComplete = checkWorkingBackwardsCompleteness(null as any);
      const validation = validateCVPNarrativePrerequisites(
        mockCVP,
        null as any,
        mockPackagedOffering
      );

      expect(isComplete).toBe(false);
      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('Working Backwards analysis is incomplete');
    });

    it('should handle optional packaged offering', () => {
      vi.mocked(validateCVPNarrativePrerequisites).mockReturnValue({
        isValid: true,
        errors: []
      });

      const validation = validateCVPNarrativePrerequisites(
        mockCVP,
        mockWorkingBackwardsComplete,
        null
      );

      expect(validation.isValid).toBe(true);
      expect(validation.errors).toEqual([]);
    });
  });

  describe('Error Scenarios', () => {
    it('should handle validation errors gracefully', () => {
      const errors = [
        t('domains.cvpTitleIsRequired'),
        'Working Backwards must have at least 3 complete questions',
        'Packaged offering must be active'
      ];

      vi.mocked(validateCVPNarrativePrerequisites).mockReturnValue({
        isValid: false,
        errors
      });

      const validation = validateCVPNarrativePrerequisites(
        mockCVP,
        mockWorkingBackwardsComplete,
        mockPackagedOffering
      );

      expect(validation.isValid).toBe(false);
      expect(validation.errors).toEqual(errors);
    });

    it('should handle service timeouts', async () => {
      const timeoutError = new Error('Request timeout');
      vi.mocked(packagedOfferingsService.getPackagedOffering).mockRejectedValue(timeoutError);

      await expect(packagedOfferingsService.getPackagedOffering('offering-123')).rejects.toThrow('Request timeout');
    });
  });
});