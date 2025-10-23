import { describe, it, expect, beforeEach } from 'vitest';
import { CellManagementService } from '../../../../src/domains/solution-matrix/services/cell-management.service';
import type { MatrixCell, CellContent } from '../../../../src/shared/types';

describe('CellManagementService', () => {
  let service: CellManagementService;

  beforeEach(() => {
    service = new CellManagementService();
  });

  describe('initializeEmptyCells', () => {
    it('should initialize empty cells with correct dimensions', () => {
      const verticals = ['V1', 'V2'];
      const horizontals = ['H1', 'H2', 'H3'];
      const userId = 'test-user';

      const result = service.initializeEmptyCells(verticals, horizontals, userId);

      expect(result).toHaveLength(2); // 2 verticals
      expect(result[0]).toHaveLength(3); // 3 horizontals
      expect(result[1]).toHaveLength(3);
    });

    it('should initialize cells with correct indices', () => {
      const verticals = ['V1', 'V2'];
      const horizontals = ['H1', 'H2'];
      const userId = 'test-user';

      const result = service.initializeEmptyCells(verticals, horizontals, userId);

      expect(result[0][0].verticalIndex).toBe(0);
      expect(result[0][0].horizontalIndex).toBe(0);
      expect(result[1][1].verticalIndex).toBe(1);
      expect(result[1][1].horizontalIndex).toBe(1);
    });

    it('should initialize cells with empty content', () => {
      const verticals = ['V1'];
      const horizontals = ['H1'];
      const userId = 'test-user';

      const result = service.initializeEmptyCells(verticals, horizontals, userId);

      expect(result[0][0].content.linkedReferences).toEqual([]);
      expect(result[0][0].content.linkedOfferings).toEqual([]);
      expect(result[0][0].content.updatedBy).toBe(userId);
      expect(result[0][0].content.lastUpdated).toBeDefined();
    });

    it('should handle single cell matrix', () => {
      const verticals = ['V1'];
      const horizontals = ['H1'];
      const userId = 'test-user';

      const result = service.initializeEmptyCells(verticals, horizontals, userId);

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveLength(1);
    });
  });

  describe('updateCellContent', () => {
    it('should update cell content with new data', () => {
      const existingContent: CellContent = {
        linkedReferences: ['ref-1'],
        linkedOfferings: [],
        lastUpdated: '2024-01-01T00:00:00Z',
        updatedBy: 'old-user'
      };

      const newContent: Partial<CellContent> = {
        linkedReferences: ['ref-1', 'ref-2'],
        linkedOfferings: ['offer-1']
      };

      const result = service.updateCellContent(existingContent, newContent, 'new-user');

      expect(result.linkedReferences).toEqual(['ref-1', 'ref-2']);
      expect(result.linkedOfferings).toEqual(['offer-1']);
      expect(result.updatedBy).toBe('new-user');
      expect(result.lastUpdated).not.toBe('2024-01-01T00:00:00Z');
    });

    it('should preserve existing data when not updated', () => {
      const existingContent: CellContent = {
        linkedReferences: ['ref-1'],
        linkedOfferings: ['offer-1'],
        lastUpdated: '2024-01-01T00:00:00Z',
        updatedBy: 'old-user'
      };

      const newContent: Partial<CellContent> = {
        linkedReferences: ['ref-1', 'ref-2']
      };

      const result = service.updateCellContent(existingContent, newContent, 'new-user');

      expect(result.linkedOfferings).toEqual(['offer-1']); // Preserved
    });

    it('should update timestamp and user', () => {
      const existingContent: CellContent = {
        linkedReferences: [],
        linkedOfferings: [],
        lastUpdated: '2024-01-01T00:00:00Z',
        updatedBy: 'old-user'
      };

      const result = service.updateCellContent(existingContent, {}, 'new-user');

      expect(result.updatedBy).toBe('new-user');
      expect(result.lastUpdated).not.toBe('2024-01-01T00:00:00Z');
    });
  });

  describe('adjustCellsForDimensionChange', () => {
    it('should preserve existing cells when dimensions increase', () => {
      const existingCells: MatrixCell[][] = [
        [
          {
            verticalIndex: 0,
            horizontalIndex: 0,
            content: {
              linkedReferences: ['ref-1'],
              linkedOfferings: [],
              lastUpdated: '2024-01-01T00:00:00Z',
              updatedBy: 'user-1'
            }
          }
        ]
      ];

      const newVerticals = ['V1', 'V2'];
      const newHorizontals = ['H1', 'H2'];
      const userId = 'test-user';

      const result = service.adjustCellsForDimensionChange(
        existingCells,
        newVerticals,
        newHorizontals,
        userId
      );

      expect(result).toHaveLength(2);
      expect(result[0]).toHaveLength(2);
      expect(result[0][0].content.linkedReferences).toEqual(['ref-1']); // Preserved
    });

    it('should truncate cells when dimensions decrease', () => {
      const existingCells: MatrixCell[][] = [
        [
          {
            verticalIndex: 0,
            horizontalIndex: 0,
            content: {
              linkedReferences: ['ref-1'],
              linkedOfferings: [],
              lastUpdated: '2024-01-01T00:00:00Z',
              updatedBy: 'user-1'
            }
          },
          {
            verticalIndex: 0,
            horizontalIndex: 1,
            content: {
              linkedReferences: ['ref-2'],
              linkedOfferings: [],
              lastUpdated: '2024-01-01T00:00:00Z',
              updatedBy: 'user-1'
            }
          }
        ],
        [
          {
            verticalIndex: 1,
            horizontalIndex: 0,
            content: {
              linkedReferences: ['ref-3'],
              linkedOfferings: [],
              lastUpdated: '2024-01-01T00:00:00Z',
              updatedBy: 'user-1'
            }
          },
          {
            verticalIndex: 1,
            horizontalIndex: 1,
            content: {
              linkedReferences: ['ref-4'],
              linkedOfferings: [],
              lastUpdated: '2024-01-01T00:00:00Z',
              updatedBy: 'user-1'
            }
          }
        ]
      ];

      const newVerticals = ['V1'];
      const newHorizontals = ['H1'];
      const userId = 'test-user';

      const result = service.adjustCellsForDimensionChange(
        existingCells,
        newVerticals,
        newHorizontals,
        userId
      );

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveLength(1);
      expect(result[0][0].content.linkedReferences).toEqual(['ref-1']); // Only first cell preserved
    });

    it('should update indices correctly', () => {
      const existingCells: MatrixCell[][] = [
        [
          {
            verticalIndex: 0,
            horizontalIndex: 0,
            content: {
              linkedReferences: [],
              linkedOfferings: [],
              lastUpdated: '2024-01-01T00:00:00Z',
              updatedBy: 'user-1'
            }
          }
        ]
      ];

      const newVerticals = ['V1', 'V2'];
      const newHorizontals = ['H1', 'H2'];
      const userId = 'test-user';

      const result = service.adjustCellsForDimensionChange(
        existingCells,
        newVerticals,
        newHorizontals,
        userId
      );

      expect(result[0][0].verticalIndex).toBe(0);
      expect(result[0][0].horizontalIndex).toBe(0);
      expect(result[1][1].verticalIndex).toBe(1);
      expect(result[1][1].horizontalIndex).toBe(1);
    });
  });
});
