import { describe, it, expect } from 'vitest';
import { 
  checkWorkingBackwardsCompleteness, 
  validateCVPNarrativePrerequisites,
  formatDate,
  getStatusLabel,
  getStatusBadgeClass,
  validateCVPTitle,
  sanitizeCVPTitle
} from './cvp-helpers';
import type { CVP, WorkingBackwardsAnalysis, PackagedOffering } from '$lib/types/domains.types';

describe('CVP Helpers - Narrative Integration Tests', () => {
  const mockCVP: CVP = {
    id: 'cvp-123',
    title: 'Test CVP',
    description: 'Test CVP Description',
    status: 'active',
    packagedOfferingId: 'offering-123',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'user-123'
  };

  const mockPackagedOffering: PackagedOffering = {
    id: 'offering-123',
    name: 'Test Offering',
    description: 'Test offering description',
    status: 'active',
    services: ['Service 1', 'Service 2'],
    benefits: ['Benefit 1', 'Benefit 2'],
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'user-123'
  };

  describe('checkWorkingBackwardsCompleteness', () => {
    it('should return false for null or undefined analysis', () => {
      expect(checkWorkingBackwardsCompleteness(null)).toBe(false);
      expect(checkWorkingBackwardsCompleteness(undefined)).toBe(false);
    });

    it('should return false for analysis without post-its', () => {
      const analysis: WorkingBackwardsAnalysis = {
        id: 'wb-123',
        cvpId: 'cvp-123',
        title: 'Test Analysis',
        postIts: [],
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user-123'
      };

      expect(checkWorkingBackwardsCompleteness(analysis)).toBe(false);
    });

    it('should return false for analysis with insufficient content', () => {
      const analysis: WorkingBackwardsAnalysis = {
        id: 'wb-123',
        cvpId: 'cvp-123',
        title: 'Test Analysis',
        postIts: [
          { id: '1', question: 'customer', content: 'Short', position: { x: 0, y: 0 } },
          { id: '2', question: 'problem', content: 'Too short', position: { x: 0, y: 0 } }
        ],
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user-123'
      };

      expect(checkWorkingBackwardsCompleteness(analysis)).toBe(false);
    });

    it('should return false for analysis with less than 3 questions', () => {
      const analysis: WorkingBackwardsAnalysis = {
        id: 'wb-123',
        cvpId: 'cvp-123',
        title: 'Test Analysis',
        postIts: [
          { id: '1', question: 'customer', content: 'This is substantial content for customer question', position: { x: 0, y: 0 } },
          { id: '2', question: 'problem', content: 'This is substantial content for problem question', position: { x: 0, y: 0 } }
        ],
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user-123'
      };

      expect(checkWorkingBackwardsCompleteness(analysis)).toBe(false);
    });

    it('should return true for analysis with sufficient content in 3+ questions', () => {
      const analysis: WorkingBackwardsAnalysis = {
        id: 'wb-123',
        cvpId: 'cvp-123',
        title: 'Test Analysis',
        postIts: [
          { id: '1', question: 'customer', content: 'Large enterprises with complex infrastructure needs', position: { x: 0, y: 0 } },
          { id: '2', question: 'problem', content: 'Current migration processes are slow and error-prone', position: { x: 0, y: 0 } },
          { id: '3', question: 'big_idea', content: 'AI-powered automated migration platform', position: { x: 0, y: 0 } }
        ],
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user-123'
      };

      expect(checkWorkingBackwardsCompleteness(analysis)).toBe(true);
    });

    it('should return true for analysis with 5 complete questions', () => {
      const analysis: WorkingBackwardsAnalysis = {
        id: 'wb-123',
        cvpId: 'cvp-123',
        title: 'Test Analysis',
        postIts: [
          { id: '1', question: 'customer', content: 'Enterprise customers with cloud migration needs', position: { x: 0, y: 0 } },
          { id: '2', question: 'problem', content: 'Complex migration processes taking too long', position: { x: 0, y: 0 } },
          { id: '3', question: 'big_idea', content: 'Automated migration platform with AI assistance', position: { x: 0, y: 0 } },
          { id: '4', question: 'solution', content: 'AWS Migration Hub with custom automation', position: { x: 0, y: 0 } },
          { id: '5', question: 'benefits', content: 'Reduce migration time by 70%', position: { x: 0, y: 0 } }
        ],
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user-123'
      };

      expect(checkWorkingBackwardsCompleteness(analysis)).toBe(true);
    });
  });

  describe('validateCVPNarrativePrerequisites', () => {
    const completeWorkingBackwards: WorkingBackwardsAnalysis = {
      id: 'wb-123',
      cvpId: 'cvp-123',
      title: 'Complete Analysis',
      postIts: [
        { id: '1', question: 'customer', content: 'Enterprise customers with cloud migration needs', position: { x: 0, y: 0 } },
        { id: '2', question: 'problem', content: 'Complex migration processes taking too long', position: { x: 0, y: 0 } },
        { id: '3', question: 'big_idea', content: 'Automated migration platform with AI assistance', position: { x: 0, y: 0 } }
      ],
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      createdBy: 'user-123'
    };

    it('should return invalid for missing CVP', () => {
      const result = validateCVPNarrativePrerequisites(null, completeWorkingBackwards, mockPackagedOffering);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('CVP manquante');
    });

    it('should return invalid for CVP without title', () => {
      const cvpWithoutTitle = { ...mockCVP, title: '' };
      const result = validateCVPNarrativePrerequisites(cvpWithoutTitle, completeWorkingBackwards, mockPackagedOffering);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Le titre de la CVP est requis');
    });

    it('should return invalid for inactive CVP', () => {
      const inactiveCVP = { ...mockCVP, status: 'archived' as any };
      const result = validateCVPNarrativePrerequisites(inactiveCVP, completeWorkingBackwards, mockPackagedOffering);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('La CVP doit être active ou en brouillon pour générer un narrative');
    });

    it('should return invalid for missing Working Backwards', () => {
      const result = validateCVPNarrativePrerequisites(mockCVP, null, mockPackagedOffering);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Analyse Working Backwards manquante');
    });

    it('should return invalid for incomplete Working Backwards', () => {
      const incompleteWorkingBackwards: WorkingBackwardsAnalysis = {
        id: 'wb-123',
        cvpId: 'cvp-123',
        title: 'Incomplete Analysis',
        postIts: [
          { id: '1', question: 'customer', content: 'Short', position: { x: 0, y: 0 } }
        ],
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user-123'
      };

      const result = validateCVPNarrativePrerequisites(mockCVP, incompleteWorkingBackwards, mockPackagedOffering);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('L\'analyse Working Backwards doit contenir au moins 3 questions avec du contenu substantiel');
    });

    it('should return invalid for Working Backwards linked to wrong CVP', () => {
      const wrongWorkingBackwards = { ...completeWorkingBackwards, cvpId: 'different-cvp' };
      const result = validateCVPNarrativePrerequisites(mockCVP, wrongWorkingBackwards, mockPackagedOffering);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('L\'analyse Working Backwards n\'est pas associée à cette CVP');
    });

    it('should return invalid for missing packaged offering when referenced', () => {
      const result = validateCVPNarrativePrerequisites(mockCVP, completeWorkingBackwards, null);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('L\'offre packagée associée à la CVP est introuvable');
    });

    it('should return invalid for inactive packaged offering', () => {
      const inactiveOffering = { ...mockPackagedOffering, status: 'archived' as any };
      const result = validateCVPNarrativePrerequisites(mockCVP, completeWorkingBackwards, inactiveOffering);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('L\'offre packagée doit être active pour être incluse dans le narrative');
    });

    it('should provide recommendations for missing content', () => {
      const workingBackwardsWithoutCustomer: WorkingBackwardsAnalysis = {
        id: 'wb-123',
        cvpId: 'cvp-123',
        title: 'Analysis without customer',
        postIts: [
          { id: '2', question: 'problem', content: 'Complex migration processes taking too long', position: { x: 0, y: 0 } },
          { id: '3', question: 'big_idea', content: 'Automated migration platform with AI assistance', position: { x: 0, y: 0 } },
          { id: '4', question: 'solution', content: 'AWS Migration Hub with custom automation', position: { x: 0, y: 0 } }
        ],
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user-123'
      };

      const result = validateCVPNarrativePrerequisites(mockCVP, workingBackwardsWithoutCustomer, mockPackagedOffering);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Il est recommandé de définir le client cible pour un narrative de qualité');
    });

    it('should return valid for complete prerequisites', () => {
      const result = validateCVPNarrativePrerequisites(mockCVP, completeWorkingBackwards, mockPackagedOffering);
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should return valid for CVP without packaged offering', () => {
      const cvpWithoutOffering = { ...mockCVP, packagedOfferingId: undefined };
      const result = validateCVPNarrativePrerequisites(cvpWithoutOffering, completeWorkingBackwards, undefined);
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should handle draft CVP status', () => {
      const draftCVP = { ...mockCVP, status: 'draft' as any };
      const result = validateCVPNarrativePrerequisites(draftCVP, completeWorkingBackwards, mockPackagedOffering);
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('Other Helper Functions', () => {
    it('should format dates correctly', () => {
      expect(formatDate('2024-01-01T00:00:00Z')).toBe('01/01/2024');
      expect(formatDate(undefined)).toBe('-');
      expect(formatDate('')).toBe('-');
    });

    it('should get status labels correctly', () => {
      expect(getStatusLabel('active')).toBe('Actif');
      expect(getStatusLabel('draft')).toBe('Brouillon');
      expect(getStatusLabel('archived')).toBe('Archivé');
    });

    it('should get status badge classes correctly', () => {
      expect(getStatusBadgeClass('active')).toBe('badge-success');
      expect(getStatusBadgeClass('draft')).toBe('badge-ghost');
      expect(getStatusBadgeClass('inactive')).toBe('badge-warning');
      expect(getStatusBadgeClass('archived')).toBe('badge-error');
    });

    it('should validate CVP titles correctly', () => {
      expect(validateCVPTitle('')).toBe('Le titre est requis');
      expect(validateCVPTitle('AB')).toBe('Le titre doit contenir au moins 3 caractères');
      expect(validateCVPTitle('A'.repeat(201))).toBe('Le titre ne peut pas dépasser 200 caractères');
      expect(validateCVPTitle('Valid Title')).toBe(null);
    });

    it('should sanitize CVP titles correctly', () => {
      expect(sanitizeCVPTitle('  Title  with   spaces  ')).toBe('Title with spaces');
      expect(sanitizeCVPTitle('Normal Title')).toBe('Normal Title');
    });
  });
});