import { CVPGenerator } from '../../../../../src/domains/narratives/services/generators/cvp-generator';
import { SourceData } from '../../../../../src/domains/narratives/services/generators/base-narrative-generator';
import { beforeEach, describe, expect, it } from 'vitest';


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

      expect(result.prompt).toContain('INTERDICTION ABSOLUE: Ne JAMAIS ecrire de titre ou en-tete dans le document');
      expect(result.prompt).toContain('INTERDICTION ABSOLUE: Ne JAMAIS ecrire "Business plan" NULLE PART dans le document');
      expect(result.prompt).toContain('COMMENCER DIRECTEMENT par l\'analyse du marche sans titre ni introduction');
      // Title is no longer part of GenerationResult - handled by title service
    });

    it('should use CVP name as fallback for title when no packaged offering', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP Digital Transformation',
        data: {}
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.prompt).toContain('INTERDICTION ABSOLUE: Ne JAMAIS ecrire de titre ou en-tete dans le document');
      expect(result.prompt).toContain('INTERDICTION ABSOLUE: Ne JAMAIS ecrire "Business plan" NULLE PART dans le document');
      // Title is no longer part of GenerationResult - handled by title service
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

  describe('Language support', () => {
    it('should generate English prompt when language is en', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        description: 'Test Description',
        data: {}
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser', 'en');

      expect(result.prompt).toContain('TASK: Write a CVP narrative');
      expect(result.prompt).toContain('ABSOLUTE PROHIBITION: NEVER write any title');
      expect(result.prompt).toContain('START WITH: "The [sector] market is experiencing..."');
      expect(result.prompt).toContain('GTM vocabulary');
    });

    it('should generate French prompt by default', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {}
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.prompt).toContain('TACHE: Rediger un narrative CVP');
      expect(result.prompt).toContain('INTERDICTION ABSOLUE');
      expect(result.prompt).toContain('COMMENCER PAR: "Le marche de [secteur]');
    });

    it('should include English SWOT instructions when language is en', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {},
        swotAnalysis: {
          strengths: [
            { title: 'Strength 1', description: 'Description', actionPlan: 'Plan' }
          ]
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser', 'en');

      expect(result.prompt).toContain('INTEGRATED SWOT ANALYSIS');
      expect(result.prompt).toContain('SPECIAL SWOT INSTRUCTIONS');
      expect(result.prompt).toContain('Integrate SWOT analysis into GTM investment justification');
      expect(result.prompt).toContain('Use strengths to demonstrate execution capability');
    });

    it('should include French SWOT instructions by default', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {},
        swotAnalysis: {
          strengths: [
            { title: 'Force 1', description: 'Description', actionPlan: 'Plan' }
          ]
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.prompt).toContain('ANALYSE SWOT INTEGREE');
      expect(result.prompt).toContain('INSTRUCTIONS SPECIALES SWOT');
      expect(result.prompt).toContain('Integrer l\'analyse SWOT dans la justification d\'investissement GTM');
    });
  });

  describe('Enterprise context', () => {
    it('should include enterprise instructions when enterprise data is provided', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {},
        enterpriseContext: {
          name: 'Acme Corporation',
          industry: 'Technology',
          size: 'Large'
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.prompt).toContain('Acme Corporation');
      expect(result.prompt).toContain('UNIQUEMENT "Acme Corporation"');
      expect(result.prompt).toContain('troisième personne');
    });

    it('should include English enterprise instructions when language is en', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {},
        enterpriseContext: {
          name: 'Acme Corporation',
          industry: 'Technology',
          size: 'Large'
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser', 'en');

      expect(result.prompt).toContain('Acme Corporation');
      expect(result.prompt).toContain('ONLY "Acme Corporation"');
      expect(result.prompt).toContain('third person');
    });

    it('should not include enterprise name when no enterprise data', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {}
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      // The prompt template contains "UNIQUEMENT" but without enterprise name
      expect(result.prompt).toContain('UNIQUEMENT ""');
    });
  });

  describe('Working Backwards data extraction', () => {
    it('should extract complete working backwards data', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {
          workingBackwards: {
            questions: [
              {
                question: 'Question 1?',
                postIts: [
                  { content: 'Answer 1' },
                  { content: 'Answer 2' }
                ]
              },
              {
                question: 'Question 2?',
                postIts: [
                  { content: 'Answer 3' }
                ]
              }
            ],
            customerProblems: 'Customer problems description',
            businessChallenges: 'Business challenges description',
            solution: 'Solution description',
            uniqueValue: 'Unique value proposition'
          }
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).toContain('ANALYSE WORKING BACKWARDS:');
      expect(result.extractedData).toContain('Question 1?');
      expect(result.extractedData).toContain('- Answer 1');
      expect(result.extractedData).toContain('- Answer 2');
      expect(result.extractedData).toContain('Question 2?');
      expect(result.extractedData).toContain('- Answer 3');
      expect(result.extractedData).toContain('Personas et Problematiques:');
      expect(result.extractedData).toContain('Customer problems description');
      expect(result.extractedData).toContain('Challenges Business:');
      expect(result.extractedData).toContain('Business challenges description');
      expect(result.extractedData).toContain('Solution Proposee:');
      expect(result.extractedData).toContain('Solution description');
      expect(result.extractedData).toContain('Positionnement Unique:');
      expect(result.extractedData).toContain('Unique value proposition');
    });

    it('should handle working backwards with empty questions', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {
          workingBackwards: {
            questions: [],
            customerProblems: 'Problems',
            businessChallenges: 'Challenges',
            solution: 'Solution',
            uniqueValue: 'Value'
          }
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).toContain('ANALYSE WORKING BACKWARDS:');
      expect(result.extractedData).toContain('Personas et Problematiques:');
      expect(result.extractedData).toContain('Problems');
    });

    it('should handle working backwards with questions but no postIts', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {
          workingBackwards: {
            questions: [
              {
                question: 'Question without answers?',
                postIts: []
              }
            ]
          }
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).toContain('ANALYSE WORKING BACKWARDS:');
      // Questions without postIts are not extracted (as per implementation)
      expect(result.extractedData).not.toContain('Question without answers?');
    });
  });

  describe('Packaged Offering data extraction', () => {
    it('should extract complete packaged offering data', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {},
        packagedOffering: {
          name: 'Digital Transformation Suite',
          description: 'Complete digital transformation offering',
          targetMarket: 'Enterprise customers',
          valueProposition: 'Accelerate digital transformation',
          keyFeatures: ['Feature 1', 'Feature 2'],
          pricing: 'Custom pricing'
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).toContain('OFFRE PACKAGEE ASSOCIEE:');
      expect(result.extractedData).toContain('Nom: Digital Transformation Suite');
      expect(result.extractedData).toContain('Description: Complete digital transformation offering');
      expect(result.extractedData).toContain('Marche Cible: Enterprise customers');
      expect(result.extractedData).toContain('Proposition de Valeur: Accelerate digital transformation');
    });

    it('should handle packaged offering with minimal data', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {},
        packagedOffering: {
          name: 'Basic Offering'
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).toContain('OFFRE PACKAGEE ASSOCIEE:');
      expect(result.extractedData).toContain('Nom: Basic Offering');
    });

    it('should not include packaged offering section when not provided', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {}
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).not.toContain('OFFRE PACKAGEE ASSOCIEE:');
    });
  });

  describe('Edge cases', () => {
    it('should handle CVP with all optional fields missing', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Minimal CVP',
        data: {}
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.prompt).toBeDefined();
      expect(result.extractedData).toContain('CVP: Minimal CVP');
      expect(result.extractedData).not.toContain('Description:');
    });

    it('should handle CVP with description', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        description: 'Detailed CVP description',
        data: {}
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).toContain('Description: Detailed CVP description');
    });

    it('should handle special characters in CVP data', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'CVP & Special <Characters>',
        description: 'Description with "quotes" and \'apostrophes\'',
        data: {
          workingBackwards: {
            customerProblems: 'Problems & challenges <important>'
          }
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).toContain('CVP & Special <Characters>');
      expect(result.extractedData).toContain('Problems & challenges <important>');
    });

    it('should handle empty data object', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Empty CVP',
        data: {}
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).toContain('CVP: Empty CVP');
      expect(result.prompt).toBeDefined();
    });

    it('should handle undefined optional fields', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {
          workingBackwards: {
            questions: undefined,
            customerProblems: undefined,
            businessChallenges: undefined,
            solution: undefined,
            uniqueValue: undefined
          }
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).toContain('CVP: Test CVP');
      expect(result.extractedData).toContain('ANALYSE WORKING BACKWARDS:');
    });

    it('should handle null values in working backwards', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {
          workingBackwards: {
            questions: null as any,
            customerProblems: null as any
          }
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).toContain('CVP: Test CVP');
    });

    it('should handle empty strings in packaged offering', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {},
        packagedOffering: {
          name: '',
          description: '',
          targetMarket: '',
          valueProposition: ''
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).toContain('OFFRE PACKAGEE ASSOCIEE:');
    });
  });

  describe('Roadmap GTM data extraction', () => {
    it('should extract complete roadmap with workstreams and activities', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {},
        roadmap: {
          workstreams: [
            {
              name: 'Marketing Campaign',
              description: 'Launch comprehensive marketing campaign',
              activities: [
                {
                  name: 'Social Media Campaign',
                  description: 'Execute social media strategy',
                  startDate: '2024-Q1',
                  endDate: '2024-Q2'
                },
                {
                  name: 'Content Creation',
                  description: 'Develop marketing content',
                  startDate: '2024-Q1',
                  endDate: '2024-Q3'
                }
              ]
            },
            {
              name: 'Sales Enablement',
              description: 'Enable sales team',
              activities: [
                {
                  name: 'Training Program',
                  startDate: '2024-Q2',
                  endDate: '2024-Q2'
                }
              ]
            }
          ]
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).toContain('PLAN D\'EXECUTION GTM:');
      expect(result.extractedData).toContain('Workstream: Marketing Campaign');
      expect(result.extractedData).toContain('Objectif: Launch comprehensive marketing campaign');
      expect(result.extractedData).toContain('Activites cles:');
      expect(result.extractedData).toContain('- Social Media Campaign (2024-Q1 - 2024-Q2)');
      expect(result.extractedData).toContain('Execute social media strategy');
      expect(result.extractedData).toContain('- Content Creation (2024-Q1 - 2024-Q3)');
      expect(result.extractedData).toContain('Workstream: Sales Enablement');
      expect(result.extractedData).toContain('- Training Program (2024-Q2 - 2024-Q2)');
    });

    it('should extract roadmap with milestones', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {},
        roadmap: {
          milestones: [
            {
              name: 'Product Launch',
              description: 'Official product launch event',
              targetDate: '2024-06-15'
            },
            {
              name: 'Market Expansion',
              description: 'Expand to new markets',
              targetDate: '2024-12-01'
            },
            {
              name: 'Partnership Announcement',
              targetDate: '2024-09-30'
            }
          ]
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).toContain('JALONS CRITIQUES GTM:');
      expect(result.extractedData).toContain('- Product Launch (2024-06-15)');
      expect(result.extractedData).toContain('Impact: Official product launch event');
      expect(result.extractedData).toContain('- Market Expansion (2024-12-01)');
      expect(result.extractedData).toContain('Impact: Expand to new markets');
      expect(result.extractedData).toContain('- Partnership Announcement (2024-09-30)');
    });

    it('should handle roadmap with milestone without target date', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {},
        roadmap: {
          milestones: [
            {
              name: 'Future Milestone',
              description: 'To be scheduled'
            }
          ]
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).toContain('JALONS CRITIQUES GTM:');
      expect(result.extractedData).toContain('- Future Milestone (Date a definir)');
      expect(result.extractedData).toContain('Impact: To be scheduled');
    });

    it('should handle roadmap with workstreams but no activities', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {},
        roadmap: {
          workstreams: [
            {
              name: 'Empty Workstream',
              description: 'Workstream without activities',
              activities: []
            }
          ]
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).toContain('PLAN D\'EXECUTION GTM:');
      expect(result.extractedData).toContain('Workstream: Empty Workstream');
      expect(result.extractedData).toContain('Objectif: Workstream without activities');
      expect(result.extractedData).not.toContain('Activites cles:');
    });

    it('should handle roadmap with activities without dates', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {},
        roadmap: {
          workstreams: [
            {
              name: 'Flexible Workstream',
              activities: [
                {
                  name: 'Activity without dates',
                  description: 'Flexible timing'
                }
              ]
            }
          ]
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).toContain('PLAN D\'EXECUTION GTM:');
      expect(result.extractedData).toContain('- Activity without dates\n');
      expect(result.extractedData).toContain('Flexible timing');
    });

    it('should handle roadmap with activities without description', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {},
        roadmap: {
          workstreams: [
            {
              name: 'Simple Workstream',
              activities: [
                {
                  name: 'Simple Activity',
                  startDate: '2024-Q1',
                  endDate: '2024-Q2'
                }
              ]
            }
          ]
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).toContain('- Simple Activity (2024-Q1 - 2024-Q2)');
      // Should not have description line
      const lines = result.extractedData.split('\n');
      const activityIndex = lines.findIndex(l => l.includes('Simple Activity'));
      expect(lines[activityIndex + 1]).not.toContain('      ');
    });

    it('should handle roadmap with workstream without description', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {},
        roadmap: {
          workstreams: [
            {
              name: 'Workstream without description',
              activities: [
                {
                  name: 'Activity 1',
                  startDate: '2024-Q1',
                  endDate: '2024-Q2'
                }
              ]
            }
          ]
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).toContain('Workstream: Workstream without description');
      expect(result.extractedData).not.toContain('Objectif:');
      expect(result.extractedData).toContain('Activites cles:');
    });

    it('should handle roadmap with milestone without description', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {},
        roadmap: {
          milestones: [
            {
              name: 'Simple Milestone',
              targetDate: '2024-12-31'
            }
          ]
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).toContain('- Simple Milestone (2024-12-31)');
      // Should not have Impact line
      const lines = result.extractedData.split('\n');
      const milestoneIndex = lines.findIndex(l => l.includes('Simple Milestone'));
      if (milestoneIndex + 1 < lines.length) {
        expect(lines[milestoneIndex + 1]).not.toContain('Impact:');
      }
    });

    it('should handle complete roadmap with both workstreams and milestones', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {},
        roadmap: {
          workstreams: [
            {
              name: 'GTM Execution',
              description: 'Execute go-to-market strategy',
              activities: [
                {
                  name: 'Phase 1',
                  description: 'Initial launch',
                  startDate: '2024-Q1',
                  endDate: '2024-Q2'
                }
              ]
            }
          ],
          milestones: [
            {
              name: 'Launch Event',
              description: 'Public launch',
              targetDate: '2024-06-01'
            }
          ]
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).toContain('PLAN D\'EXECUTION GTM:');
      expect(result.extractedData).toContain('Workstream: GTM Execution');
      expect(result.extractedData).toContain('JALONS CRITIQUES GTM:');
      expect(result.extractedData).toContain('- Launch Event (2024-06-01)');
    });

    it('should handle empty roadmap object', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {},
        roadmap: {}
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).not.toContain('PLAN D\'EXECUTION GTM:');
      expect(result.extractedData).not.toContain('JALONS CRITIQUES GTM:');
    });

    it('should handle roadmap with empty workstreams array', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {},
        roadmap: {
          workstreams: []
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).not.toContain('PLAN D\'EXECUTION GTM:');
    });

    it('should handle roadmap with empty milestones array', () => {
      const mockSourceData: SourceData = {
        id: 'cvp-123',
        name: 'Test CVP',
        data: {},
        roadmap: {
          milestones: []
        }
      };

      const result = generator.generatePrompt(mockSourceData, 'testuser');

      expect(result.extractedData).not.toContain('JALONS CRITIQUES GTM:');
    });
  });

});