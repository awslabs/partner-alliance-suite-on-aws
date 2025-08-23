import { CVPGenerator } from '../../../../../src/domains/narratives/services/generators/cvp-generator';
import { SourceData } from '../../../../../src/domains/narratives/services/generators/base-narrative-generator';

describe('CVPGenerator', () => {
  let generator: CVPGenerator;

  beforeEach(() => {
    generator = new CVPGenerator();
  });

  describe('generatePrompt integration', () => {
    it('should extract CVP data correctly through generatePrompt', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        description: 'Test CVP Description',
        data: {
          workingBackwards: {
            questions: [
              {
                question: 'Qui sont nos personas cibles?',
                postIts: [
                  { content: 'DSI grandes entreprises' },
                  { content: 'Responsables transformation digitale' }
                ]
              }
            ],
            customerProblems: 'Problemes clients',
            businessChallenges: 'Challenges business',
            solution: 'Solution proposee',
            uniqueValue: 'Valeur unique'
          }
        },
        packagedOffering: {
          name: 'Offre Test',
          description: 'Description offre',
          targetMarket: 'Marche cible',
          valueProposition: 'Proposition de valeur'
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).toContain('CVP: Test CVP');
      expect(result.extractedData).toContain('Description: Test CVP Description');
      expect(result.extractedData).toContain('ANALYSE WORKING BACKWARDS:');
      expect(result.extractedData).toContain('Question 1: Qui sont nos personas cibles?');
      expect(result.extractedData).toContain('- DSI grandes entreprises');
      expect(result.extractedData).toContain('OFFRE PACKAGEE ASSOCIEE:');
      expect(result.extractedData).toContain('Nom: Offre Test');
    });

    it('should handle missing working backwards data', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {}
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).toContain('CVP: Test CVP');
      expect(result.extractedData).not.toContain('ANALYSE WORKING BACKWARDS:');
    });

    it('should build CVP-specific prompt', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {}
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.prompt).toContain('TACHE: Rediger un narrative CVP pour convaincre la direction partenaire');
      expect(result.prompt).toContain('Go-To-Market');
      expect(result.prompt).toContain('Working Backwards Analysis');
      expect(result.prompt).toContain('COMMENCER PAR: "Le marche de [secteur] connait..."');
      expect(result.prompt).toContain('Ne JAMAIS commencer par "Business plan"');
      expect(result.prompt).toContain('investissement GTM');
    });

    it('should include specific title instruction for CVP', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {},
        packagedOffering: {
          name: 'Digital Transformation Accelerator',
          description: 'Offre complète'
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.prompt).toContain('TITRE OBLIGATOIRE DU DOCUMENT:');
      expect(result.prompt).toContain('Le titre du document DOIT etre exactement: "Proposition de valeur et plan de mise sur marche - Digital Transformation Accelerator"');
      expect(result.prompt).toContain('INTERDICTION ABSOLUE: Ne JAMAIS utiliser "Business plan" dans le titre');
      expect(result.prompt).toContain('TITRE: Utiliser exactement "Proposition de valeur et plan de mise sur marche - Digital Transformation Accelerator"');
      expect(result.title).toBe('Plan de mise sur marché - Digital Transformation Accelerator');
    });

    it('should use CVP name as fallback for title when no packaged offering', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP Digital Transformation',
        data: {}
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.prompt).toContain('TITRE OBLIGATOIRE DU DOCUMENT:');
      expect(result.prompt).toContain('Le titre du document DOIT etre exactement: "Proposition de valeur et plan de mise sur marche - Test CVP Digital Transformation"');
      expect(result.prompt).toContain('TITRE: Utiliser exactement "Proposition de valeur et plan de mise sur marche - Test CVP Digital Transformation"');
      expect(result.title).toBe('Plan de mise sur marché - Test CVP Digital Transformation');
    });

    it('should include SWOT data when provided', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {},
        swotAnalysis: {
          strengths: [
            { title: 'Force 1', description: 'Description force', actionPlan: 'Plan amplification' }
          ]
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.prompt).toContain('ANALYSE SWOT INTEGREE:');
      expect(result.swotData).toContain('FORCES');
      expect(result.swotData).toContain('Force 1');
      expect(result.prompt).toContain('Integrer l\'analyse SWOT dans la justification d\'investissement GTM');
    });
  });

  describe('generatePrompt', () => {
    it('should generate complete prompt with all components', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        description: 'Test Description',
        data: {
          workingBackwards: {
            customerProblems: 'Test problems'
          }
        },
        swotAnalysis: {
          strengths: [
            { title: 'Force 1', description: 'Description force', actionPlan: 'Plan amplification' }
          ]
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.prompt).toContain('TACHE: Rediger un narrative CVP');
      expect(result.extractedData).toContain('CVP: Test CVP');
      expect(result.swotData).toContain('FORCES');
      expect(result.swotData).toContain('Force 1');
    });
  });
});