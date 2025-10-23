import { describe, it, expect, beforeEach, vi } from 'vitest';
import { linkedDataService } from '../../../../src/domains/solution-matrix/services/linked-data.service';
import { matrixStorageService } from '../../../../src/domains/solution-matrix/services/matrix-storage.service';
import {
  SolutionMatrix,
  CustomerReference,
  PackagedOffering,
  LinkedEntity
} from '../../../../src/shared/types';

vi.mock('../../../../src/domains/solution-matrix/services/matrix-storage.service');

describe('LinkedDataService', () => {
  const mockCustomerReferences: CustomerReference[] = [
    {
      id: 'ref-1',
      name: 'Customer 1',
      description: 'Description 1',
      industry: 'Technology',
      region: 'North America',
      useCase: 'Use Case 1',
      awsServices: ['EC2', 'S3'],
      outcomes: ['Outcome 1'],
      createdAt: '2024-01-01T00:00:00Z',
      createdBy: 'user-123',
      updatedAt: '2024-01-01T00:00:00Z',
      updatedBy: 'user-123'
    },
    {
      id: 'ref-2',
      name: 'Customer 2',
      description: 'Description 2',
      industry: 'Finance',
      region: 'Europe',
      useCase: 'Use Case 2',
      awsServices: ['Lambda', 'DynamoDB'],
      outcomes: ['Outcome 2'],
      createdAt: '2024-01-01T00:00:00Z',
      createdBy: 'user-123',
      updatedAt: '2024-01-01T00:00:00Z',
      updatedBy: 'user-123'
    }
  ];

  const mockPackagedOfferings: PackagedOffering[] = [
    {
      id: 'offer-1',
      name: 'Offering 1',
      description: 'Description 1',
      category: 'Infrastructure',
      awsServices: ['EC2', 'VPC'],
      benefits: ['Benefit 1'],
      createdAt: '2024-01-01T00:00:00Z',
      createdBy: 'user-123',
      updatedAt: '2024-01-01T00:00:00Z',
      updatedBy: 'user-123'
    },
    {
      id: 'offer-2',
      name: 'Offering 2',
      description: 'Description 2',
      category: 'Analytics',
      awsServices: ['Athena', 'Glue'],
      benefits: ['Benefit 2'],
      createdAt: '2024-01-01T00:00:00Z',
      createdBy: 'user-123',
      updatedAt: '2024-01-01T00:00:00Z',
      updatedBy: 'user-123'
    }
  ];

  const mockMatrix: SolutionMatrix = {
    id: 'matrix-123',
    name: 'Test Matrix',
    description: 'Test Description',
    rows: ['Row 1', 'Row 2'],
    columns: ['Col 1', 'Col 2'],
    cells: [
      [
        {
          rowIndex: 0,
          columnIndex: 0,
          content: {
            customText: 'Cell 1',
            customNote: 'Note 1',
            linkedReferences: [{ id: 'ref-1', type: 'customer-reference' }],
            linkedOfferings: [{ id: 'offer-1', type: 'packaged-offering' }]
          }
        },
        {
          rowIndex: 0,
          columnIndex: 1,
          content: {
            customText: 'Cell 2',
            customNote: 'Note 2',
            linkedReferences: [{ id: 'ref-2', type: 'customer-reference' }],
            linkedOfferings: []
          }
        }
      ],
      [
        {
          rowIndex: 1,
          columnIndex: 0,
          content: {
            customText: 'Cell 3',
            customNote: 'Note 3',
            linkedReferences: [],
            linkedOfferings: [{ id: 'offer-2', type: 'packaged-offering' }]
          }
        },
        {
          rowIndex: 1,
          columnIndex: 1,
          content: {
            customText: 'Cell 4',
            customNote: 'Note 4',
            linkedReferences: [],
            linkedOfferings: []
          }
        }
      ]
    ],
    createdAt: '2024-01-01T00:00:00Z',
    createdBy: 'user-123',
    updatedAt: '2024-01-01T00:00:00Z',
    updatedBy: 'user-123'
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getLinkedData', () => {
    it('should retrieve all linked data from matrix', async () => {
      vi.mocked(matrixStorageService.getCustomerReferences).mockResolvedValue(mockCustomerReferences);
      vi.mocked(matrixStorageService.getPackagedOfferings).mockResolvedValue(mockPackagedOfferings);

      const result = await linkedDataService.getLinkedData(mockMatrix);

      expect(result.customerReferences).toHaveLength(2);
      expect(result.packagedOfferings).toHaveLength(2);
      expect(result.customerReferences[0].id).toBe('ref-1');
      expect(result.packagedOfferings[0].id).toBe('offer-1');
    });

    it('should handle matrix with no linked data', async () => {
      const emptyMatrix: SolutionMatrix = {
        ...mockMatrix,
        cells: [
          [
            {
              rowIndex: 0,
              columnIndex: 0,
              content: {
                customText: 'Cell 1',
                customNote: 'Note 1',
                linkedReferences: [],
                linkedOfferings: []
              }
            }
          ]
        ]
      };

      const result = await linkedDataService.getLinkedData(emptyMatrix);

      expect(result.customerReferences).toHaveLength(0);
      expect(result.packagedOfferings).toHaveLength(0);
    });

    it('should deduplicate linked IDs', async () => {
      const matrixWithDuplicates: SolutionMatrix = {
        ...mockMatrix,
        cells: [
          [
            {
              rowIndex: 0,
              columnIndex: 0,
              content: {
                customText: 'Cell 1',
                customNote: 'Note 1',
                linkedReferences: [{ id: 'ref-1', type: 'customer-reference' }],
                linkedOfferings: [{ id: 'offer-1', type: 'packaged-offering' }]
              }
            },
            {
              rowIndex: 0,
              columnIndex: 1,
              content: {
                customText: 'Cell 2',
                customNote: 'Note 2',
                linkedReferences: [{ id: 'ref-1', type: 'customer-reference' }], // Duplicate
                linkedOfferings: [{ id: 'offer-1', type: 'packaged-offering' }] // Duplicate
              }
            }
          ]
        ]
      };

      vi.mocked(matrixStorageService.getCustomerReferences).mockResolvedValue(mockCustomerReferences);
      vi.mocked(matrixStorageService.getPackagedOfferings).mockResolvedValue(mockPackagedOfferings);

      const result = await linkedDataService.getLinkedData(matrixWithDuplicates);

      expect(result.customerReferences).toHaveLength(1);
      expect(result.packagedOfferings).toHaveLength(1);
    });

    it('should only fetch data when IDs exist', async () => {
      const matrixWithOnlyReferences: SolutionMatrix = {
        ...mockMatrix,
        cells: [
          [
            {
              rowIndex: 0,
              columnIndex: 0,
              content: {
                customText: 'Cell 1',
                customNote: 'Note 1',
                linkedReferences: [{ id: 'ref-1', type: 'customer-reference' }],
                linkedOfferings: []
              }
            }
          ]
        ]
      };

      vi.mocked(matrixStorageService.getCustomerReferences).mockResolvedValue(mockCustomerReferences);
      vi.mocked(matrixStorageService.getPackagedOfferings).mockResolvedValue(mockPackagedOfferings);

      await linkedDataService.getLinkedData(matrixWithOnlyReferences);

      expect(matrixStorageService.getCustomerReferences).toHaveBeenCalled();
      expect(matrixStorageService.getPackagedOfferings).not.toHaveBeenCalled();
    });
  });

  describe('validateLinks', () => {
    beforeEach(() => {
      vi.mocked(matrixStorageService.getCustomerReferences).mockResolvedValue(mockCustomerReferences);
      vi.mocked(matrixStorageService.getPackagedOfferings).mockResolvedValue(mockPackagedOfferings);
    });

    it('should validate all valid links', async () => {
      const links: LinkedEntity[] = [
        { id: 'ref-1', type: 'customer-reference' },
        { id: 'offer-1', type: 'packaged-offering' }
      ];

      const result = await linkedDataService.validateLinks(links);

      expect(result.validLinks).toHaveLength(2);
      expect(result.invalidLinks).toHaveLength(0);
    });

    it('should identify invalid customer reference', async () => {
      const links: LinkedEntity[] = [
        { id: 'ref-999', type: 'customer-reference' }
      ];

      const result = await linkedDataService.validateLinks(links);

      expect(result.validLinks).toHaveLength(0);
      expect(result.invalidLinks).toHaveLength(1);
      expect(result.invalidLinks[0]).toContain('Customer reference ref-999 not found');
    });

    it('should identify invalid packaged offering', async () => {
      const links: LinkedEntity[] = [
        { id: 'offer-999', type: 'packaged-offering' }
      ];

      const result = await linkedDataService.validateLinks(links);

      expect(result.validLinks).toHaveLength(0);
      expect(result.invalidLinks).toHaveLength(1);
      expect(result.invalidLinks[0]).toContain('Packaged offering offer-999 not found');
    });

    it('should identify invalid link type', async () => {
      const links: LinkedEntity[] = [
        { id: 'test-123', type: 'invalid-type' as any }
      ];

      const result = await linkedDataService.validateLinks(links);

      expect(result.validLinks).toHaveLength(0);
      expect(result.invalidLinks).toHaveLength(1);
      expect(result.invalidLinks[0]).toContain('Invalid link type');
    });

    it('should handle mixed valid and invalid links', async () => {
      const links: LinkedEntity[] = [
        { id: 'ref-1', type: 'customer-reference' },
        { id: 'ref-999', type: 'customer-reference' },
        { id: 'offer-1', type: 'packaged-offering' },
        { id: 'offer-999', type: 'packaged-offering' }
      ];

      const result = await linkedDataService.validateLinks(links);

      expect(result.validLinks).toHaveLength(2);
      expect(result.invalidLinks).toHaveLength(2);
    });

    it('should handle empty links array', async () => {
      const links: LinkedEntity[] = [];

      const result = await linkedDataService.validateLinks(links);

      expect(result.validLinks).toHaveLength(0);
      expect(result.invalidLinks).toHaveLength(0);
    });
  });

  describe('countLinks', () => {
    it('should count all unique links in matrix', () => {
      const result = linkedDataService.countLinks(mockMatrix);

      expect(result.customerReferences).toBe(2);
      expect(result.packagedOfferings).toBe(2);
    });

    it('should return zero for matrix with no links', () => {
      const emptyMatrix: SolutionMatrix = {
        ...mockMatrix,
        cells: [
          [
            {
              rowIndex: 0,
              columnIndex: 0,
              content: {
                customText: 'Cell 1',
                customNote: 'Note 1',
                linkedReferences: [],
                linkedOfferings: []
              }
            }
          ]
        ]
      };

      const result = linkedDataService.countLinks(emptyMatrix);

      expect(result.customerReferences).toBe(0);
      expect(result.packagedOfferings).toBe(0);
    });

    it('should deduplicate when counting', () => {
      const matrixWithDuplicates: SolutionMatrix = {
        ...mockMatrix,
        cells: [
          [
            {
              rowIndex: 0,
              columnIndex: 0,
              content: {
                customText: 'Cell 1',
                customNote: 'Note 1',
                linkedReferences: [{ id: 'ref-1', type: 'customer-reference' }],
                linkedOfferings: [{ id: 'offer-1', type: 'packaged-offering' }]
              }
            },
            {
              rowIndex: 0,
              columnIndex: 1,
              content: {
                customText: 'Cell 2',
                customNote: 'Note 2',
                linkedReferences: [{ id: 'ref-1', type: 'customer-reference' }], // Duplicate
                linkedOfferings: [{ id: 'offer-1', type: 'packaged-offering' }] // Duplicate
              }
            }
          ]
        ]
      };

      const result = linkedDataService.countLinks(matrixWithDuplicates);

      expect(result.customerReferences).toBe(1);
      expect(result.packagedOfferings).toBe(1);
    });

    it('should handle matrix with multiple rows and columns', () => {
      const result = linkedDataService.countLinks(mockMatrix);

      expect(result.customerReferences).toBe(2);
      expect(result.packagedOfferings).toBe(2);
    });
  });

  // Coverage Placeholders supprimés - voir COVERAGE-IMPROVEMENTS-2025-10-20.md
});
