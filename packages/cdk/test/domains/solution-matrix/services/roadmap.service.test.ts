import { describe, it, expect, beforeEach, vi } from 'vitest';
import { roadmapService } from '../../../../src/domains/solution-matrix/services/roadmap.service';
import {
  RoadmapConfig,
  CreateRoadmapRequest,
  UpdateRoadmapRequest,
  CreateWorkstreamRequest,
  CreateActivityRequest,
  CreateMilestoneRequest
} from '../../../../src/shared/types';

// Mock des utilitaires
vi.mock('../../../../src/shared/utils/error.utils', () => ({
  generateId: vi.fn(() => 'test-id-123'),
  generateTimestamp: vi.fn(() => '2024-01-01T00:00:00Z')
}));

describe('RoadmapService', () => {
  const mockUserId = 'user-123';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createRoadmap', () => {
    it('should create a new roadmap with correct structure', () => {
      const data: CreateRoadmapRequest = {
        startQuarter: 'Q1 2026',
        endQuarter: 'Q4 2027'
      };

      const result = roadmapService.createRoadmap(data, mockUserId);

      expect(result).toEqual({
        startQuarter: 'Q1 2026',
        endQuarter: 'Q4 2027',
        workstreams: [],
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: mockUserId,
        updatedBy: mockUserId
      });
    });

    it('should create roadmap with empty workstreams array', () => {
      const data: CreateRoadmapRequest = {
        startQuarter: 'Q1 2026',
        endQuarter: 'Q4 2027'
      };

      const result = roadmapService.createRoadmap(data, mockUserId);

      expect(result.workstreams).toEqual([]);
      expect(Array.isArray(result.workstreams)).toBe(true);
    });
  });

  describe('updateRoadmap', () => {
    const existingRoadmap: RoadmapConfig = {
      startQuarter: 'Q1 2026',
      endQuarter: 'Q4 2027',
      workstreams: [],
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      createdBy: 'original-user',
      updatedBy: 'original-user'
    };

    it('should update roadmap with new data', () => {
      const updateData: UpdateRoadmapRequest = {
        startQuarter: 'Q2 2026',
        endQuarter: 'Q1 2028'
      };

      const result = roadmapService.updateRoadmap(existingRoadmap, updateData, mockUserId);

      expect(result.startQuarter).toBe('Q2 2026');
      expect(result.endQuarter).toBe('Q1 2028');
      expect(result.updatedBy).toBe(mockUserId);
      expect(result.updatedAt).toBe('2024-01-01T00:00:00Z');
    });

    it('should preserve existing data when partial update', () => {
      const updateData: UpdateRoadmapRequest = {
        startQuarter: 'Q2 2026'
      };

      const result = roadmapService.updateRoadmap(existingRoadmap, updateData, mockUserId);

      expect(result.startQuarter).toBe('Q2 2026');
      expect(result.endQuarter).toBe('Q4 2027'); // Preserved
      expect(result.workstreams).toEqual([]); // Preserved
      expect(result.createdBy).toBe('original-user'); // Preserved
    });

    it('should update timestamps and user', () => {
      const updateData: UpdateRoadmapRequest = {};

      const result = roadmapService.updateRoadmap(existingRoadmap, updateData, mockUserId);

      expect(result.updatedAt).toBe('2024-01-01T00:00:00Z');
      expect(result.updatedBy).toBe(mockUserId);
      expect(result.createdAt).toBe('2024-01-01T00:00:00Z'); // Preserved
      expect(result.createdBy).toBe('original-user'); // Preserved
    });
  });

  describe('createWorkstream', () => {
    it('should create workstream with generated ID', () => {
      const data: CreateWorkstreamRequest = {
        name: 'Test Workstream'
      };

      const result = roadmapService.createWorkstream(data, 0);

      expect(result.id).toBe('test-id-123');
      expect(result.name).toBe('Test Workstream');
    });

    it('should create workstream with default color when not provided', () => {
      const data: CreateWorkstreamRequest = {
        name: 'Test Workstream'
      };

      const result = roadmapService.createWorkstream(data, 0);

      expect(result.color).toBeDefined();
      expect(typeof result.color).toBe('string');
    });

    it('should create workstream with custom color when provided', () => {
      const data: CreateWorkstreamRequest = {
        name: 'Test Workstream',
        color: '#FF5733'
      };

      const result = roadmapService.createWorkstream(data, 0);

      expect(result.color).toBe('#FF5733');
    });

    it('should create workstream with empty activities and milestones', () => {
      const data: CreateWorkstreamRequest = {
        name: 'Test Workstream'
      };

      const result = roadmapService.createWorkstream(data, 0);

      expect(result.activities).toEqual([]);
      expect(result.milestones).toEqual([]);
    });

    it('should set order based on existing workstreams count', () => {
      const data: CreateWorkstreamRequest = {
        name: 'Test Workstream'
      };

      const result1 = roadmapService.createWorkstream(data, 0);
      const result2 = roadmapService.createWorkstream(data, 1);
      const result3 = roadmapService.createWorkstream(data, 2);

      expect(result1.order).toBe(0);
      expect(result2.order).toBe(1);
      expect(result3.order).toBe(2);
    });

    it('should cycle through default colors', () => {
      const data: CreateWorkstreamRequest = {
        name: 'Test Workstream'
      };

      const result1 = roadmapService.createWorkstream(data, 0);
      const result2 = roadmapService.createWorkstream(data, 1);
      const result3 = roadmapService.createWorkstream(data, 10); // Should cycle

      expect(result1.color).toBeDefined();
      expect(result2.color).toBeDefined();
      expect(result3.color).toBeDefined();
    });
  });

  describe('createActivity', () => {
    it('should create activity with all required fields', () => {
      const data: CreateActivityRequest = {
        name: 'Test Activity',
        startDate: '2024-01-01',
        endDate: '2024-03-31'
      };

      const result = roadmapService.createActivity(data, mockUserId);

      expect(result).toEqual({
        id: 'test-id-123',
        name: 'Test Activity',
        startDate: '2024-01-01',
        endDate: '2024-03-31',
        startQuarter: 'Q1 2024',
        endQuarter: 'Q1 2024',
        status: 'planned',
        createdAt: '2024-01-01T00:00:00Z',
        createdBy: mockUserId
      });
    });

    it('should convert dates to quarters correctly', () => {
      const testCases = [
        { startDate: '2024-01-15', endDate: '2024-02-15', expectedStart: 'Q1 2024', expectedEnd: 'Q1 2024' },
        { startDate: '2024-04-15', endDate: '2024-05-15', expectedStart: 'Q2 2024', expectedEnd: 'Q2 2024' },
        { startDate: '2024-07-15', endDate: '2024-08-15', expectedStart: 'Q3 2024', expectedEnd: 'Q3 2024' },
        { startDate: '2024-10-15', endDate: '2024-11-15', expectedStart: 'Q4 2024', expectedEnd: 'Q4 2024' }
      ];

      testCases.forEach(({ startDate, endDate, expectedStart, expectedEnd }) => {
        const data: CreateActivityRequest = {
          name: 'Test Activity',
          startDate,
          endDate
        };

        const result = roadmapService.createActivity(data, mockUserId);

        expect(result.startQuarter).toBe(expectedStart);
        expect(result.endQuarter).toBe(expectedEnd);
      });
    });

    it('should set default status to planned', () => {
      const data: CreateActivityRequest = {
        name: 'Test Activity',
        startDate: '2024-01-01',
        endDate: '2024-03-31'
      };

      const result = roadmapService.createActivity(data, mockUserId);

      expect(result.status).toBe('planned');
    });
  });

  describe('createMilestone', () => {
    it('should create milestone with all required fields', () => {
      const data: CreateMilestoneRequest = {
        name: 'Test Milestone',
        date: '2024-06-30',
        metric: 'Test Metric'
      };

      const result = roadmapService.createMilestone(data, mockUserId);

      expect(result).toEqual({
        id: 'test-id-123',
        name: 'Test Milestone',
        date: '2024-06-30',
        quarter: 'Q2 2024',
        metric: 'Test Metric',
        status: 'planned',
        createdAt: '2024-01-01T00:00:00Z',
        createdBy: mockUserId
      });
    });

    it('should convert date to quarter correctly', () => {
      const testCases = [
        { date: '2024-01-15', expectedQuarter: 'Q1 2024' },
        { date: '2024-04-15', expectedQuarter: 'Q2 2024' },
        { date: '2024-07-15', expectedQuarter: 'Q3 2024' },
        { date: '2024-10-15', expectedQuarter: 'Q4 2024' },
        { date: '2025-12-31', expectedQuarter: 'Q4 2025' }
      ];

      testCases.forEach(({ date, expectedQuarter }) => {
        const data: CreateMilestoneRequest = {
          name: 'Test Milestone',
          date
        };

        const result = roadmapService.createMilestone(data, mockUserId);

        expect(result.quarter).toBe(expectedQuarter);
      });
    });

    it('should set default status to planned', () => {
      const data: CreateMilestoneRequest = {
        name: 'Test Milestone',
        date: '2024-06-30'
      };

      const result = roadmapService.createMilestone(data, mockUserId);

      expect(result.status).toBe('planned');
    });

    it('should handle milestone without metric', () => {
      const data: CreateMilestoneRequest = {
        name: 'Test Milestone',
        date: '2024-06-30'
      };

      const result = roadmapService.createMilestone(data, mockUserId);

      expect(result.metric).toBeUndefined();
    });
  });

  describe('findWorkstream', () => {
    const mockRoadmap: RoadmapConfig = {
      startQuarter: 'Q1 2026',
      endQuarter: 'Q4 2027',
      workstreams: [
        {
          id: 'ws-1',
          name: 'Workstream 1',
          color: '#FF5733',
          activities: [],
          milestones: [],
          order: 0
        },
        {
          id: 'ws-2',
          name: 'Workstream 2',
          color: '#33FF57',
          activities: [],
          milestones: [],
          order: 1
        }
      ],
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      createdBy: 'user-123',
      updatedBy: 'user-123'
    };

    it('should find workstream by ID', () => {
      const result = roadmapService.findWorkstream(mockRoadmap, 'ws-1');

      expect(result).toBeDefined();
      expect(result?.id).toBe('ws-1');
      expect(result?.name).toBe('Workstream 1');
    });

    it('should return undefined if workstream not found', () => {
      const result = roadmapService.findWorkstream(mockRoadmap, 'non-existent');

      expect(result).toBeUndefined();
    });

    it('should return undefined for empty workstreams array', () => {
      const emptyRoadmap: RoadmapConfig = {
        ...mockRoadmap,
        workstreams: []
      };

      const result = roadmapService.findWorkstream(emptyRoadmap, 'ws-1');

      expect(result).toBeUndefined();
    });
  });
});
