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
import * as cellHandler from '../../../../src/domains/solution-matrix/handlers/cell-handler';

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
    httpMethod: 'PUT',
    path: '/solution-matrix/matrix-1/cell/0/0',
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

describe('Cell Handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.SOLUTION_MATRIX_TABLE_NAME = 'test-table';
  });

  describe('updateCell', () => {
    it('should update a cell successfully', async () => {
      const mockMatrix: SolutionMatrix = {
        id: 'matrix-1',
        version: 1,
        name: 'Test Matrix',
        verticals: ['V1', 'V2'],
        horizontals: ['H1', 'H2'],
        cells: [
          [createCell(0, 0, 'old-user'), createCell(0, 1, 'old-user')],
          [createCell(1, 0, 'old-user'), createCell(1, 1, 'old-user')]
        ],
        status: 'draft' as any,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mocks.mockRepository.get.mockResolvedValue(mockMatrix);
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event = createEvent({
        pathParameters: { id: 'matrix-1', vertical: '0', horizontal: '0' },
        body: JSON.stringify({
          linkedReferences: ['ref-1'],
          linkedOfferings: ['offer-1']
        })
      });

      const result = await cellHandler.updateCell(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(mocks.mockRepository.put).toHaveBeenCalled();
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
    });

    it('should update cell with only references', async () => {
      const mockMatrix: SolutionMatrix = {
        id: 'matrix-1',
        version: 1,
        name: 'Test Matrix',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [
          [
            {
              content: {
                linkedReferences: [],
                linkedOfferings: [],
                lastUpdated: '2024-01-01T00:00:00Z',
                updatedBy: 'user1'
              }
            } as any
          ]
        ],
        status: 'draft' as any,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mocks.mockRepository.get.mockResolvedValue(mockMatrix);
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event = createEvent({
        pathParameters: { id: 'matrix-1', vertical: '0', horizontal: '0' },
        body: JSON.stringify({
          linkedReferences: ['ref-1', 'ref-2']
        })
      });

      const result = await cellHandler.updateCell(event, mockContext);

      expect(result.statusCode).toBe(200);
    });

    it('should update cell with only offerings', async () => {
      const mockMatrix: SolutionMatrix = {
        id: 'matrix-1',
        version: 1,
        name: 'Test Matrix',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [
          [
            {
              content: {
                linkedReferences: [],
                linkedOfferings: [],
                lastUpdated: '2024-01-01T00:00:00Z',
                updatedBy: 'user1'
              }
            } as any
          ]
        ],
        status: 'draft' as any,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mocks.mockRepository.get.mockResolvedValue(mockMatrix);
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event = createEvent({
        pathParameters: { id: 'matrix-1', vertical: '0', horizontal: '0' },
        body: JSON.stringify({
          linkedOfferings: ['offer-1', 'offer-2', 'offer-3']
        })
      });

      const result = await cellHandler.updateCell(event, mockContext);

      expect(result.statusCode).toBe(200);
    });

    it('should update different cell positions', async () => {
      const mockMatrix: SolutionMatrix = {
        id: 'matrix-1',
        version: 1,
        name: 'Test Matrix',
        verticals: ['V1', 'V2', 'V3'],
        horizontals: ['H1', 'H2', 'H3'],
        cells: [
          [
            createCell(0, 0),
            createCell(0, 0),
            createCell(0, 0)
          ],
          [
            createCell(0, 0),
            createCell(0, 0),
            createCell(0, 0)
          ],
          [
            createCell(0, 0),
            createCell(0, 0),
            createCell(0, 0)
          ]
        ],
        status: 'draft' as any,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mocks.mockRepository.get.mockResolvedValue(mockMatrix);
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event = createEvent({
        pathParameters: { id: 'matrix-1', vertical: '2', horizontal: '1' },
        body: JSON.stringify({
          linkedReferences: ['ref-1']
        })
      });

      const result = await cellHandler.updateCell(event, mockContext);

      expect(result.statusCode).toBe(200);
    });

    it('should handle errors when matrix not found', async () => {
      mocks.mockRepository.get.mockResolvedValue(null);

      const event = createEvent({
        pathParameters: { id: 'nonexistent', vertical: '0', horizontal: '0' },
        body: JSON.stringify({
          linkedReferences: []
        })
      });

      await expect(cellHandler.updateCell(event, mockContext)).rejects.toThrow('Solution matrix with id nonexistent not found');
    });

    it('should handle validation errors for invalid indices', async () => {
      const mockMatrix: SolutionMatrix = {
        id: 'matrix-1',
        version: 1,
        name: 'Test Matrix',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [
          [
            {
              content: {
                linkedReferences: [],
                linkedOfferings: [],
                lastUpdated: '2024-01-01T00:00:00Z',
                updatedBy: 'user1'
              }
            } as any
          ]
        ],
        status: 'draft' as any,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mocks.mockRepository.get.mockResolvedValue(mockMatrix);

      const event = createEvent({
        pathParameters: { id: 'matrix-1', vertical: '5', horizontal: '5' },
        body: JSON.stringify({
          linkedReferences: []
        })
      });

      await expect(cellHandler.updateCell(event, mockContext)).rejects.toThrow();
    });

    it('should handle validation errors for negative indices', async () => {
      const mockMatrix: SolutionMatrix = {
        id: 'matrix-1',
        version: 1,
        name: 'Test Matrix',
        verticals: ['V1'],
        horizontals: ['H1'],
        cells: [
          [
            {
              content: {
                linkedReferences: [],
                linkedOfferings: [],
                lastUpdated: '2024-01-01T00:00:00Z',
                updatedBy: 'user1'
              }
            } as any
          ]
        ],
        status: 'draft' as any,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'user1',
        updatedBy: 'user1'
      };

      mocks.mockRepository.get.mockResolvedValue(mockMatrix);

      const event = createEvent({
        pathParameters: { id: 'matrix-1', vertical: '-1', horizontal: '0' },
        body: JSON.stringify({
          linkedReferences: []
        })
      });

      await expect(cellHandler.updateCell(event, mockContext)).rejects.toThrow();
    });
  });
});
