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

  describe('Error handling - POST /vote/vertical', () => {
    it('should return 400 for invalid vertical index (NaN)', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/vertical/invalid',
        pathParameters: { id: 'test-id', index: 'invalid' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.code).toBe('VALIDATION_ERROR');
      expect(body.error.message).toContain('Invalid vertical index');
    });

    it('should return 400 for negative vertical index', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/vertical/-1',
        pathParameters: { id: 'test-id', index: '-1' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should return 500 when matrix not found', async () => {
      mocks.mockRepository.get.mockResolvedValue(null);

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/nonexistent/vote/vertical/0',
        pathParameters: { id: 'nonexistent', index: '0' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error.code).toBe('NOT_FOUND');
    });

    it('should return 400 for out of bounds vertical index', async () => {
      mocks.mockRepository.get.mockResolvedValue(mockSolutionMatrix);

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/vertical/10',
        pathParameters: { id: 'test-id', index: '10' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.code).toBe('VALIDATION_ERROR');
      expect(body.error.message).toContain('out of bounds');
    });

    it('should initialize voting data if not present', async () => {
      const matrixWithoutVoting = { ...mockSolutionMatrix };
      delete matrixWithoutVoting.voting;

      mocks.mockRepository.get.mockResolvedValue(matrixWithoutVoting);
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/vertical/0',
        pathParameters: { id: 'test-id', index: '0' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(200);
      expect(mocks.mockRepository.put).toHaveBeenCalled();
      
      const savedMatrix = mocks.mockRepository.put.mock.calls[0][0];
      expect(savedMatrix.voting).toBeDefined();
      expect(savedMatrix.voting.verticalVotes).toBeDefined();
      expect(savedMatrix.voting.horizontalVotes).toBeDefined();
    });

    it('should increment existing vote count', async () => {
      const matrixWithVotes = {
        ...mockSolutionMatrix,
        voting: {
          verticalVotes: [5, 3],
          horizontalVotes: [2, 1, 4]
        }
      };

      mocks.mockRepository.get.mockResolvedValue(matrixWithVotes);
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/vertical/0',
        pathParameters: { id: 'test-id', index: '0' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.voting.verticalVotes[0]).toBe(6);
    });
  });

  describe('Error handling - POST /vote/horizontal', () => {
    it('should return 400 for invalid horizontal index (NaN)', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/horizontal/invalid',
        pathParameters: { id: 'test-id', index: 'invalid' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.code).toBe('VALIDATION_ERROR');
      expect(body.error.message).toContain('Invalid horizontal index');
    });

    it('should return 400 for negative horizontal index', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/horizontal/-1',
        pathParameters: { id: 'test-id', index: '-1' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(400);
    });

    it('should return 500 when matrix not found', async () => {
      mocks.mockRepository.get.mockResolvedValue(null);

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/nonexistent/vote/horizontal/0',
        pathParameters: { id: 'nonexistent', index: '0' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(500);
    });

    it('should return 400 for out of bounds horizontal index', async () => {
      mocks.mockRepository.get.mockResolvedValue(mockSolutionMatrix);

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/horizontal/10',
        pathParameters: { id: 'test-id', index: '10' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('out of bounds');
    });

    it('should initialize voting data if not present', async () => {
      const matrixWithoutVoting = { ...mockSolutionMatrix };
      delete matrixWithoutVoting.voting;

      mocks.mockRepository.get.mockResolvedValue(matrixWithoutVoting);
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/horizontal/1',
        pathParameters: { id: 'test-id', index: '1' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(200);
      const savedMatrix = mocks.mockRepository.put.mock.calls[0][0];
      expect(savedMatrix.voting).toBeDefined();
    });

    it('should increment existing horizontal vote count', async () => {
      const matrixWithVotes = {
        ...mockSolutionMatrix,
        voting: {
          verticalVotes: [5, 3],
          horizontalVotes: [2, 1, 4]
        }
      };

      mocks.mockRepository.get.mockResolvedValue(matrixWithVotes);
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/horizontal/1',
        pathParameters: { id: 'test-id', index: '1' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.voting.horizontalVotes[1]).toBe(2);
    });
  });

  describe('Error handling - DELETE /votes', () => {
    it('should return 500 when matrix not found', async () => {
      mocks.mockRepository.get.mockResolvedValue(null);

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'DELETE',
        path: '/solution-matrix/nonexistent/votes',
        pathParameters: { id: 'nonexistent' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error.code).toBe('NOT_FOUND');
    });

    it('should reset all votes to zero', async () => {
      const matrixWithVotes = {
        ...mockSolutionMatrix,
        voting: {
          verticalVotes: [5, 3],
          horizontalVotes: [2, 1, 4]
        }
      };

      mocks.mockRepository.get.mockResolvedValue(matrixWithVotes);
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'DELETE',
        path: '/solution-matrix/test-id/votes',
        pathParameters: { id: 'test-id' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(200);
      const savedMatrix = mocks.mockRepository.put.mock.calls[0][0];
      expect(savedMatrix.voting.verticalVotes.every((v: number) => v === 0)).toBe(true);
      expect(savedMatrix.voting.horizontalVotes.every((v: number) => v === 0)).toBe(true);
    });

    it('should handle matrix without voting data', async () => {
      const matrixWithoutVoting = { ...mockSolutionMatrix };
      delete matrixWithoutVoting.voting;

      mocks.mockRepository.get.mockResolvedValue(matrixWithoutVoting);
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

  describe('Unsupported methods', () => {
    it('should return 405 for GET method', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'GET',
        path: '/solution-matrix/test-id/vote/vertical/0',
        pathParameters: { id: 'test-id', index: '0' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(405);
    });

    it('should return 405 for PUT method', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'PUT',
        path: '/solution-matrix/test-id/votes',
        pathParameters: { id: 'test-id' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(405);
    });

    it('should return 405 for PATCH method', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'PATCH',
        path: '/solution-matrix/test-id/votes',
        pathParameters: { id: 'test-id' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(405);
    });
  });

  describe('Database errors', () => {
    it('should handle repository.get errors', async () => {
      mocks.mockRepository.get.mockRejectedValue(new Error('Database connection failed'));

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/vertical/0',
        pathParameters: { id: 'test-id', index: '0' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(500);
    });

    it('should handle repository.put errors', async () => {
      mocks.mockRepository.get.mockResolvedValue(mockSolutionMatrix);
      mocks.mockRepository.put.mockRejectedValue(new Error('Failed to save'));

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/vertical/0',
        pathParameters: { id: 'test-id', index: '0' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(500);
    });
  });

  describe('Data sanitization', () => {
    it('should sanitize data before saving', async () => {
      const matrixWithEmptyStrings = {
        ...mockSolutionMatrix,
        cells: [
          [
            { customTexts: ['', 'valid text', '  '], linkedReferences: [], linkedOfferings: [], isEmpty: false },
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }
          ],
          [
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }
          ]
        ]
      };

      mocks.mockRepository.get.mockResolvedValue(matrixWithEmptyStrings);
      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/vertical/0',
        pathParameters: { id: 'test-id', index: '0' }
      } as any;

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(200);
      expect(mocks.mockRepository.put).toHaveBeenCalled();
    });
  });

  // Coverage Placeholders supprimés - voir COVERAGE-IMPROVEMENTS-2025-10-20.md
});
