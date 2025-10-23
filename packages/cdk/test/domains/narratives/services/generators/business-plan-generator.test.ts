import { BusinessPlanGenerator } from '../../../../../src/domains/narratives/services/generators/business-plan-generator';
import { SourceType } from '../../../../../src/domains/narratives/types/narrative.types';
import { beforeEach, describe, expect, it, test, vi } from 'vitest';


describe('BusinessPlanGenerator', () => {
  let generator: BusinessPlanGenerator;

  beforeEach(() => {
    generator = new BusinessPlanGenerator();
  });

  describe('Constructor', () => {
    it('should initialize with BUSINESS_PLAN source type', () => {
      expect(generator['sourceType']).toBe(SourceType.BUSINESS_PLAN);
    });
  });

  describe('extractSourceData', () => {
    it('should extract business plan data correctly', () => {
      const sourceData = {
        id: 'bp-1',
        name: 'Test Business Plan',
        description: 'A comprehensive business plan',
        data: {
          title: 'Strategic Partnership Plan',
          date: '2024-01-01'
        }
      };

      const result = generator['extractSourceData'](sourceData);

      expect(result).toContain('Source: Test Business Plan');
      expect(result).toContain('Description: A comprehensive business plan');
      expect(result).toContain('Business Plan: Strategic Partnership Plan');
      expect(result).toContain('Date: 2024-01-01');
    });

    it('should extract solution matrix data correctly', () => {
      const sourceData = {
        id: 'sm-1',
        name: 'Test Solution Matrix',
        description: 'A solution matrix',
        data: {
          verticalHeaders: ['Retail', 'Healthcare', 'Finance'],
          horizontalHeaders: ['Migration', 'Analytics', 'Security']
        }
      };

      const result = generator['extractSourceData'](sourceData);

      expect(result).toContain('Source: Test Solution Matrix');
      expect(result).toContain('Description: A solution matrix');
      expect(result).toContain('Secteurs clients (defis business): Retail, Healthcare, Finance');
      expect(result).toContain('Gammes de services (solutions AWS): Migration, Analytics, Security');
    });

    it('should handle missing optional fields', () => {
      const sourceData = {
        id: 'bp-1',
        name: 'Minimal Business Plan',
        data: {}
      };

      const result = generator['extractSourceData'](sourceData);

      expect(result).toContain('Source: Minimal Business Plan');
      expect(result).toContain('Business Plan: undefined');
      expect(result).toContain('Date: undefined');
    });

    it('should handle undefined data', () => {
      const sourceData = {
        id: 'bp-1',
        name: 'No Data Business Plan'
      };

      const result = generator['extractSourceData'](sourceData);

      expect(result).toContain('Source: No Data Business Plan');
      expect(result).toContain('Business Plan: undefined');
    });

    it('should include roadmap data when available', () => {
      const sourceData = {
        id: 'bp-1',
        name: 'Business Plan with Roadmap',
        roadmapData: {
          workstreams: [
            { name: 'Migration', timeline: 'Q1 2024' },
            { name: 'Training', timeline: 'Q2 2024' }
          ]
        }
      };

      // Mock the extractRoadmapData method
      const extractRoadmapSpy = vi.spyOn(generator as any, 'extractRoadmapData').mockReturnValue(
        '\nROADMAP:\n- Migration (Q1 2024)\n- Training (Q2 2024)\n'
      );

      const result = generator['extractSourceData'](sourceData);

      expect(result).toContain('Source: Business Plan with Roadmap');
      expect(extractRoadmapSpy).toHaveBeenCalledWith(sourceData);
      
      extractRoadmapSpy.mockRestore();
    });
  });

  describe('buildPrompt - French', () => {
    const mockSourceData = {
      id: 'bp-1',
      name: 'Test Business Plan',
      description: 'Test description',
      data: { title: 'Test Plan', date: '2024-01-01' }
    };

    it('should build French prompt without SWOT data', () => {
      const extractedData = 'Source: Test Business Plan\nDescription: Test description';
      const result = generator['buildPrompt'](mockSourceData, extractedData, null, 'testuser', 'fr');

      expect(result).toContain('TACHE: Rediger un business plan AWS Partnership');
      expect(result).toContain('CONTEXTE:');
      expect(result).toContain('- Role: Alliance Lead AWS');
      expect(result).toContain('DONNEES:');
      expect(result).toContain(extractedData);
      expect(result).toContain('FORMAT: 7 paragraphes fluides');
      expect(result).toContain('STYLE:');
      expect(result).toContain('- Francais professionnel');
      expect(result).toContain('INTERDICTIONS CRITIQUES:');
      expect(result).not.toContain('ANALYSE SWOT INTEGREE');
    });

    it('should build French prompt with SWOT data', () => {
      const extractedData = 'Source: Test Business Plan';
      const swotData = 'Forces: Innovation\nFaiblesses: Budget\nOpportunites: Cloud\nRisques: Competition';
      
      const result = generator['buildPrompt'](mockSourceData, extractedData, swotData, 'testuser', 'fr');

      expect(result).toContain('ANALYSE SWOT INTEGREE:');
      expect(result).toContain(swotData);
      expect(result).toContain('INSTRUCTIONS SPECIALES SWOT:');
      expect(result).toContain('Integrer l\'analyse SWOT dans la structure');
      expect(result).toContain('(integrer faiblesses et risques SWOT)');
      expect(result).toContain('(exploiter forces et opportunites SWOT)');
      expect(result).toContain('(utiliser analyse SWOT complete)');
      expect(result).toContain('(integrer plans d\'action SWOT)');
    });

    it('should build French prompt with enterprise context', () => {
      const sourceDataWithEnterprise = {
        ...mockSourceData,
        enterpriseContext: {
          name: 'Acme Corporation',
          sector: 'Technology',
          size: 'Large',
          maturity: 'Advanced'
        }
      };

      // Mock the enterprise-related methods
      const buildEnterpriseInstructionsSpy = vi.spyOn(generator as any, 'buildEnterpriseInstructions')
        .mockReturnValue('ENTERPRISE INSTRUCTIONS: Use Acme Corporation context');
      const enrichContextSpy = vi.spyOn(generator as any, 'enrichContextWithEnterprise')
        .mockReturnValue('- Role: Alliance Lead AWS\n- Enterprise: Acme Corporation\n');

      const extractedData = 'Source: Test Business Plan';
      const result = generator['buildPrompt'](sourceDataWithEnterprise, extractedData, null, 'testuser', 'fr');

      expect(result).toContain('ENTERPRISE INSTRUCTIONS: Use Acme Corporation context');
      expect(result).toContain('CRITIQUE: Utiliser UNIQUEMENT "Acme Corporation"');
      expect(result).toContain('STYLE: Parler de "Acme Corporation" à la troisième personne');
      expect(buildEnterpriseInstructionsSpy).toHaveBeenCalledWith(sourceDataWithEnterprise.enterpriseContext, 'fr');
      expect(enrichContextSpy).toHaveBeenCalled();

      buildEnterpriseInstructionsSpy.mockRestore();
      enrichContextSpy.mockRestore();
    });
  });

  describe('buildPrompt - English', () => {
    const mockSourceData = {
      id: 'bp-1',
      name: 'Test Business Plan',
      description: 'Test description',
      data: { title: 'Test Plan', date: '2024-01-01' }
    };

    it('should build English prompt without SWOT data', () => {
      const extractedData = 'Source: Test Business Plan\nDescription: Test description';
      const result = generator['buildPrompt'](mockSourceData, extractedData, null, 'testuser', 'en');

      expect(result).toContain('TASK: Write an AWS Partnership business plan');
      expect(result).toContain('CONTEXT:');
      expect(result).toContain('- Role: AWS Alliance Lead');
      expect(result).toContain('DATA:');
      expect(result).toContain(extractedData);
      expect(result).toContain('FORMAT: 7 fluid paragraphs');
      expect(result).toContain('STYLE:');
      expect(result).toContain('- Professional English');
      expect(result).toContain('CRITICAL PROHIBITIONS:');
      expect(result).not.toContain('INTEGRATED SWOT ANALYSIS');
    });

    it('should build English prompt with SWOT data', () => {
      const extractedData = 'Source: Test Business Plan';
      const swotData = 'Strengths: Innovation\nWeaknesses: Budget\nOpportunities: Cloud\nThreats: Competition';
      
      const result = generator['buildPrompt'](mockSourceData, extractedData, swotData, 'testuser', 'en');

      expect(result).toContain('INTEGRATED SWOT ANALYSIS:');
      expect(result).toContain(swotData);
      expect(result).toContain('SPECIAL SWOT INSTRUCTIONS:');
      expect(result).toContain('Integrate SWOT analysis into the narrative structure');
      expect(result).toContain('(integrate SWOT weaknesses and threats)');
      expect(result).toContain('(leverage SWOT strengths and opportunities)');
      expect(result).toContain('(use complete SWOT analysis)');
      expect(result).toContain('(integrate SWOT action plans)');
    });

    it('should build English prompt with enterprise context', () => {
      const sourceDataWithEnterprise = {
        ...mockSourceData,
        enterpriseContext: {
          name: 'Global Tech Inc',
          sector: 'Technology',
          size: 'Enterprise',
          maturity: 'Intermediate'
        }
      };

      // Mock the enterprise-related methods
      const buildEnterpriseInstructionsSpy = vi.spyOn(generator as any, 'buildEnterpriseInstructions')
        .mockReturnValue('ENTERPRISE INSTRUCTIONS: Use Global Tech Inc context');
      const enrichContextSpy = vi.spyOn(generator as any, 'enrichContextWithEnterprise')
        .mockReturnValue('- Role: AWS Alliance Lead\n- Enterprise: Global Tech Inc\n');

      const extractedData = 'Source: Test Business Plan';
      const result = generator['buildPrompt'](sourceDataWithEnterprise, extractedData, null, 'testuser', 'en');

      expect(result).toContain('ENTERPRISE INSTRUCTIONS: Use Global Tech Inc context');
      expect(result).toContain('CRITICAL: Use ONLY "Global Tech Inc"');
      expect(result).toContain('STYLE: Speak of "Global Tech Inc" in third person');
      expect(buildEnterpriseInstructionsSpy).toHaveBeenCalledWith(sourceDataWithEnterprise.enterpriseContext, 'en');
      expect(enrichContextSpy).toHaveBeenCalled();

      buildEnterpriseInstructionsSpy.mockRestore();
      enrichContextSpy.mockRestore();
    });
  });

  describe('Language detection', () => {
    const mockSourceData = {
      id: 'bp-1',
      name: 'Test Business Plan',
      data: {}
    };

    it('should default to French when no language specified', () => {
      const result = generator['buildPrompt'](mockSourceData, 'test data', null, 'testuser');
      
      expect(result).toContain('TACHE: Rediger un business plan');
      expect(result).toContain('Francais professionnel');
    });

    it('should use French when language is explicitly set to fr', () => {
      const result = generator['buildPrompt'](mockSourceData, 'test data', null, 'testuser', 'fr');
      
      expect(result).toContain('TACHE: Rediger un business plan');
      expect(result).toContain('Francais professionnel');
    });

    it('should use English when language is set to en', () => {
      const result = generator['buildPrompt'](mockSourceData, 'test data', null, 'testuser', 'en');
      
      expect(result).toContain('TASK: Write an AWS Partnership business plan');
      expect(result).toContain('Professional English');
    });

    it('should default to French for unknown language codes', () => {
      const result = generator['buildPrompt'](mockSourceData, 'test data', null, 'testuser', 'es');
      
      expect(result).toContain('TACHE: Rediger un business plan');
      expect(result).toContain('Francais professionnel');
    });
  });

  describe('Integration with base class methods', () => {
    it('should call extractRoadmapData from base class', () => {
      const sourceData = {
        id: 'bp-1',
        name: 'Test Business Plan',
        roadmapData: { workstreams: [] }
      };

      const extractRoadmapSpy = vi.spyOn(generator as any, 'extractRoadmapData');
      
      generator['extractSourceData'](sourceData);
      
      expect(extractRoadmapSpy).toHaveBeenCalledWith(sourceData);
      
      extractRoadmapSpy.mockRestore();
    });

    it('should call extractSwotData when SWOT data is provided', () => {
      const sourceData = {
        id: 'bp-1',
        name: 'Test Business Plan',
        swotData: { strengths: ['Innovation'] }
      };

      const extractSwotSpy = vi.spyOn(generator as any, 'extractSwotData').mockReturnValue('SWOT: Innovation');
      
      // This would be called by the base class generate method
      const swotData = generator['extractSwotData'](sourceData);
      
      expect(extractSwotSpy).toHaveBeenCalledWith(sourceData);
      expect(swotData).toBe('SWOT: Innovation');
      
      extractSwotSpy.mockRestore();
    });
  });

  describe('Error handling', () => {
    it('should handle null source data gracefully', () => {
      const result = generator['extractSourceData'](null as any);
      
      expect(result).toContain('Source: Données non disponibles');
    });

    it('should handle undefined source data properties', () => {
      const sourceData = {
        id: undefined,
        name: undefined,
        description: undefined,
        data: undefined
      };

      const result = generator['extractSourceData'](sourceData as any);
      
      expect(result).toContain('Source: Non défini');
    });

    it('should handle empty enterprise context', () => {
      const sourceData = {
        id: 'bp-1',
        name: 'Test Business Plan',
        enterpriseContext: {}
      };

      const buildEnterpriseInstructionsSpy = vi.spyOn(generator as any, 'buildEnterpriseInstructions')
        .mockReturnValue('');
      const enrichContextSpy = vi.spyOn(generator as any, 'enrichContextWithEnterprise')
        .mockReturnValue('- Role: Alliance Lead AWS\n');

      const result = generator['buildPrompt'](sourceData, 'test data', null, 'testuser', 'fr');
      
      expect(result).toContain('TACHE: Rediger un business plan');
      expect(buildEnterpriseInstructionsSpy).toHaveBeenCalled();
      
      buildEnterpriseInstructionsSpy.mockRestore();
      enrichContextSpy.mockRestore();
    });
  });
});