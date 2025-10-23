import { RoadmapPptxService } from '../../../../src/domains/business-plan/services/roadmap-pptx.service';
import type { RoadmapConfig } from '../../../../src/shared/types/index';
import { beforeEach, describe, expect, it, test } from 'vitest';


describe('RoadmapPptxService', () => {
  let service: RoadmapPptxService;

  beforeEach(() => {
    service = new RoadmapPptxService();
  });

  const mockRoadmapData: RoadmapConfig = {
    startQuarter: 'Q1 2024',
    endQuarter: 'Q4 2024',
    workstreams: [
      {
        id: 'ws1',
        name: 'Infrastructure',
        color: '#2196F3',
        order: 1,
        milestones: [],
        activities: [
          {
            id: 'act1',
            name: 'Setup AWS Environment',
            startQuarter: 'Q1 2024',
            endQuarter: 'Q2 2024',
            startDate: '2024-01-01',
            endDate: '2024-06-30',
            description: 'Initial AWS setup',
            status: 'planned' as const,
            createdAt: '2024-01-01T00:00:00Z',
            createdBy: 'test-user'
          },
          {
            id: 'act2',
            name: 'Security Implementation',
            startQuarter: 'Q3 2024',
            endQuarter: 'Q4 2024',
            startDate: '2024-07-01',
            endDate: '2024-12-31',
            description: 'Security measures',
            status: 'planned' as const,
            createdAt: '2024-01-01T00:00:00Z',
            createdBy: 'test-user'
          }
        ]
      },
      {
        id: 'ws2',
        name: 'Development',
        color: '#4CAF50',
        order: 2,
        milestones: [],
        activities: [
          {
            id: 'act3',
            name: 'Frontend Development',
            startQuarter: 'Q2 2024',
            endQuarter: 'Q3 2024',
            startDate: '2024-04-01',
            endDate: '2024-09-30',
            description: 'UI development',
            status: 'in-progress' as const,
            createdAt: '2024-01-01T00:00:00Z',
            createdBy: 'test-user'
          }
        ]
      }
    ],
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'test-user'
  };

  describe('generatePptx', () => {
    it('should generate valid PPTX buffer', async () => {
      const result = await service.generatePptx(
        mockRoadmapData,
        'Test Business Plan'
      );

      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
      
      // Vérifier la signature ZIP
      const signature = result.subarray(0, 4);
      expect(signature.toString('hex')).toBe('504b0304');
    });

    it('should use custom title when provided', async () => {
      const customTitle = 'Custom Roadmap Title';
      const result = await service.generatePptx(
        mockRoadmapData,
        'Test Business Plan',
        { customTitle }
      );

      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle roadmap with no workstreams', async () => {
      const emptyRoadmap: RoadmapConfig = {
        ...mockRoadmapData,
        workstreams: []
      };

      const result = await service.generatePptx(
        emptyRoadmap,
        'Test Business Plan'
      );

      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('validation', () => {
    it('should throw error for null roadmap data', async () => {
      await expect(
        service.generatePptx(null as any, 'Test Business Plan')
      ).rejects.toThrow('Roadmap data is required');
    });

    it('should throw error for missing startQuarter', async () => {
      const invalidRoadmap = {
        ...mockRoadmapData,
        startQuarter: ''
      };

      await expect(
        service.generatePptx(invalidRoadmap, 'Test Business Plan')
      ).rejects.toThrow('Roadmap startQuarter and endQuarter are required');
    });

    it('should throw error for missing endQuarter', async () => {
      const invalidRoadmap = {
        ...mockRoadmapData,
        endQuarter: ''
      };

      await expect(
        service.generatePptx(invalidRoadmap, 'Test Business Plan')
      ).rejects.toThrow('Roadmap startQuarter and endQuarter are required');
    });

    it('should throw error for invalid workstreams', async () => {
      const invalidRoadmap = {
        ...mockRoadmapData,
        workstreams: 'not-an-array' as any
      };

      await expect(
        service.generatePptx(invalidRoadmap, 'Test Business Plan')
      ).rejects.toThrow('Roadmap workstreams must be an array');
    });
  });

  describe('quarter generation', () => {
    it('should generate correct quarters for same year', () => {
      const service = new RoadmapPptxService();
      // Accéder à la méthode privée pour les tests
      const generateQuarters = (service as any).generateQuarters.bind(service);
      
      const quarters = generateQuarters('Q1 2024', 'Q3 2024');
      expect(quarters).toEqual(['Q1 2024', 'Q2 2024', 'Q3 2024']);
    });

    it('should generate correct quarters across years', () => {
      const service = new RoadmapPptxService();
      const generateQuarters = (service as any).generateQuarters.bind(service);
      
      const quarters = generateQuarters('Q3 2023', 'Q2 2024');
      expect(quarters).toEqual([
        'Q3 2023', 'Q4 2023',
        'Q1 2024', 'Q2 2024'
      ]);
    });

    it('should handle single quarter', () => {
      const service = new RoadmapPptxService();
      const generateQuarters = (service as any).generateQuarters.bind(service);
      
      const quarters = generateQuarters('Q2 2024', 'Q2 2024');
      expect(quarters).toEqual(['Q2 2024']);
    });

    it('should throw error for invalid quarter format', () => {
      const service = new RoadmapPptxService();
      const generateQuarters = (service as any).generateQuarters.bind(service);
      
      expect(() => generateQuarters('invalid', 'Q2 2024')).toThrow('Invalid quarter format: invalid');
    });
  });

  describe('XML generation', () => {
    it('should escape XML characters correctly', () => {
      const service = new RoadmapPptxService();
      const escapeXml = (service as any).escapeXml.bind(service);
      
      expect(escapeXml('Test & Company')).toBe('Test &amp; Company');
      expect(escapeXml('Price < $100')).toBe('Price &lt; $100');
      expect(escapeXml('Value > 50')).toBe('Value &gt; 50');
      expect(escapeXml('Say "Hello"')).toBe('Say &quot;Hello&quot;');
      expect(escapeXml("It's working")).toBe('It&apos;s working');
    });

    it('should handle empty or null text', () => {
      const service = new RoadmapPptxService();
      const escapeXml = (service as any).escapeXml.bind(service);
      
      expect(escapeXml('')).toBe('');
      expect(escapeXml(null)).toBe('');
      expect(escapeXml(undefined)).toBe('');
    });
  });

  describe('Activity layers calculation', () => {
    it('should handle empty quarters array', () => {
      const service = new RoadmapPptxService();
      const calculateActivityLayers = (service as any).calculateActivityLayers.bind(service);
      
      const activities = [
        { id: 'act1', startQuarter: 'Q1 2024', endQuarter: 'Q2 2024' },
        { id: 'act2', startQuarter: 'Q2 2024', endQuarter: 'Q3 2024' },
        { id: 'act3', startQuarter: 'Q3 2024', endQuarter: 'Q4 2024' }
      ];
      
      const layers = calculateActivityLayers(activities, []);
      
      expect(layers.size).toBe(3);
      expect(layers.get('act1')).toBe(0);
      expect(layers.get('act2')).toBe(1);
      expect(layers.get('act3')).toBe(2);
    });

    it('should calculate layers for overlapping activities', () => {
      const service = new RoadmapPptxService();
      const calculateActivityLayers = (service as any).calculateActivityLayers.bind(service);
      
      const quarters = ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'];
      const activities = [
        { id: 'act1', startQuarter: 'Q1 2024', endQuarter: 'Q3 2024' },
        { id: 'act2', startQuarter: 'Q2 2024', endQuarter: 'Q4 2024' },
        { id: 'act3', startQuarter: 'Q1 2024', endQuarter: 'Q2 2024' }
      ];
      
      const layers = calculateActivityLayers(activities, quarters);
      
      expect(layers.size).toBe(3);
      expect(layers.get('act1')).toBeDefined();
      expect(layers.get('act2')).toBeDefined();
      expect(layers.get('act3')).toBeDefined();
    });

    it('should handle activities with invalid quarter references', () => {
      const service = new RoadmapPptxService();
      const calculateActivityLayers = (service as any).calculateActivityLayers.bind(service);
      
      const quarters = ['Q1 2024', 'Q2 2024'];
      const activities = [
        { id: 'act1', startQuarter: 'Q3 2024', endQuarter: 'Q4 2024' },
        { id: 'act2', startQuarter: 'Q1 2024', endQuarter: 'Q2 2024' }
      ];
      
      const layers = calculateActivityLayers(activities, quarters);
      
      expect(layers.size).toBe(2);
      expect(layers.get('act1')).toBeDefined();
      expect(layers.get('act2')).toBeDefined();
    });

    it('should handle activities with same start quarter', () => {
      const service = new RoadmapPptxService();
      const calculateActivityLayers = (service as any).calculateActivityLayers.bind(service);
      
      const quarters = ['Q1 2024', 'Q2 2024', 'Q3 2024'];
      const activities = [
        { id: 'act1', startQuarter: 'Q1 2024', endQuarter: 'Q1 2024' },
        { id: 'act2', startQuarter: 'Q1 2024', endQuarter: 'Q2 2024' },
        { id: 'act3', startQuarter: 'Q1 2024', endQuarter: 'Q3 2024' }
      ];
      
      const layers = calculateActivityLayers(activities, quarters);
      
      expect(layers.size).toBe(3);
      const layerValues = Array.from(layers.values());
      expect(new Set(layerValues).size).toBe(3);
    });

    it('should handle non-overlapping activities on same layer', () => {
      const service = new RoadmapPptxService();
      const calculateActivityLayers = (service as any).calculateActivityLayers.bind(service);
      
      const quarters = ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'];
      const activities = [
        { id: 'act1', startQuarter: 'Q1 2024', endQuarter: 'Q1 2024' },
        { id: 'act2', startQuarter: 'Q3 2024', endQuarter: 'Q4 2024' }
      ];
      
      const layers = calculateActivityLayers(activities, quarters);
      
      expect(layers.size).toBe(2);
      expect(layers.get('act1')).toBe(0);
      expect(layers.get('act2')).toBe(0);
    });
  });

  describe('Milestone Generation', () => {
    it('should generate PPTX with milestones', async () => {
      // Arrange
      const roadmapWithMilestones: RoadmapConfig = {
        ...mockRoadmapData,
        workstreams: [
          {
            id: 'ws1',
            name: 'Infrastructure',
            color: '#2196F3',
            order: 1,
            activities: [],
            milestones: [
              {
                id: 'ms1',
                name: 'Phase 1 Complete',
                quarter: 'Q2 2024',
                status: 'completed' as const,
                description: 'First milestone',
                createdAt: '2024-01-01T00:00:00Z',
                createdBy: 'test-user'
              },
              {
                id: 'ms2',
                name: 'Phase 2 Start',
                quarter: 'Q3 2024',
                status: 'planned' as const,
                description: 'Second milestone',
                createdAt: '2024-01-01T00:00:00Z',
                createdBy: 'test-user'
              }
            ]
          }
        ]
      };

      // Act
      const result = await service.generatePptx(
        roadmapWithMilestones,
        'Test Business Plan'
      );

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
      
      // Vérifier que le buffer contient des éléments de milestone (étoile)
      const content = result.toString('utf-8');
      expect(content).toContain('star5'); // Forme d'étoile pour milestone
      expect(content).toContain('Milestone'); // Nom des milestones
    });

    it('should handle milestones with different statuses', async () => {
      // Arrange
      const roadmapWithStatuses: RoadmapConfig = {
        ...mockRoadmapData,
        workstreams: [
          {
            id: 'ws1',
            name: 'Test Workstream',
            color: '#2196F3',
            order: 1,
            activities: [],
            milestones: [
              {
                id: 'ms1',
                name: 'Completed Milestone',
                quarter: 'Q1 2024',
                status: 'completed' as const,
                description: 'Done',
                createdAt: '2024-01-01T00:00:00Z',
                createdBy: 'test-user'
              },
              {
                id: 'ms2',
                name: 'In Progress Milestone',
                quarter: 'Q2 2024',
                status: 'in-progress' as const,
                description: 'Ongoing',
                createdAt: '2024-01-01T00:00:00Z',
                createdBy: 'test-user'
              },
              {
                id: 'ms3',
                name: 'Planned Milestone',
                quarter: 'Q3 2024',
                status: 'planned' as const,
                description: 'Future',
                createdAt: '2024-01-01T00:00:00Z',
                createdBy: 'test-user'
              }
            ]
          }
        ]
      };

      // Act
      const result = await service.generatePptx(
        roadmapWithStatuses,
        'Test Business Plan'
      );

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
      
      // Vérifier la signature ZIP
      const signature = result.subarray(0, 4);
      expect(signature.toString('hex')).toBe('504b0304');
    });

    it('should handle empty milestones array', async () => {
      // Arrange
      const roadmapNoMilestones: RoadmapConfig = {
        ...mockRoadmapData,
        workstreams: mockRoadmapData.workstreams.map(ws => ({
          ...ws,
          milestones: []
        }))
      };

      // Act
      const result = await service.generatePptx(
        roadmapNoMilestones,
        'Test Business Plan'
      );

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle milestones in quarters outside roadmap range', async () => {
      // Arrange
      const roadmapOutOfRange: RoadmapConfig = {
        ...mockRoadmapData,
        workstreams: [
          {
            id: 'ws1',
            name: 'Test Workstream',
            color: '#2196F3',
            order: 1,
            activities: [],
            milestones: [
              {
                id: 'ms1',
                name: 'Out of Range',
                quarter: 'Q1 2025', // Outside Q1-Q4 2024 range
                status: 'planned' as const,
                description: 'Future milestone',
                createdAt: '2024-01-01T00:00:00Z',
                createdBy: 'test-user'
              }
            ]
          }
        ]
      };

      // Act
      const result = await service.generatePptx(
        roadmapOutOfRange,
        'Test Business Plan'
      );

      // Assert
      expect(result).toBeInstanceOf(Buffer);
      expect(result.length).toBeGreaterThan(0);
    });
  });
});