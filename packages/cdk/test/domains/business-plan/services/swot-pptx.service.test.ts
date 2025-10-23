import { SwotPptxService } from '../../../../src/domains/business-plan/services/swot-pptx.service';
import type { BusinessPlan, SwotItem } from '../../../../src/shared/types/index';
import { beforeEach, describe, expect, it, test } from 'vitest';


describe('SwotPptxService', () => {
  let service: SwotPptxService;

  beforeEach(() => {
    service = new SwotPptxService();
  });

  const mockBusinessPlan: BusinessPlan = {
    id: 'test-bp-1',
    title: 'Test Business Plan',
    date: '2024-01-01',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'test-user'
  };

  const mockSwotItems: SwotItem[] = [
    {
      id: 'swot-1',
      businessPlanId: 'test-bp-1',
      category: 'strengths',
      title: 'Force 1',
      description: 'Équipe expérimentée',
      actionPlan: 'Amplifier cette force',
      position: { x: 0, y: 0 },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      createdBy: 'test-user'
    },
    {
      id: 'swot-2',
      businessPlanId: 'test-bp-1',
      category: 'weaknesses',
      title: 'Faiblesse 1',
      description: 'Budget limité',
      actionPlan: 'Adresser cette faiblesse',
      position: { x: 1, y: 0 },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      createdBy: 'test-user'
    },
    {
      id: 'swot-3',
      businessPlanId: 'test-bp-1',
      category: 'opportunities',
      title: 'Opportunité 1',
      description: 'Marché en croissance',
      actionPlan: 'Accélérer cette opportunité',
      position: { x: 0, y: 1 },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      createdBy: 'test-user'
    },
    {
      id: 'swot-4',
      businessPlanId: 'test-bp-1',
      category: 'threats',
      title: 'Menace 1',
      description: 'Concurrence forte',
      actionPlan: 'Mitiger cette menace',
      position: { x: 1, y: 1 },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      createdBy: 'test-user'
    }
  ];

  describe('generatePptx', () => {
    it('should generate a valid PPTX buffer', async () => {
      const result = await service.generatePptx(mockBusinessPlan, mockSwotItems);
      
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
      
      // Vérifier la signature ZIP (PK)
      const signature = result.subarray(0, 4);
      expect(signature.toString('hex')).toBe('504b0304');
    });

    it('should use custom title when provided', async () => {
      const customTitle = 'Mon Analyse SWOT Personnalisée';
      const result = await service.generatePptx(mockBusinessPlan, mockSwotItems, {
        customTitle
      });
      
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle empty SWOT items', async () => {
      const result = await service.generatePptx(mockBusinessPlan, []);
      
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should validate business plan data', async () => {
      await expect(service.generatePptx(null as any, mockSwotItems))
        .rejects.toThrow('Business plan requis pour la génération PPTX');
    });

    it('should validate business plan title', async () => {
      const invalidBusinessPlan = { ...mockBusinessPlan, title: '' };
      
      await expect(service.generatePptx(invalidBusinessPlan, mockSwotItems))
        .rejects.toThrow('Titre du business plan requis');
    });

    it('should validate SWOT items array', async () => {
      await expect(service.generatePptx(mockBusinessPlan, null as any))
        .rejects.toThrow('Liste des éléments SWOT requise');
    });
  });

  describe('organizeSwotByCategory', () => {
    it('should organize SWOT items by category', () => {
      const organized = (service as any).organizeSwotByCategory(mockSwotItems);
      
      expect(organized.strengths).toHaveLength(1);
      expect(organized.weaknesses).toHaveLength(1);
      expect(organized.opportunities).toHaveLength(1);
      expect(organized.threats).toHaveLength(1);
      
      expect(organized.strengths[0].description).toBe('Équipe expérimentée');
      expect(organized.weaknesses[0].description).toBe('Budget limité');
      expect(organized.opportunities[0].description).toBe('Marché en croissance');
      expect(organized.threats[0].description).toBe('Concurrence forte');
    });
  });

  describe('escapeXml', () => {
    it('should escape XML special characters', () => {
      const escapeXml = (service as any).escapeXml;
      
      expect(escapeXml('Test & Company')).toBe('Test &amp; Company');
      expect(escapeXml('Price < 100')).toBe('Price &lt; 100');
      expect(escapeXml('Value > 50')).toBe('Value &gt; 50');
      expect(escapeXml('Say "Hello"')).toBe('Say &quot;Hello&quot;');
      expect(escapeXml("It's working")).toBe('It&apos;s working');
    });

    it('should handle empty or null text', () => {
      const escapeXml = (service as any).escapeXml;
      
      expect(escapeXml('')).toBe('');
      expect(escapeXml(null)).toBe('');
      expect(escapeXml(undefined)).toBe('');
    });

    it('should remove emojis and problematic Unicode characters', () => {
      const escapeXml = (service as any).escapeXml;
      
      expect(escapeXml('Test 😀 emoji')).toBe('Test emoji');
      expect(escapeXml('Multiple   spaces')).toBe('Multiple spaces');
    });
  });
});