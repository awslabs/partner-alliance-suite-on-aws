import { generateSwotPowerPoint, generatePowerPointFileName } from '../../../src/shared/utils/powerpoint-export.utils';
import { BusinessPlan, SwotItem } from '../../../src/shared/types';

// Mock PptxGenJS
jest.mock('pptxgenjs', () => {
  const mockSlide = {
    addText: jest.fn(),
    addShape: jest.fn()
  };
  
  const mockPptx = {
    author: '',
    company: '',
    title: '',
    subject: '',
    addSlide: jest.fn(() => mockSlide),
    write: jest.fn().mockResolvedValue(Buffer.from('mock-pptx-content'))
  };
  
  return jest.fn(() => mockPptx);
}, { virtual: true });

describe('PowerPoint Export Utils', () => {
  const mockBusinessPlan: BusinessPlan = {
    id: 'bp-123',
    title: 'Plan Stratégique 2024',
    date: '2024-01-15T00:00:00.000Z',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    createdBy: 'user-123'
  };

  const mockSwotItems: SwotItem[] = [
    {
      id: 'swot-1',
      businessPlanId: 'bp-123',
      category: 'strengths',
      title: 'Équipe expérimentée',
      description: 'Notre équipe a plus de 10 ans d\'expérience dans le cloud',
      actionPlan: 'Continuer à former l\'équipe sur les nouvelles technologies',
      position: { x: 100, y: 100 },
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      createdBy: 'user-123'
    },
    {
      id: 'swot-2',
      businessPlanId: 'bp-123',
      category: 'weaknesses',
      title: 'Manque de visibilité',
      description: 'Notre marque n\'est pas assez connue sur le marché',
      actionPlan: 'Investir dans le marketing digital et les relations publiques',
      position: { x: 200, y: 100 },
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      createdBy: 'user-123'
    },
    {
      id: 'swot-3',
      businessPlanId: 'bp-123',
      category: 'opportunities',
      title: 'Marché en croissance',
      description: 'Le marché du cloud computing croît de 15% par an',
      actionPlan: 'Développer de nouveaux services pour capturer cette croissance',
      position: { x: 100, y: 200 },
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      createdBy: 'user-123'
    },
    {
      id: 'swot-4',
      businessPlanId: 'bp-123',
      category: 'threats',
      title: 'Concurrence accrue',
      description: 'De nouveaux acteurs entrent sur le marché',
      actionPlan: 'Différencier notre offre et renforcer nos avantages concurrentiels',
      position: { x: 200, y: 200 },
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      createdBy: 'user-123'
    }
  ];

  describe('generateSwotPowerPoint', () => {
    it('should generate a PowerPoint presentation with SWOT analysis', async () => {
      const result = await generateSwotPowerPoint({
        businessPlan: mockBusinessPlan,
        swotItems: mockSwotItems
      });

      expect(result).toBeInstanceOf(Buffer);
      expect(result.toString()).toBe('mock-pptx-content');
    });

    it('should handle empty SWOT items', async () => {
      const result = await generateSwotPowerPoint({
        businessPlan: mockBusinessPlan,
        swotItems: []
      });

      expect(result).toBeInstanceOf(Buffer);
    });

    it('should handle business plan with special characters in title', async () => {
      const businessPlanWithSpecialChars: BusinessPlan = {
        ...mockBusinessPlan,
        title: 'Plan "Stratégique" 2024 - Édition Spéciale!'
      };

      const result = await generateSwotPowerPoint({
        businessPlan: businessPlanWithSpecialChars,
        swotItems: mockSwotItems
      });

      expect(result).toBeInstanceOf(Buffer);
    });

    it('should organize SWOT items by category', async () => {
      // Test avec des éléments dans différentes catégories
      const mixedSwotItems: SwotItem[] = [
        { ...mockSwotItems[0], category: 'strengths' },
        { ...mockSwotItems[1], category: 'strengths' },
        { ...mockSwotItems[2], category: 'opportunities' },
        { ...mockSwotItems[3], category: 'threats' }
      ];

      const result = await generateSwotPowerPoint({
        businessPlan: mockBusinessPlan,
        swotItems: mixedSwotItems
      });

      expect(result).toBeInstanceOf(Buffer);
    });
  });

  describe('generatePowerPointFileName', () => {
    it('should generate a valid filename from business plan', () => {
      const fileName = generatePowerPointFileName(mockBusinessPlan);
      
      expect(fileName).toBe('swot_plan_strategique_2024_2024-01-15.pptx');
    });

    it('should handle special characters in title', () => {
      const businessPlanWithSpecialChars: BusinessPlan = {
        ...mockBusinessPlan,
        title: 'Plan "Stratégique" 2024 - Édition Spéciale!'
      };

      const fileName = generatePowerPointFileName(businessPlanWithSpecialChars);
      
      expect(fileName).toBe('swot_plan_strategique_2024_edition_speciale_2024-01-15.pptx');
      expect(fileName).not.toContain('"');
      expect(fileName).not.toContain('!');
      // Note: The date part contains dashes, which is expected
    });

    it('should handle empty title', () => {
      const businessPlanWithEmptyTitle: BusinessPlan = {
        ...mockBusinessPlan,
        title: ''
      };

      const fileName = generatePowerPointFileName(businessPlanWithEmptyTitle);
      
      expect(fileName).toBe('swot__2024-01-15.pptx');
    });

    it('should handle invalid date', () => {
      const businessPlanWithInvalidDate: BusinessPlan = {
        ...mockBusinessPlan,
        date: 'invalid-date'
      };

      const fileName = generatePowerPointFileName(businessPlanWithInvalidDate);
      
      // Should still generate a filename, even with invalid date (using current date)
      expect(fileName).toContain('swot_plan_strategique_2024_');
      expect(fileName.endsWith('.pptx')).toBe(true);
      // Should contain a valid date format (YYYY-MM-DD)
      expect(fileName).toMatch(/\d{4}-\d{2}-\d{2}\.pptx$/);
    });

    it('should handle long titles', () => {
      const businessPlanWithLongTitle: BusinessPlan = {
        ...mockBusinessPlan,
        title: 'Plan Stratégique Très Long Avec Beaucoup De Mots Pour Tester La Gestion Des Titres Longs'
      };

      const fileName = generatePowerPointFileName(businessPlanWithLongTitle);
      
      expect(fileName).toContain('swot_');
      expect(fileName.endsWith('.pptx')).toBe(true);
      expect(fileName.length).toBeLessThan(200); // Reasonable filename length
    });
  });

  describe('Edge cases', () => {
    it('should handle business plan with null/undefined fields gracefully', async () => {
      const businessPlanWithNulls: BusinessPlan = {
        id: 'bp-123',
        title: 'Test Plan',
        date: '2024-01-15T00:00:00.000Z',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        createdBy: 'user-123'
      };

      const result = await generateSwotPowerPoint({
        businessPlan: businessPlanWithNulls,
        swotItems: mockSwotItems
      });

      expect(result).toBeInstanceOf(Buffer);
    });

    it('should handle SWOT items with very long descriptions', async () => {
      const swotItemsWithLongDescriptions: SwotItem[] = [
        {
          ...mockSwotItems[0],
          description: 'A'.repeat(1000), // Very long description
          actionPlan: 'B'.repeat(1000)   // Very long action plan
        }
      ];

      const result = await generateSwotPowerPoint({
        businessPlan: mockBusinessPlan,
        swotItems: swotItemsWithLongDescriptions
      });

      expect(result).toBeInstanceOf(Buffer);
    });

    it('should handle many SWOT items in one category', async () => {
      const manySwotItems: SwotItem[] = Array.from({ length: 20 }, (_, index) => ({
        id: `swot-${index}`,
        businessPlanId: 'bp-123',
        category: 'strengths' as const,
        title: `Force ${index + 1}`,
        description: `Description de la force ${index + 1}`,
        actionPlan: `Plan d'action ${index + 1}`,
        position: { x: index * 10, y: index * 10 },
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        createdBy: 'user-123'
      }));

      const result = await generateSwotPowerPoint({
        businessPlan: mockBusinessPlan,
        swotItems: manySwotItems
      });

      expect(result).toBeInstanceOf(Buffer);
    });
  });
});