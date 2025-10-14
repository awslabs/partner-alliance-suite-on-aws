import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SolutionMatrix } from '../../../../src/shared/types/index';

// Mock du repository avec vi.hoisted
const mocks = vi.hoisted(() => ({
  mockRepository: {
    get: vi.fn(),
    put: vi.fn(),
    scan: vi.fn(),
    delete: vi.fn()
  }
}));

// Mock des variables d'environnement
process.env.SOLUTION_MATRIX_TABLE_NAME = 'test-solution-matrix-table';

vi.mock('../../../../src/shared/infrastructure/dynamodb-client', () => ({
  createRepository: vi.fn(() => mocks.mockRepository)
}));

// Import du handler après le mock
import { handler } from '../../../../src/domains/solution-matrix/handlers/voting-handler';

describe('Solution Matrix Voting Handler', () => {
  let mockContext: Context;
  let mockSolutionMatrix: SolutionMatrix;

  beforeEach(() => {
    vi.clearAllMocks();

    mockContext = {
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

    mockSolutionMatrix = {
      id: 'test-matrix-id',
      version: 1,
      name: 'Test Matrix',
      description: 'Test description',
      verticals: ['V1', 'V2'],
      horizontals: ['H1', 'H2', 'H3'],
      cells: [
        [
          { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
          { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
          { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }
        ],
        [
          { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
          { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
          { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }
        ]
      ],
      status: 'draft' as any,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      createdBy: 'test-user',
      updatedBy: 'test-user',
      voting: {
        verticalVotes: [0, 0],
        horizontalVotes: [0, 0, 0]
      }
    };
  });

  describe('OPTIONS', () => {
    it('should handle OPTIONS requests', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'OPTIONS',
        path: '/solution-matrix/test-id/vote/vertical/0',
        pathParameters: { id: 'test-id', index: '0' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(200);
    });
  });

  describe('POST /vote/vertical', () => {
    it('should vote for vertical successfully', async () => {
      mocks.mockRepository.get.mockResolvedValue(mockSolutionMatrix);
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/vertical/0',
        pathParameters: { id: 'test-id', index: '0' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(200);
      expect(mocks.mockRepository.get).toHaveBeenCalledWith('test-id');
      expect(mocks.mockRepository.put).toHaveBeenCalled();
    });
  });

  describe('POST /vote/horizontal', () => {
    it('should vote for horizontal successfully', async () => {
      mocks.mockRepository.get.mockResolvedValue(mockSolutionMatrix);
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/horizontal/1',
        pathParameters: { id: 'test-id', index: '1' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(200);
    });
  });

  describe('DELETE /votes', () => {
    it('should reset votes successfully', async () => {
      mocks.mockRepository.get.mockResolvedValue(mockSolutionMatrix);
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'DELETE',
        path: '/solution-matrix/test-id/votes',
        pathParameters: { id: 'test-id' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(200);
    });
  });
});
