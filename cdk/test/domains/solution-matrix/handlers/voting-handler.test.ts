import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { SolutionMatrix, VotingData, SolutionMatrixStatus } from '../../../../src/shared/types/index';

// Mock du repository DynamoDB
import { beforeEach, describe, expect, it, test, vi } from 'vitest';

const mockRepository = {
  get: vi.fn(),
  put: vi.fn(),
  scan: vi.fn(),
  delete: vi.fn()
};

vi.mock('../../../../src/shared/infrastructure/dynamodb-client', () => ({
  createRepository: vi.fn(() => mockRepository)
}));

// Mock des variables d'environnement
process.env.SOLUTION_MATRIX_TABLE_NAME = 'test-solution-matrix-table';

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
      verticals: ['Vertical 1', 'Vertical 2'],
      horizontals: ['Horizontal 1', 'Horizontal 2'],
      cells: [],
      status: 'published' as SolutionMatrixStatus,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      voting: {
        verticalVotes: [0, 0],
        horizontalVotes: [0, 0]
      }
    };
  });

  describe('Direct Lambda Test', () => {
    it('should handle direct lambda test event', async () => {
      const event = {} as APIGatewayProxyEvent;

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.message).toBe('Solution Matrix Voting Handler is running');
    });
  });

  describe('OPTIONS Request (CORS)', () => {
    it('should handle OPTIONS request for CORS', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'OPTIONS',
        path: '/solution-matrix/test-id/vote/vertical/0',
        pathParameters: { id: 'test-id', index: '0' }
      };

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(200);
      expect(result.headers).toHaveProperty('Access-Control-Allow-Origin');
      expect(result.headers).toHaveProperty('Access-Control-Allow-Methods');
    });
  });

  describe('POST /solution-matrix/{id}/vote/vertical/{index}', () => {
    it('should vote for vertical successfully', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/vertical/0',
        pathParameters: { id: 'test-id', index: '0' }
      };

      mockRepository.get.mockResolvedValue(mockSolutionMatrix);
      mockRepository.put.mockResolvedValue(undefined);

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(200);
      expect(mockRepository.get).toHaveBeenCalledWith('test-id');
      expect(mockRepository.put).toHaveBeenCalled();

      const body = JSON.parse(result.body);
      expect(body.data.voting.verticalVotes[0]).toBe(1);
    });

    it('should initialize voting if not present', async () => {
      const matrixWithoutVoting = { ...mockSolutionMatrix };
      delete matrixWithoutVoting.voting;

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/vertical/0',
        pathParameters: { id: 'test-id', index: '0' }
      };

      mockRepository.get.mockResolvedValue(matrixWithoutVoting);
      mockRepository.put.mockResolvedValue(undefined);

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.voting).toBeDefined();
      expect(body.data.voting.verticalVotes[0]).toBe(1);
    });

    it('should return error for invalid vertical index', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/vertical/invalid',
        pathParameters: { id: 'test-id', index: 'invalid' }
      };

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Invalid vertical index');
    });

    it('should return error for negative vertical index', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/vertical/-1',
        pathParameters: { id: 'test-id', index: '-1' }
      };

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Invalid vertical index');
    });

    it('should return error for out of bounds vertical index', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/vertical/5',
        pathParameters: { id: 'test-id', index: '5' }
      };

      mockRepository.get.mockResolvedValue(mockSolutionMatrix);

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('out of bounds');
    });

    it('should return error when matrix not found', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/nonexistent/vote/vertical/0',
        pathParameters: { id: 'nonexistent', index: '0' }
      };

      mockRepository.get.mockResolvedValue(null);

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('not found');
    });
  });

  describe('POST /solution-matrix/{id}/vote/horizontal/{index}', () => {
    it('should vote for horizontal successfully', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/horizontal/1',
        pathParameters: { id: 'test-id', index: '1' }
      };

      mockRepository.get.mockResolvedValue(mockSolutionMatrix);
      mockRepository.put.mockResolvedValue(undefined);

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(200);
      expect(mockRepository.get).toHaveBeenCalledWith('test-id');
      expect(mockRepository.put).toHaveBeenCalled();

      const body = JSON.parse(result.body);
      expect(body.data.voting.horizontalVotes[1]).toBe(1);
    });

    it('should return error for invalid horizontal index', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/horizontal/-1',
        pathParameters: { id: 'test-id', index: '-1' }
      };

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Invalid horizontal index');
    });

    it('should return error for out of bounds horizontal index', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/horizontal/10',
        pathParameters: { id: 'test-id', index: '10' }
      };

      mockRepository.get.mockResolvedValue(mockSolutionMatrix);

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('out of bounds');
    });

    it('should initialize voting for horizontal vote', async () => {
      const matrixWithoutVoting = { ...mockSolutionMatrix };
      delete matrixWithoutVoting.voting;

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/horizontal/0',
        pathParameters: { id: 'test-id', index: '0' }
      };

      mockRepository.get.mockResolvedValue(matrixWithoutVoting);
      mockRepository.put.mockResolvedValue(undefined);

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.voting).toBeDefined();
      expect(body.data.voting.horizontalVotes[0]).toBe(1);
    });
  });

  describe('DELETE /solution-matrix/{id}/votes', () => {
    it('should reset votes successfully', async () => {
      const matrixWithVotes = {
        ...mockSolutionMatrix,
        voting: {
          verticalVotes: [5, 3],
          horizontalVotes: [2, 7]
        }
      };

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'DELETE',
        path: '/solution-matrix/test-id/votes',
        pathParameters: { id: 'test-id' }
      };

      mockRepository.get.mockResolvedValue(matrixWithVotes);
      mockRepository.put.mockResolvedValue(undefined);

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(200);
      expect(mockRepository.get).toHaveBeenCalledWith('test-id');
      expect(mockRepository.put).toHaveBeenCalled();

      const body = JSON.parse(result.body);
      expect(body.data.voting.verticalVotes).toEqual([0, 0]);
      expect(body.data.voting.horizontalVotes).toEqual([0, 0]);
    });

    it('should return error when matrix not found for reset', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'DELETE',
        path: '/solution-matrix/nonexistent/votes',
        pathParameters: { id: 'nonexistent' }
      };

      mockRepository.get.mockResolvedValue(null);

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('not found');
    });

    it('should handle matrix without existing voting data', async () => {
      const matrixWithoutVoting = { ...mockSolutionMatrix };
      delete matrixWithoutVoting.voting;

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'DELETE',
        path: '/solution-matrix/test-id/votes',
        pathParameters: { id: 'test-id' }
      };

      mockRepository.get.mockResolvedValue(matrixWithoutVoting);
      mockRepository.put.mockResolvedValue(undefined);

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.voting.verticalVotes).toEqual([0, 0]);
      expect(body.data.voting.horizontalVotes).toEqual([0, 0]);
    });
  });

  describe('Method Not Allowed', () => {
    it('should return method not allowed for GET requests', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'GET',
        path: '/solution-matrix/test-id/vote/vertical/0',
        pathParameters: { id: 'test-id', index: '0' }
      };

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(405);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Method GET not allowed');
    });

    it('should return method not allowed for PUT requests', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'PUT',
        path: '/solution-matrix/test-id/vote/vertical/0',
        pathParameters: { id: 'test-id', index: '0' }
      };

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(405);
    });

    it('should return method not allowed for unsupported POST paths', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/unknown-path',
        pathParameters: { id: 'test-id' }
      };

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(405);
    });
  });

  describe('Data Sanitization', () => {
    it('should sanitize data before storing in DynamoDB', async () => {
      const matrixWithEmptyStrings = {
        ...mockSolutionMatrix,
        name: '',
        description: '   ',
        extraField: null
      };

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/vertical/0',
        pathParameters: { id: 'test-id', index: '0' }
      };

      mockRepository.get.mockResolvedValue(matrixWithEmptyStrings);
      mockRepository.put.mockResolvedValue(undefined);

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(200);
      expect(mockRepository.put).toHaveBeenCalled();

      // Vérifier que les données ont été nettoyées
      const putCall = mockRepository.put.mock.calls[0][0];
      expect(putCall.name).toBeUndefined(); // Chaîne vide supprimée
      expect(putCall.extraField).toBeUndefined(); // Null supprimé
    });

    it('should preserve valid data during sanitization', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/vertical/0',
        pathParameters: { id: 'test-id', index: '0' }
      };

      mockRepository.get.mockResolvedValue(mockSolutionMatrix);
      mockRepository.put.mockResolvedValue(undefined);

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(200);
      expect(mockRepository.put).toHaveBeenCalled();

      // Vérifier que les données valides sont préservées
      const putCall = mockRepository.put.mock.calls[0][0];
      expect(putCall.id).toBe('test-matrix-id');
      expect(putCall.name).toBe('Test Matrix');
      expect(putCall.verticals).toEqual(['Vertical 1', 'Vertical 2']);
      expect(putCall.horizontals).toEqual(['Horizontal 1', 'Horizontal 2']);
    });
  });

  describe('Error Handling', () => {
    it('should handle repository errors during get', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/vertical/0',
        pathParameters: { id: 'test-id', index: '0' }
      };

      mockRepository.get.mockRejectedValue(new Error('Database connection failed'));

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('An unexpected error occurred');
    });

    it('should handle repository errors during put', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/vertical/0',
        pathParameters: { id: 'test-id', index: '0' }
      };

      mockRepository.get.mockResolvedValue(mockSolutionMatrix);
      mockRepository.put.mockRejectedValue(new Error('Write operation failed'));

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('An unexpected error occurred');
    });

    it('should handle missing path parameters', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix//vote/vertical/0',
        pathParameters: null
      };

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Missing required path parameter');
    });
  });

  describe('Concurrent Voting', () => {
    it('should handle concurrent votes correctly', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/vertical/0',
        pathParameters: { id: 'test-id', index: '0' }
      };

      mockRepository.get.mockResolvedValue(mockSolutionMatrix);
      mockRepository.put.mockResolvedValue(undefined);

      // Simulate concurrent requests
      const promises = [
        handler(event as APIGatewayProxyEvent, mockContext),
        handler(event as APIGatewayProxyEvent, mockContext),
        handler(event as APIGatewayProxyEvent, mockContext)
      ];

      const results = await Promise.all(promises);

      results.forEach(result => {
        expect(result.statusCode).toBe(200);
      });

      expect(mockRepository.get).toHaveBeenCalledTimes(3);
      expect(mockRepository.put).toHaveBeenCalledTimes(3);
    });
  });

  describe('Vote Increment Logic', () => {
    it('should increment existing votes correctly', async () => {
      const matrixWithExistingVotes = {
        ...mockSolutionMatrix,
        voting: {
          verticalVotes: [3, 5],
          horizontalVotes: [2, 1]
        }
      };

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/vertical/0',
        pathParameters: { id: 'test-id', index: '0' }
      };

      mockRepository.get.mockResolvedValue(matrixWithExistingVotes);
      mockRepository.put.mockResolvedValue(undefined);

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.voting.verticalVotes[0]).toBe(4); // 3 + 1
      expect(body.data.voting.verticalVotes[1]).toBe(5); // Unchanged
      expect(body.data.voting.horizontalVotes).toEqual([2, 1]); // Unchanged
    });

    it('should handle undefined vote counts', async () => {
      const matrixWithUndefinedVotes = {
        ...mockSolutionMatrix,
        voting: {
          verticalVotes: [undefined, 2],
          horizontalVotes: [1, undefined]
        }
      };

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/vertical/0',
        pathParameters: { id: 'test-id', index: '0' }
      };

      mockRepository.get.mockResolvedValue(matrixWithUndefinedVotes);
      mockRepository.put.mockResolvedValue(undefined);

      const result = await handler(event as APIGatewayProxyEvent, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.voting.verticalVotes[0]).toBe(1); // undefined + 1 = 1
    });
  });
});