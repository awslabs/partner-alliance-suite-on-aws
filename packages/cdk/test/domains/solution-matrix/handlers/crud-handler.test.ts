import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SolutionMatrix } from '../../../../src/shared/types';

// Mock avec vi.hoisted
const mocks = vi.hoisted(() => ({
  mockRepository: {
    get: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    scan: vi.fn(),
    queryByIndex: vi.fn()
  }
}));

vi.mock('../../../../src/shared/infrastructure/dynamodb-client', () => ({
  createRepository: vi.fn(() => mocks.mockRepository)
}));

// Import après les mocks
import * as crudHandler from '../../../../src/domains/solution-matrix/handlers/crud-handler';

const mockContext: Context = {
  awsRequestId: 'test-request-id',
  functionName: 'test-function',
  functionVersion: '1',
  invokedFunctionArn: 'test-arn',
  memoryLimitInMB: '128',
  getRemainingTimeInMillis: () => 30000,
  callbackWaitsForEmptyEventLoop: false,
  logGroupName: 'test-log-group',
  logStreamName: 'test-log-stream',
  identity: undefined,
  clientContext: undefined,
  done: vi.fn(),
  fail: vi.fn(),
  succeed: vi.fn()
};

function createEvent(overrides: Partial<APIGatewayProxyEvent> = {}): APIGatewayProxyEvent {
  return {
    httpMethod: 'GET',
    path: '/solution-matrix',
    body: null,
    pathParameters: null,
    queryStringParameters: null,
    multiValueQueryStringParameters: null,
    headers: {},
    multiValueHeaders: {},
    isBase64Encoded: false,
    stageVariables: null,
    resource: '',
    requestContext: {
      requestId: 'test-request-id',
      authorizer: { claims: { sub: 'test-user', email: 'test@example.com' } }
    } as any,
    ...overrides
  } as APIGatewayProxyEvent;
}

function createCell(v: number, h: number, user: string = 'user1', refs: string[] = [], offers: string[] = []) {
  return {
    verticalIndex: v,
    horizontalIndex: h,
    content: {
      linkedReferences: refs,
      linkedOfferings: offers,
      lastUpdated: '2024-01-01T00:00:00Z',
      updatedBy: user
    }
  };
}

