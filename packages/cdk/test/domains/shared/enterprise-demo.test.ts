import { describe, expect, it, test } from 'vitest';

/**
 * Tests pour les scripts de génération de données de démonstration Enterprise
 */

import {
  generateDefaultDemoEnterprise,
  generateDemoEnterprise,
  generateEnterpriseVariants,
  generateEnterpriseForSector,
  validateDemoEnterprise,
  getDemoEnterpriseStats
} from '../../../scripts/demo-generation/wave0-enterprise';
import type { Enterprise, EnterpriseSize } from '../../../src/shared/types';

describe('Enterprise Demo Generation', () => {
  describe('generateDefaultDemoEnterprise', () => {
    it('should generate a valid default enterprise', () => {
      const enterprise = generateDefaultDemoEnterprise();
      
      expect(enterprise).toBeDefined();
      expect(enterprise.id).toBeDefined();
      expect(enterprise.name).toBe('TechnoSolutions France');
      expect(enterprise.sector).toBe('Technologies de l\'information');
      expect(enterprise.size).toBe('PME');
      expect(enterprise.revenue).toBe(12500000);
      expect(enterprise.revenueCurrency).toBe('EUR');
      expect(enterprise.employeeCount).toBe(85);
      expect(enterprise.headquarters).toContain('Paris');
      expect(enterprise.website).toMatch(/^https?:\/\/.+/);
      expect(enterprise.description).toContain('TechnoSolutions France');
      expect(enterprise.isAIGenerated).toBe(false);
      expect(enterprise.aiGeneratedFields).toEqual([]);
      expect(enterprise.createdAt).toBeDefined();
      expect(enterprise.updatedAt).toBeDefined();
      expect(enterprise.createdBy).toBe('demo-script');
      expect(enterprise.updatedBy).toBe('demo-script');
    });

    it('should generate unique IDs for multiple calls', () => {
      const enterprise1 = generateDefaultDemoEnterprise();
      const enterprise2 = generateDefaultDemoEnterprise();
      
      expect(enterprise1.id).not.toBe(enterprise2.id);
    });

    it('should generate recent timestamps', () => {
      const enterprise = generateDefaultDemoEnterprise();
      const now = new Date();
      const createdAt = new Date(enterprise.createdAt);
      
      // Should be created within the last minute
      expect(now.getTime() - createdAt.getTime()).toBeLessThan(60000);
    });
  });

  describe('generateDemoEnterprise', () => {
    it('should generate different enterprises based on index', () => {
      const enterprise0 = generateDemoEnterprise(0);
      const enterprise1 = generateDemoEnterprise(1);
      const enterprise2 = generateDemoEnterprise(2);
      
      expect(enterprise0.name).toBe('TechnoSolutions France');
      expect(enterprise1.name).toBe('CloudFirst Consulting');
      expect(enterprise2.name).toBe('DataFlow Analytics');
      
      expect(enterprise0.sector).toBe('Technologies de l\'information');
      expect(enterprise1.sector).toBe('Conseil et services professionnels');
      expect(enterprise2.sector).toBe('Intelligence artificielle');
    });

    it('should cycle through enterprises when index exceeds available templates', () => {
      const enterprise3 = generateDemoEnterprise(3); // Should wrap to index 0
      const enterprise0 = generateDemoEnterprise(0);
      
      expect(enterprise3.name).toBe(enterprise0.name);
      expect(enterprise3.sector).toBe(enterprise0.sector);
    });

    it('should generate enterprises with consistent data', () => {
      const enterprise = generateDemoEnterprise(1); // CloudFirst Consulting
      
      expect(enterprise.size).toBe('ETI');
      expect(enterprise.revenue).toBe(45000000);
      expect(enterprise.employeeCount).toBe(320);
      expect(enterprise.headquarters).toContain('Lyon');
    });
  });

  describe('generateEnterpriseVariants', () => {
    it('should generate exactly 3 variants', () => {
      const variants = generateEnterpriseVariants();
      
      expect(variants).toHaveLength(3);
    });

    it('should generate different types of variants', () => {
      const variants = generateEnterpriseVariants();
      
      // Variant 0: Complete enterprise
      expect(variants[0].name).toBe('TechnoSolutions France');
      expect(variants[0].isAIGenerated).toBe(false);
      expect(variants[0].sector).toBeDefined();
      expect(variants[0].description).toBeDefined();
      
      // Variant 1: AI-generated enterprise
      expect(variants[1].name).toBe('CloudFirst Consulting');
      expect(variants[1].isAIGenerated).toBe(true);
      expect(variants[1].aiGeneratedFields).toContain('sector');
      expect(variants[1].aiGeneratedFields).toContain('description');
      expect(variants[1].aiGeneratedFields).toContain('website');
      
      // Variant 2: Minimal enterprise
      expect(variants[2].name).toBe('DataFlow Analytics');
      expect(variants[2].sector).toBeUndefined();
      expect(variants[2].size).toBeUndefined();
      expect(variants[2].revenue).toBeUndefined();
      expect(variants[2].employeeCount).toBeUndefined();
      expect(variants[2].headquarters).toBeUndefined();
      expect(variants[2].website).toBeUndefined();
      expect(variants[2].description).toBeUndefined();
    });
  });

  describe('generateEnterpriseForSector', () => {
    it('should return matching enterprise for known sectors', () => {
      const techEnterprise = generateEnterpriseForSector('Technologies');
      const consultingEnterprise = generateEnterpriseForSector('Conseil');
      const aiEnterprise = generateEnterpriseForSector('Intelligence artificielle');
      
      expect(techEnterprise.name).toBe('TechnoSolutions France');
      expect(consultingEnterprise.name).toBe('CloudFirst Consulting');
      expect(aiEnterprise.name).toBe('DataFlow Analytics');
    });

    it('should return default enterprise for unknown sectors', () => {
      const unknownSectorEnterprise = generateEnterpriseForSector('Secteur inexistant');
      const defaultEnterprise = generateDefaultDemoEnterprise();
      
      expect(unknownSectorEnterprise.name).toBe(defaultEnterprise.name);
      expect(unknownSectorEnterprise.sector).toBe(defaultEnterprise.sector);
    });

    it('should handle case-insensitive sector matching', () => {
      const lowerCaseMatch = generateEnterpriseForSector('technologies');
      const upperCaseMatch = generateEnterpriseForSector('TECHNOLOGIES');
      
      expect(lowerCaseMatch.name).toBe('TechnoSolutions France');
      expect(upperCaseMatch.name).toBe('TechnoSolutions France');
    });
  });

  describe('validateDemoEnterprise', () => {
    it('should validate a correct enterprise', () => {
      const enterprise = generateDefaultDemoEnterprise();
      
      expect(validateDemoEnterprise(enterprise)).toBe(true);
    });

    it('should reject enterprise with invalid name', () => {
      const enterprise = generateDefaultDemoEnterprise();
      enterprise.name = ''; // Invalid: too short
      
      expect(validateDemoEnterprise(enterprise)).toBe(false);
    });

    it('should reject enterprise with invalid website URL', () => {
      const enterprise = generateDefaultDemoEnterprise();
      enterprise.website = 'invalid-url'; // Invalid: not a proper URL
      
      expect(validateDemoEnterprise(enterprise)).toBe(false);
    });

    it('should reject enterprise with invalid revenue', () => {
      const enterprise = generateDefaultDemoEnterprise();
      enterprise.revenue = -1000; // Invalid: negative revenue
      
      expect(validateDemoEnterprise(enterprise)).toBe(false);
    });

    it('should reject enterprise with invalid employee count', () => {
      const enterprise = generateDefaultDemoEnterprise();
      enterprise.employeeCount = 0; // Invalid: must be at least 1
      
      expect(validateDemoEnterprise(enterprise)).toBe(false);
    });

    it('should warn about size coherence issues but not reject', () => {
      const enterprise = generateDefaultDemoEnterprise();
      enterprise.size = '1-10'; // 1-10 with 85 employees is incoherent
      enterprise.employeeCount = 85; // Should be < 10 for TPE
      
      // Should still validate (warning only)
      expect(validateDemoEnterprise(enterprise)).toBe(true);
    });

    it('should handle enterprises with optional fields undefined', () => {
      const enterprise = generateDefaultDemoEnterprise();
      enterprise.website = undefined;
      enterprise.revenue = undefined;
      enterprise.employeeCount = undefined;
      
      expect(validateDemoEnterprise(enterprise)).toBe(true);
    });
  });

  describe('getDemoEnterpriseStats', () => {
    it('should return correct statistics', () => {
      const stats = getDemoEnterpriseStats();
      
      expect(stats.total).toBe(3);
      expect(stats.bySector).toEqual({
        'Technologies de l\'information': 1,
        'Conseil et services professionnels': 1,
        'Intelligence artificielle': 1
      });
      expect(stats.bySize).toEqual({
        'PME': 2,
        'ETI': 1
      });
      expect(stats.totalRevenue).toBe(65700000); // 12.5M + 45M + 8.2M
      expect(stats.totalEmployees).toBe(450); // 85 + 320 + 45
    });

    it('should calculate correct averages', () => {
      const stats = getDemoEnterpriseStats();
      
      const avgRevenue = Math.round(stats.totalRevenue / stats.total);
      const avgEmployees = Math.round(stats.totalEmployees / stats.total);
      
      expect(avgRevenue).toBe(21900000); // ~21.9M EUR average
      expect(avgEmployees).toBe(150); // 150 employees average
    });
  });

  describe('Data Consistency', () => {
    it('should generate enterprises with coherent size classifications', () => {
      const enterprises = [
        generateDemoEnterprise(0), // PME
        generateDemoEnterprise(1), // ETI
        generateDemoEnterprise(2)  // PME
      ];

      enterprises.forEach(enterprise => {
        if (enterprise.size && enterprise.revenue && enterprise.employeeCount) {
          switch (enterprise.size) {
            case '1-10':
              expect(enterprise.employeeCount).toBeLessThan(10);
              expect(enterprise.revenue).toBeLessThan(2000000);
              break;
            case '11-250':
              expect(enterprise.employeeCount).toBeGreaterThanOrEqual(10);
              expect(enterprise.employeeCount).toBeLessThan(250);
              expect(enterprise.revenue).toBeLessThan(50000000);
              break;
            case '251-5000':
              expect(enterprise.employeeCount).toBeGreaterThanOrEqual(250);
              expect(enterprise.employeeCount).toBeLessThan(5000);
              expect(enterprise.revenue).toBeLessThan(1500000000);
              break;
            case '5000+':
              expect(
                enterprise.employeeCount >= 5000 || enterprise.revenue >= 1500000000
              ).toBe(true);
              break;
          }
        }
      });
    });

    it('should generate enterprises with valid French addresses', () => {
      const enterprises = [
        generateDemoEnterprise(0),
        generateDemoEnterprise(1),
        generateDemoEnterprise(2)
      ];

      enterprises.forEach(enterprise => {
        if (enterprise.headquarters) {
          expect(enterprise.headquarters).toMatch(/France$/);
          expect(enterprise.headquarters).toMatch(/\d{5}/); // French postal code
        }
      });
    });

    it('should generate enterprises with valid website URLs', () => {
      const enterprises = [
        generateDemoEnterprise(0),
        generateDemoEnterprise(1),
        generateDemoEnterprise(2)
      ];

      enterprises.forEach(enterprise => {
        if (enterprise.website) {
          expect(enterprise.website).toMatch(/^https:\/\/.+\.(com|fr)$/);
        }
      });
    });

    it('should generate enterprises with realistic descriptions', () => {
      const enterprises = [
        generateDemoEnterprise(0),
        generateDemoEnterprise(1),
        generateDemoEnterprise(2)
      ];

      enterprises.forEach(enterprise => {
        if (enterprise.description) {
          expect(enterprise.description.length).toBeGreaterThan(100);
          expect(enterprise.description.length).toBeLessThan(1000);
          expect(enterprise.description).toContain(enterprise.name);
        }
      });
    });
  });

  describe('Integration with Demo System', () => {
    it('should generate enterprises compatible with BaseEntity interface', () => {
      const enterprise = generateDefaultDemoEnterprise();
      
      // BaseEntity required fields
      expect(enterprise.id).toBeDefined();
      expect(typeof enterprise.id).toBe('string');
      expect(enterprise.createdAt).toBeDefined();
      expect(enterprise.updatedAt).toBeDefined();
      expect(enterprise.createdBy).toBeDefined();
      expect(enterprise.updatedBy).toBeDefined();
      
      // Valid ISO date strings
      expect(() => new Date(enterprise.createdAt)).not.toThrow();
      expect(() => new Date(enterprise.updatedAt)).not.toThrow();
    });

    it('should generate enterprises with demo-specific metadata', () => {
      const enterprise = generateDefaultDemoEnterprise();
      
      expect(enterprise.createdBy).toBe('demo-script');
      expect(enterprise.updatedBy).toBe('demo-script');
    });

    it('should generate enterprises that can be serialized to JSON', () => {
      const enterprise = generateDefaultDemoEnterprise();
      
      expect(() => JSON.stringify(enterprise)).not.toThrow();
      
      const serialized = JSON.stringify(enterprise);
      const deserialized = JSON.parse(serialized);
      
      expect(deserialized.name).toBe(enterprise.name);
      expect(deserialized.id).toBe(enterprise.id);
    });
  });
});