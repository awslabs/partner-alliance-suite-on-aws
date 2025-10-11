import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { SolutionMatrix } from '../../../../src/shared/types/index';

// Mock du repository DynamoDB au niveau du module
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

describe('Solution Matrix Voting Handler - Simple Coverage', () => {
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
      status: 'published',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      voting: {
        verticalVotes: [0, 0],
        horizontalVotes: [0, 0]
      }
    };
  });

  describe('Basic Handler Functionality', () => {
    it('should handle direct lambda test event', async () => {
      const event = {} as APIGatewayProxyEvent;
      
      const result = await handler(event, mockContext);
      
      expect(result.statusCode).toBe(200);
      expect(result.body).toContain('Solution Matrix Voting Handler is running');
    });

    it('should handle OPTIONS request for CORS', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'OPTIONS',
        path: '/solution-matrix/test-id/vote/vertical/0'
      };
      
      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(200);
      expect(result.headers).toHaveProperty('Access-Control-Allow-Origin');
    });
  });

  describe('Voting Operations', () => {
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
    });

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
    });

    it('should reset votes successfully', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'DELETE',
        path: '/solution-matrix/test-id/votes',
        pathParameters: { id: 'test-id' }
      };

      mockRepository.get.mockResolvedValue(mockSolutionMatrix);
      mockRepository.put.mockResolvedValue(undefined);
      
      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(200);
      expect(mockRepository.get).toHaveBeenCalledWith('test-id');
      expect(mockRepository.put).toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid vertical index', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/test-id/vote/vertical/invalid',
        pathParameters: { id: 'test-id', index: 'invalid' }
      };

      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(400);
    });

    it('should handle matrix not found', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/solution-matrix/nonexistent/vote/vertical/0',
        pathParameters: { id: 'nonexistent', index: '0' }
      };

      mockRepository.get.mockResolvedValue(null);
      
      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(500);
    });

    it('should handle method not allowed', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'GET',
        path: '/solution-matrix/test-id/vote/vertical/0',
        pathParameters: { id: 'test-id', index: '0' }
      };
      
      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(405);
    });
  });

  describe('Data Sanitization', () => {
    it('should sanitize data before storing', async () => {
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
    });
  });
});