describe('CRUD Handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.SOLUTION_MATRIX_TABLE_NAME = 'test-table';
  });

  describe('listMatrices', () => {
    it('should list all matrices', async () => {
      const mockMatrices: SolutionMatrix[] = [
        {
          id: 'matrix-1',
          version: 1,
          name: 'Matrix 1',
          verticals: ['V1'],
          horizontals: ['H1'],
          cells: [[{ verticalIndex: 0, horizontalIndex: 0, content: { linkedReferences: [], linkedOfferings: [], lastUpdated: '2024-01-01T00:00:00Z', updatedBy: 'user1' } }]],
          status: 'draft' as any,
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'user1',
          updatedBy: 'user1'
        }
      ];

      mocks.mockRepository.scan.mockResolvedValue({ items: mockMatrices });

      const event = createEvent();
      const result = await crudHandler.listMatrices(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data).toHaveLength(1);
    });

    it('should filter by status', async () => {
      const mockMatrices: SolutionMatrix[] = [
        {
          id: 'matrix-1',
          version: 1,
          name: 'Matrix 1',
          verticals: ['V1'],
          horizontals: ['H1'],
          cells: [[{ verticalIndex: 0, horizontalIndex: 0, content: { linkedReferences: [], linkedOfferings: [], lastUpdated: '2024-01-01T00:00:00Z', updatedBy: 'user1' } }]],
          status: 'draft' as any,
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'user1',
          updatedBy: 'user1'
        },
        {
          id: 'matrix-2',
          version: 1,
          name: 'Matrix 2',
          verticals: ['V1'],
          horizontals: ['H1'],
          cells: [[{ verticalIndex: 0, horizontalIndex: 0, content: { linkedReferences: [], linkedOfferings: [], lastUpdated: '2024-01-02T00:00:00Z', updatedBy: 'user2' } }]],
          status: 'published' as any,
          createdAt: '2024-01-02T00:00:00Z',
          updatedAt: '2024-01-02T00:00:00Z',
          createdBy: 'user2',
          updatedBy: 'user2'
        }
      ];

      mocks.mockRepository.scan.mockResolvedValue({ items: mockMatrices });

      const event = createEvent({
        queryStringParameters: { status: 'draft' }
      });
      const result = await crudHandler.listMatrices(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
      expect(body.data[0].status).toBe('draft');
    });

    it('should filter by businessPlanId', async () => {
      const mockMatrices: SolutionMatrix[] = [
        {
          id: 'matrix-1',
          version: 1,
          name: 'Matrix 1',
          verticals: ['V1'],
          horizontals: ['H1'],
          cells: [[createCell(0, 0)]],
          status: 'draft' as any,
          businessPlanId: 'bp-1',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'user1',
          updatedBy: 'user1'
        }
      ];

      mocks.mockRepository.queryByIndex.mockResolvedValue(mockMatrices);

      const event = createEvent({
        queryStringParameters: { businessPlanId: 'bp-1' }
      });
      const result = await crudHandler.listMatrices(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(mocks.mockRepository.queryByIndex).toHaveBeenCalled();
    });

    it('should filter by search term in name', async () => {
      const mockMatrices: SolutionMatrix[] = [
        {
          id: 'matrix-1',
          version: 1,
          name: 'Test Matrix',
          description: 'A test description',
          verticals: ['V1'],
          horizontals: ['H1'],
          cells: [[createCell(0, 0)]],
          status: 'draft' as any,
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'user1',
          updatedBy: 'user1'
        },
        {
          id: 'matrix-2',
          version: 1,
          name: 'Another Matrix',
          verticals: ['V1'],
          horizontals: ['H1'],
          cells: [[createCell(0, 0, 'user2')]],
          status: 'draft' as any,
          createdAt: '2024-01-02T00:00:00Z',
          updatedAt: '2024-01-02T00:00:00Z',
          createdBy: 'user2',
          updatedBy: 'user2'
        }
      ];

      mocks.mockRepository.scan.mockResolvedValue({ items: mockMatrices });

      const event = createEvent({
        queryStringParameters: { search: 'test' }
      });
      const result = await crudHandler.listMatrices(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
      expect(body.data[0].name).toBe('Test Matrix');
    });

    it('should filter by search term in description', async () => {
      const mockMatrices: SolutionMatrix[] = [
        {
          id: 'matrix-1',
          version: 1,
          name: 'Matrix One',
          description: 'Contains special keyword',
          verticals: ['V1'],
          horizontals: ['H1'],
          cells: [[createCell(0, 0)]],
          status: 'draft' as any,
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'user1',
          updatedBy: 'user1'
        },
        {
          id: 'matrix-2',
          version: 1,
          name: 'Matrix Two',
          description: 'Different content',
          verticals: ['V1'],
          horizontals: ['H1'],
          cells: [[createCell(0, 0, 'user2')]],
          status: 'draft' as any,
          createdAt: '2024-01-02T00:00:00Z',
          updatedAt: '2024-01-02T00:00:00Z',
          createdBy: 'user2',
          updatedBy: 'user2'
        }
      ];

      mocks.mockRepository.scan.mockResolvedValue({ items: mockMatrices });

      const event = createEvent({
        queryStringParameters: { search: 'keyword' }
      });
      const result = await crudHandler.listMatrices(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(1);
      expect(body.data[0].id).toBe('matrix-1');
    });

    it('should handle pagination correctly', async () => {
      const mockMatrices: SolutionMatrix[] = Array.from({ length: 15 }, (_, i) => ({
        id: `matrix-${i}`,
        version: 1,
        name: `Matrix ${i}`,
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[createCell(0, 0)]],
        status: 'draft' as any,
        createdAt: `2024-01-${String(i + 1).padStart(2, '0')}T00:00:00Z`,
        updatedAt: `2024-01-${String(i + 1).padStart(2, '0')}T00:00:00Z`,
        createdBy: 'user1',
        updatedBy: 'user1'
      }));

      mocks.mockRepository.scan.mockResolvedValue({ items: mockMatrices });

      const event = createEvent({
        queryStringParameters: { page: '2', limit: '10' }
      });
      const result = await crudHandler.listMatrices(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toHaveLength(5);
      expect(body.pagination.page).toBe(2);
      expect(body.pagination.totalPages).toBe(2);
    });
  });

  describe('getMatrix', () => {
    it('should get a matrix by id', async () => {
      const mockMatrix: SolutionMatrix = {
        id: 'matrix-1',
        version: 1,
        name: 'Matrix 1',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[createCell(0, 0)]],
        status: 'draft' as any,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mocks.mockRepository.get.mockResolvedValue(mockMatrix);

      const event = createEvent({
        pathParameters: { id: 'matrix-1' }
      });
      const result = await crudHandler.getMatrix(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.id).toBe('matrix-1');
    });

    it('should handle errors when matrix not found', async () => {
      mocks.mockRepository.get.mockResolvedValue(null);

      const event = createEvent({
        pathParameters: { id: 'nonexistent' }
      });

      await expect(crudHandler.getMatrix(event, mockContext)).rejects.toThrow('Solution matrix with id nonexistent not found');
    });
  });

  describe('createMatrix', () => {
    it('should create a new matrix', async () => {
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event = createEvent({
        httpMethod: 'POST',
        body: JSON.stringify({
          name: 'New Matrix',
          description: 'Test',
          verticals: ['V1', 'V2'],
          horizontals: ['H1', 'H2']
        })
      });

      const result = await crudHandler.createMatrix(event, mockContext);

      expect(result.statusCode).toBe(201);
      expect(mocks.mockRepository.put).toHaveBeenCalled();
      const body = JSON.parse(result.body);
      expect(body.data.name).toBe('New Matrix');
      expect(body.data.status).toBe('draft');
    });

    it('should create matrix with businessPlanId', async () => {
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event = createEvent({
        httpMethod: 'POST',
        body: JSON.stringify({
          name: 'New Matrix',
          verticals: ['V1'],
          horizontals: ['H1'],
          businessPlanId: 'bp-1'
        })
      });

      const result = await crudHandler.createMatrix(event, mockContext);

      expect(result.statusCode).toBe(201);
      const body = JSON.parse(result.body);
      expect(body.data.businessPlanId).toBe('bp-1');
    });

    it('should create matrix with custom status', async () => {
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event = createEvent({
        httpMethod: 'POST',
        body: JSON.stringify({
          name: 'New Matrix',
          verticals: ['V1'],
          horizontals: ['H1'],
          status: 'published'
        })
      });

      const result = await crudHandler.createMatrix(event, mockContext);

      expect(result.statusCode).toBe(201);
      const body = JSON.parse(result.body);
      expect(body.data.status).toBe('published');
    });

    it('should handle validation errors', async () => {
      const event = createEvent({
        httpMethod: 'POST',
        body: JSON.stringify({
          name: 'New Matrix'
          // Missing verticals and horizontals
        })
      });

      await expect(crudHandler.createMatrix(event, mockContext)).rejects.toThrow();
    });
  });

  describe('updateMatrix', () => {
    it('should update an existing matrix', async () => {
      const existingMatrix: SolutionMatrix = {
        id: 'matrix-1',
        version: 1,
        name: 'Old Name',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[createCell(0, 0)]],
        status: 'draft' as any,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mocks.mockRepository.get.mockResolvedValue(existingMatrix);
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event = createEvent({
        httpMethod: 'PUT',
        pathParameters: { id: 'matrix-1' },
        body: JSON.stringify({
          name: 'Updated Name',
          verticals: ['V1', 'V2'],
          horizontals: ['H1', 'H2']
        })
      });

      const result = await crudHandler.updateMatrix(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(mocks.mockRepository.put).toHaveBeenCalled();
      const body = JSON.parse(result.body);
      expect(body.data.name).toBe('Updated Name');
    });

    it('should adjust cells when dimensions change', async () => {
      const existingMatrix: SolutionMatrix = {
        id: 'matrix-1',
        version: 1,
        name: 'Matrix',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[createCell(0, 0)]],
        voting: { verticalVotes: [0], horizontalVotes: [0] },
        status: 'draft' as any,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mocks.mockRepository.get.mockResolvedValue(existingMatrix);
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event = createEvent({
        httpMethod: 'PUT',
        pathParameters: { id: 'matrix-1' },
        body: JSON.stringify({
          verticals: ['V1', 'V2'],
          horizontals: ['H1', 'H2']
        })
      });

      const result = await crudHandler.updateMatrix(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.verticals).toHaveLength(2);
      expect(body.data.horizontals).toHaveLength(2);
    });

    it('should preserve existing votes when dimensions change', async () => {
      const existingMatrix: SolutionMatrix = {
        id: 'matrix-1',
        version: 1,
        name: 'Matrix',
        verticals: ['V1', 'V2'],
        horizontals: ['H1', 'H2'],
        cells: [
          [createCell(0, 0), createCell(0, 1)],
          [createCell(1, 0), createCell(1, 1)]
        ],
        voting: { verticalVotes: [5, 3], horizontalVotes: [2, 4] },
        status: 'draft' as any,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mocks.mockRepository.get.mockResolvedValue(existingMatrix);
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event = createEvent({
        httpMethod: 'PUT',
        pathParameters: { id: 'matrix-1' },
        body: JSON.stringify({
          verticals: ['V1', 'V2', 'V3'],
          horizontals: ['H1']
        })
      });

      const result = await crudHandler.updateMatrix(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.voting.verticalVotes[0]).toBe(5);
      expect(body.data.voting.verticalVotes[1]).toBe(3);
    });

    it('should adjust cells when only verticals change', async () => {
      const existingMatrix: SolutionMatrix = {
        id: 'matrix-1',
        version: 1,
        name: 'Matrix',
        verticals: ['V1'],
        horizontals: ['H1', 'H2'],
        cells: [[createCell(0, 0), createCell(0, 1)]],
        voting: { verticalVotes: [5], horizontalVotes: [2, 4] },
        status: 'draft' as any,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mocks.mockRepository.get.mockResolvedValue(existingMatrix);
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event = createEvent({
        httpMethod: 'PUT',
        pathParameters: { id: 'matrix-1' },
        body: JSON.stringify({
          verticals: ['V1', 'V2']
        })
      });

      const result = await crudHandler.updateMatrix(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.verticals).toHaveLength(2);
      expect(body.data.horizontals).toHaveLength(2);
    });

    it('should adjust cells when only horizontals change', async () => {
      const existingMatrix: SolutionMatrix = {
        id: 'matrix-1',
        version: 1,
        name: 'Matrix',
        verticals: ['V1', 'V2'],
        horizontals: ['H1'],
        cells: [[createCell(0, 0)], [createCell(1, 0)]],
        voting: { verticalVotes: [5, 3], horizontalVotes: [2] },
        status: 'draft' as any,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mocks.mockRepository.get.mockResolvedValue(existingMatrix);
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event = createEvent({
        httpMethod: 'PUT',
        pathParameters: { id: 'matrix-1' },
        body: JSON.stringify({
          horizontals: ['H1', 'H2']
        })
      });

      const result = await crudHandler.updateMatrix(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.verticals).toHaveLength(2);
      expect(body.data.horizontals).toHaveLength(2);
    });

    it('should update matrix with businessPlanId change', async () => {
      const existingMatrix: SolutionMatrix = {
        id: 'matrix-1',
        version: 1,
        name: 'Matrix',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[createCell(0, 0)]],
        status: 'draft' as any,
        businessPlanId: 'bp-1',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mocks.mockRepository.get.mockResolvedValue(existingMatrix);
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event = createEvent({
        httpMethod: 'PUT',
        pathParameters: { id: 'matrix-1' },
        body: JSON.stringify({
          businessPlanId: 'bp-2'
        })
      });

      const result = await crudHandler.updateMatrix(event, mockContext);

      expect(result.statusCode).toBe(200);
    });

    it('should handle errors when updating non-existent matrix', async () => {
      mocks.mockRepository.get.mockResolvedValue(null);

      const event = createEvent({
        httpMethod: 'PUT',
        pathParameters: { id: 'nonexistent' },
        body: JSON.stringify({
          name: 'Updated Name',
          verticals: ['V1'],
          horizontals: ['H1']
        })
      });

      await expect(crudHandler.updateMatrix(event, mockContext)).rejects.toThrow('Solution matrix with id nonexistent not found');
    });
  });

  describe('patchMatrix', () => {
    it('should patch businessPlanId', async () => {
      const existingMatrix: SolutionMatrix = {
        id: 'matrix-1',
        version: 1,
        name: 'Matrix 1',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[createCell(0, 0)]],
        status: 'draft' as any,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mocks.mockRepository.get.mockResolvedValue(existingMatrix);
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event = createEvent({
        httpMethod: 'PATCH',
        pathParameters: { id: 'matrix-1' },
        body: JSON.stringify({
          businessPlanId: 'bp-1'
        })
      });

      const result = await crudHandler.patchMatrix(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.businessPlanId).toBe('bp-1');
    });

    it('should handle null businessPlanId', async () => {
      const existingMatrix: SolutionMatrix = {
        id: 'matrix-1',
        version: 1,
        name: 'Matrix 1',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[createCell(0, 0)]],
        status: 'draft' as any,
        businessPlanId: 'bp-1',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mocks.mockRepository.get.mockResolvedValue(existingMatrix);
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event = createEvent({
        httpMethod: 'PATCH',
        pathParameters: { id: 'matrix-1' },
        body: JSON.stringify({
          businessPlanId: null
        })
      });

      const result = await crudHandler.patchMatrix(event, mockContext);

      expect(result.statusCode).toBe(200);
    });

    it('should validate businessPlanId type', async () => {
      const existingMatrix: SolutionMatrix = {
        id: 'matrix-1',
        version: 1,
        name: 'Matrix 1',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[createCell(0, 0)]],
        status: 'draft' as any,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mocks.mockRepository.get.mockResolvedValue(existingMatrix);

      const event = createEvent({
        httpMethod: 'PATCH',
        pathParameters: { id: 'matrix-1' },
        body: JSON.stringify({
          businessPlanId: 123
        })
      });

      await expect(crudHandler.patchMatrix(event, mockContext)).rejects.toThrow('businessPlanId must be a string or null');
    });

    it('should validate empty businessPlanId', async () => {
      const existingMatrix: SolutionMatrix = {
        id: 'matrix-1',
        version: 1,
        name: 'Matrix 1',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[createCell(0, 0)]],
        status: 'draft' as any,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mocks.mockRepository.get.mockResolvedValue(existingMatrix);

      const event = createEvent({
        httpMethod: 'PATCH',
        pathParameters: { id: 'matrix-1' },
        body: JSON.stringify({
          businessPlanId: ''
        })
      });

      await expect(crudHandler.patchMatrix(event, mockContext)).rejects.toThrow('businessPlanId cannot be empty string');
    });

    it('should handle errors when patching non-existent matrix', async () => {
      mocks.mockRepository.get.mockResolvedValue(null);

      const event = createEvent({
        httpMethod: 'PATCH',
        pathParameters: { id: 'nonexistent' },
        body: JSON.stringify({
          businessPlanId: 'bp-1'
        })
      });

      await expect(crudHandler.patchMatrix(event, mockContext)).rejects.toThrow('Solution matrix with id nonexistent not found');
    });
  });

  describe('deleteMatrix', () => {
    it('should delete a matrix', async () => {
      const existingMatrix: SolutionMatrix = {
        id: 'matrix-1',
        version: 1,
        name: 'Matrix 1',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[createCell(0, 0)]],
        status: 'draft' as any,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mocks.mockRepository.get.mockResolvedValue(existingMatrix);
      mocks.mockRepository.delete.mockResolvedValue(undefined);

      const event = createEvent({
        httpMethod: 'DELETE',
        pathParameters: { id: 'matrix-1' }
      });

      const result = await crudHandler.deleteMatrix(event, mockContext);

      expect(result.statusCode).toBe(204);
      expect(mocks.mockRepository.delete).toHaveBeenCalledWith('matrix-1');
    });

    it('should delete matrix with businessPlanId', async () => {
      const existingMatrix: SolutionMatrix = {
        id: 'matrix-1',
        version: 1,
        name: 'Matrix 1',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [[createCell(0, 0)]],
        status: 'draft' as any,
        businessPlanId: 'bp-1',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mocks.mockRepository.get.mockResolvedValue(existingMatrix);
      mocks.mockRepository.delete.mockResolvedValue(undefined);

      const event = createEvent({
        httpMethod: 'DELETE',
        pathParameters: { id: 'matrix-1' }
      });

      const result = await crudHandler.deleteMatrix(event, mockContext);

      expect(result.statusCode).toBe(204);
    });

    it('should handle errors when deleting non-existent matrix', async () => {
      mocks.mockRepository.get.mockResolvedValue(null);

      const event = createEvent({
        httpMethod: 'DELETE',
        pathParameters: { id: 'nonexistent' }
      });

      await expect(crudHandler.deleteMatrix(event, mockContext)).rejects.toThrow('Solution matrix with id nonexistent not found');
    });
  });

  describe('getMatrixByBusinessPlan', () => {
    it('should get matrix by business plan id', async () => {
      const mockMatrices: SolutionMatrix[] = [
        {
          id: 'matrix-1',
          version: 1,
          name: 'Matrix 1',
          verticals: ['V1'],
          horizontals: ['H1'],
          cells: [[createCell(0, 0)]],
          status: 'draft' as any,
          businessPlanId: 'bp-1',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'user1',
          updatedBy: 'user1'
        }
      ];

      mocks.mockRepository.queryByIndex.mockResolvedValue(mockMatrices);

      const event = createEvent({
        pathParameters: { businessPlanId: 'bp-1' }
      });

      const result = await crudHandler.getMatrixByBusinessPlan(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.id).toBe('matrix-1');
    });

    it('should return null when no matrix found for business plan', async () => {
      mocks.mockRepository.queryByIndex.mockResolvedValue([]);

      const event = createEvent({
        pathParameters: { businessPlanId: 'bp-nonexistent' }
      });

      const result = await crudHandler.getMatrixByBusinessPlan(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data).toBeNull();
    });
  });
});
