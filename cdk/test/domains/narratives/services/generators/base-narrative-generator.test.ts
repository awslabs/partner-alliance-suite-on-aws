import { BaseNarrativeGenerator, SourceData, GenerationResult } from '../../../../../src/domains/narratives/services/generators/base-narrative-generator';
import { SourceType } from '../../../../../src/domains/narratives/types/narrative.types';

// Classe concrète pour tester la classe abstraite
import { beforeEach, describe, expect, it, test } from 'vitest';

class TestNarrativeGenerator extends BaseNarrativeGenerator {
  constructor() {
    super(SourceType.CVP);
  }

  protected buildPrompt(
    sourceData: SourceData, 
    extractedData: string, 
    swotData: string | null, 
    userName: string,
    language: string = 'fr'
  ): string {
    return `Test prompt for ${sourceData.name} by ${userName} in ${language}. Data: ${extractedData}. SWOT: ${swotData || 'None'}`;
  }

  protected extractSourceData(sourceData: SourceData): string {
    return `Extracted: ${sourceData.name} - ${sourceData.description || 'No description'}`;
  }
}

describe('BaseNarrativeGenerator', () => {
  let generator: TestNarrativeGenerator;

  beforeEach(() => {
    generator = new TestNarrativeGenerator();
  });

  const createMockSourceData = (overrides: Partial<SourceData> = {}): SourceData => ({
    id: 'test-id',
    name: 'Test Source',
    description: 'Test description',
    ...overrides
  });

  describe('generatePrompt', () => {
    it('should generate prompt with basic data', () => {
      const sourceData = createMockSourceData();
      const result = generator.generatePrompt(sourceData, 'TestUser');

      expect(result.prompt).toContain('Test prompt for Test Source by TestUser in fr');
      expect(result.extractedData).toBe('Extracted: Test Source - Test description');
      expect(result.swotData).toBeNull();
    });

    it('should generate prompt in English when specified', () => {
      const sourceData = createMockSourceData();
      const result = generator.generatePrompt(sourceData, 'TestUser', 'en');

      expect(result.prompt).toContain('Test prompt for Test Source by TestUser in en');
    });

    it('should include SWOT data when available', () => {
      const sourceData = createMockSourceData({
        swotAnalysis: {
          strengths: [
            { title: 'Strong team', description: 'Experienced developers', actionPlan: 'Expand team' }
          ],
          weaknesses: [
            { title: 'Limited budget', description: 'Tight financial constraints', actionPlan: 'Seek funding' }
          ]
        }
      });

      const result = generator.generatePrompt(sourceData, 'TestUser');

      expect(result.swotData).toContain('FORCES (facteurs internes positifs)');
      expect(result.swotData).toContain('Strong team: Experienced developers');
      expect(result.swotData).toContain('Plan d\'amplification: Expand team');
      expect(result.swotData).toContain('FAIBLESSES (facteurs internes negatifs)');
      expect(result.swotData).toContain('Limited budget: Tight financial constraints');
      expect(result.swotData).toContain('Plan de mitigation: Seek funding');
    });
  });

  describe('extractSwotData', () => {
    it('should return null when no SWOT analysis', () => {
      const sourceData = createMockSourceData();
      const result = generator['extractSwotData'](sourceData);

      expect(result).toBeNull();
    });

    it('should extract strengths in French', () => {
      const sourceData = createMockSourceData({
        swotAnalysis: {
          strengths: [
            { title: 'Innovation', description: 'Strong R&D capabilities' },
            { title: 'Market position', description: 'Leading market share', actionPlan: 'Maintain leadership' }
          ]
        }
      });

      const result = generator['extractSwotData'](sourceData, 'fr');

      expect(result).toContain('FORCES (facteurs internes positifs)');
      expect(result).toContain('- Innovation: Strong R&D capabilities');
      expect(result).toContain('- Market position: Leading market share');
      expect(result).toContain('Plan d\'amplification: Maintain leadership');
    });

    it('should extract weaknesses in French', () => {
      const sourceData = createMockSourceData({
        swotAnalysis: {
          weaknesses: [
            { title: 'High costs', description: 'Expensive operations', actionPlan: 'Cost optimization' }
          ]
        }
      });

      const result = generator['extractSwotData'](sourceData, 'fr');

      expect(result).toContain('FAIBLESSES (facteurs internes negatifs)');
      expect(result).toContain('- High costs: Expensive operations');
      expect(result).toContain('Plan de mitigation: Cost optimization');
    });

    it('should extract opportunities in French', () => {
      const sourceData = createMockSourceData({
        swotAnalysis: {
          opportunities: [
            { title: 'New markets', description: 'Emerging market opportunities', actionPlan: 'Market expansion' }
          ]
        }
      });

      const result = generator['extractSwotData'](sourceData, 'fr');

      expect(result).toContain('OPPORTUNITES (facteurs externes positifs)');
      expect(result).toContain('- New markets: Emerging market opportunities');
      expect(result).toContain('Plan d\'acceleration: Market expansion');
    });

    it('should extract threats in French', () => {
      const sourceData = createMockSourceData({
        swotAnalysis: {
          threats: [
            { title: 'Competition', description: 'Increasing competition', actionPlan: 'Differentiation strategy' }
          ]
        }
      });

      const result = generator['extractSwotData'](sourceData, 'fr');

      expect(result).toContain('RISQUES (facteurs externes negatifs)');
      expect(result).toContain('- Competition: Increasing competition');
      expect(result).toContain('Plan d\'adressage: Differentiation strategy');
    });

    it('should extract SWOT data in English', () => {
      const sourceData = createMockSourceData({
        swotAnalysis: {
          strengths: [{ title: 'Innovation', description: 'Strong R&D' }],
          weaknesses: [{ title: 'Costs', description: 'High expenses' }],
          opportunities: [{ title: 'Markets', description: 'New opportunities' }],
          threats: [{ title: 'Competition', description: 'Market pressure' }]
        }
      });

      const result = generator['extractSwotData'](sourceData, 'en');

      expect(result).toContain('STRENGTHS (positive internal factors)');
      expect(result).toContain('WEAKNESSES (negative internal factors)');
      expect(result).toContain('OPPORTUNITIES (positive external factors)');
      expect(result).toContain('THREATS (negative external factors)');
    });

    it('should handle SWOT items without action plans', () => {
      const sourceData = createMockSourceData({
        swotAnalysis: {
          strengths: [
            { title: 'Innovation', description: 'Strong R&D capabilities' }
          ]
        }
      });

      const result = generator['extractSwotData'](sourceData);

      expect(result).toContain('- Innovation: Strong R&D capabilities');
      expect(result).not.toContain('Plan d\'amplification');
    });

    it('should return null for empty SWOT sections', () => {
      const sourceData = createMockSourceData({
        swotAnalysis: {
          strengths: [],
          weaknesses: [],
          opportunities: [],
          threats: []
        }
      });

      const result = generator['extractSwotData'](sourceData);

      expect(result).toBeNull();
    });
  });

  describe('getSwotLabels', () => {
    it('should return French labels by default', () => {
      const labels = generator['getSwotLabels']('fr');

      expect(labels.strengths).toBe('FORCES (facteurs internes positifs)');
      expect(labels.weaknesses).toBe('FAIBLESSES (facteurs internes negatifs)');
      expect(labels.opportunities).toBe('OPPORTUNITES (facteurs externes positifs)');
      expect(labels.threats).toBe('RISQUES (facteurs externes negatifs)');
      expect(labels.amplificationPlan).toBe('Plan d\'amplification');
      expect(labels.mitigationPlan).toBe('Plan de mitigation');
      expect(labels.accelerationPlan).toBe('Plan d\'acceleration');
      expect(labels.addressingPlan).toBe('Plan d\'adressage');
    });

    it('should return English labels when specified', () => {
      const labels = generator['getSwotLabels']('en');

      expect(labels.strengths).toBe('STRENGTHS (positive internal factors)');
      expect(labels.weaknesses).toBe('WEAKNESSES (negative internal factors)');
      expect(labels.opportunities).toBe('OPPORTUNITIES (positive external factors)');
      expect(labels.threats).toBe('THREATS (negative external factors)');
      expect(labels.amplificationPlan).toBe('Amplification plan');
      expect(labels.mitigationPlan).toBe('Mitigation plan');
      expect(labels.accelerationPlan).toBe('Acceleration plan');
      expect(labels.addressingPlan).toBe('Addressing plan');
    });
  });

  describe('enrichContextWithEnterprise', () => {
    it('should return base context when no enterprise context', () => {
      const baseContext = 'Base context';
      const result = generator['enrichContextWithEnterprise'](baseContext, null);

      expect(result).toBe(baseContext);
    });

    it('should return base context when enterprise context has no name', () => {
      const baseContext = 'Base context';
      const enterpriseContext = { sector: 'Technology' };
      const result = generator['enrichContextWithEnterprise'](baseContext, enterpriseContext);

      expect(result).toBe(baseContext);
    });

    it('should enrich context with basic enterprise info', () => {
      const baseContext = 'Base context\n';
      const enterpriseContext = { name: 'TechCorp' };
      const result = generator['enrichContextWithEnterprise'](baseContext, enterpriseContext);

      expect(result).toContain('Base context');
      expect(result).toContain('- Entreprise partenaire: TechCorp');
      expect(result).toContain('- STYLE NARRATIF: Toujours utiliser "TechCorp"');
      expect(result).toContain('- PERSPECTIVE: Parler de "TechCorp" comme d\'un partenaire externe');
    });

    it('should enrich context with full enterprise info', () => {
      const baseContext = 'Base context\n';
      const enterpriseContext = {
        name: 'TechCorp',
        sector: 'Technology',
        size: 'Large',
        description: 'Leading tech company',
        strategy: 'Digital transformation',
        employeeCount: 5000
      };
      const result = generator['enrichContextWithEnterprise'](baseContext, enterpriseContext);

      expect(result).toContain('- Entreprise partenaire: TechCorp (Technology) - Large');
      expect(result).toContain('- Profil entreprise: Leading tech company');
      expect(result).toContain('- Stratégie entreprise: Digital transformation');
      expect(result).toContain('- Taille équipe: 5000 employés');
    });
  });

  describe('buildEnterpriseInstructions', () => {
    it('should return empty string when no enterprise context', () => {
      const result = generator['buildEnterpriseInstructions'](null);

      expect(result).toBe('');
    });

    it('should return empty string when enterprise context has no name', () => {
      const enterpriseContext = { sector: 'Technology' };
      const result = generator['buildEnterpriseInstructions'](enterpriseContext);

      expect(result).toBe('');
    });

    it('should build French instructions by default', () => {
      const enterpriseContext = {
        name: 'TechCorp',
        sector: 'Technology',
        size: 'Large',
        strategy: 'Innovation'
      };
      const result = generator['buildEnterpriseInstructions'](enterpriseContext);

      expect(result).toContain('INSTRUCTIONS CONTEXTE ENTREPRISE - STYLE NARRATIF');
      expect(result).toContain('OBLIGATOIRE: Utiliser EXCLUSIVEMENT le nom "TechCorp"');
      expect(result).toContain('INTERDICTION ABSOLUE: Ne JAMAIS écrire "notre entreprise"');
      expect(result).toContain('CONTEXTE SECTEUR: Adapter les exemples spécifiquement au secteur "Technology"');
      expect(result).toContain('CONTEXTE TAILLE: Recommandations adaptées à une entreprise "Large"');
      expect(result).toContain('CONTEXTE STRATÉGIE: Aligner avec l\'objectif "Innovation"');
      expect(result).toContain('EXEMPLES DE FORMULATIONS CORRECTES');
      expect(result).toContain('EXEMPLES DE FORMULATIONS INTERDITES');
    });

    it('should build English instructions when specified', () => {
      const enterpriseContext = {
        name: 'TechCorp',
        sector: 'Technology',
        size: 'Large',
        strategy: 'Innovation'
      };
      const result = generator['buildEnterpriseInstructions'](enterpriseContext, 'en');

      expect(result).toContain('ENTERPRISE CONTEXT INSTRUCTIONS - NARRATIVE STYLE');
      expect(result).toContain('MANDATORY: Use EXCLUSIVELY the name "TechCorp"');
      expect(result).toContain('ABSOLUTE PROHIBITION: NEVER write "our company"');
      expect(result).toContain('SECTOR CONTEXT: Adapt examples specifically to the "Technology" sector');
      expect(result).toContain('SIZE CONTEXT: Recommendations adapted to a "Large" company');
      expect(result).toContain('STRATEGY CONTEXT: Align with the objective "Innovation"');
      expect(result).toContain('CORRECT FORMULATION EXAMPLES');
      expect(result).toContain('PROHIBITED FORMULATION EXAMPLES');
    });
  });

  describe('extractRoadmapData', () => {
    it('should return empty string when no roadmap', () => {
      const sourceData = createMockSourceData();
      const result = generator['extractRoadmapData'](sourceData);

      expect(result).toBe('');
    });

    it('should extract workstreams data', () => {
      const sourceData = createMockSourceData({
        roadmap: {
          workstreams: [
            {
              name: 'Development',
              description: 'Software development workstream',
              activities: [
                { name: 'Design', startDate: '2024-01-01', endDate: '2024-02-01' },
                { name: 'Implementation' }
              ]
            },
            {
              name: 'Testing',
              activities: []
            }
          ]
        }
      });

      const result = generator['extractRoadmapData'](sourceData);

      expect(result).toContain('Workstreams detailles:');
      expect(result).toContain('- Development: Software development workstream');
      expect(result).toContain('Activites: Design (2024-01-01 - 2024-02-01), Implementation');
      expect(result).toContain('- Testing: Workstream strategique');
    });

    it('should extract milestones data', () => {
      const sourceData = createMockSourceData({
        roadmap: {
          milestones: [
            {
              name: 'MVP Release',
              targetDate: '2024-06-01',
              description: 'Minimum viable product release'
            },
            {
              name: 'Beta Launch',
              description: 'Beta version launch'
            }
          ]
        }
      });

      const result = generator['extractRoadmapData'](sourceData);

      expect(result).toContain('Jalons critiques:');
      expect(result).toContain('- MVP Release (2024-06-01): Minimum viable product release');
      expect(result).toContain('- Beta Launch (Date a definir): Beta version launch');
    });

    it('should extract both workstreams and milestones', () => {
      const sourceData = createMockSourceData({
        roadmap: {
          workstreams: [
            { name: 'Development', description: 'Dev workstream' }
          ],
          milestones: [
            { name: 'Release', targetDate: '2024-12-01', description: 'Final release' }
          ]
        }
      });

      const result = generator['extractRoadmapData'](sourceData);

      expect(result).toContain('Workstreams detailles:');
      expect(result).toContain('- Development: Dev workstream');
      expect(result).toContain('Jalons critiques:');
      expect(result).toContain('- Release (2024-12-01): Final release');
    });
  });
});