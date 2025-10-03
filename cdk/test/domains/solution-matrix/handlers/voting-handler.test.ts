import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { handler } from '../../../../src/domains/solution-matrix/handlers/voting-handler';
import { createRepository } from '../../../../src/shared/infrastructure/dynamodb-client';
import { SolutionMatrix } from '../../../../src/shared/types/index';
import { it } from 'node:test';
import { it } from 'node:test';
import { describe } from 'node:test';
import { it } from 'node:test';
import { it } from 'node:test';
import { describe } from 'node:test';
import { it } from 'node:test';
import { it } from 'node:test';
import { it } from 'node:test';
import { describe } from 'node:test';
import { it } from 'node:test';
import { it } from 'node:test';
import { it } from 'node:test';
import { it } from 'node:test';
import { it } from 'node:test';
import { describe } from 'node:test';
import { it } from 'node:test';
import { describe } from 'node:test';
import { it } from 'node:test';
import { describe } from 'node:test';
import { beforeEach } from 'node:test';
import { describe } from 'node:test';

// Mock du repository
jest.mock('../../../../src/shared/infrastructure/dynamodb-client');
const mockRepository = {
  get: jest.fn(),
  put: jest.fn(),
  delete: jest.fn(),
  scan: jest.fn(),
  query: jest.fn()
};

(createRepository as jest.Mock).mockReturnValue(mockRepository);

// Mock des variables d'environnement
process.env.SOLUTION_MATRIX_TABLE_NAME = 'test-solution-matrix-table';

describe('Solution Matrix Voting Handler', () => {
  let mockContext: Context;
  let mockMatrix: SolutionMatrix;

  const createMockEvent = (
    httpMethod: string,
    pathParameters: any = null,
    path: string = ''
  ): APIGatewayProxyEvent => ({
    httpMethod,
    pathParameters,
    path,
    body: null,
    headers: {},
    multiValueHeaders: {},
    queryStringParameters: null,
    multiValueQueryStringParameters: null,
    resource: '',
    requestContext: {} as any,
    stageVariables: null,
    isBase64Encoded: false
  });

  beforeEach(() => {
    jest.clearAllMocks();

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
      done: jest.fn(),
      fail: jest.fn(),
      succeed: jest.fn()
    };

    mockMatrix = {
      id: 'test-matrix-id',
      name: 'Test Matrix',
      version: 1,
      verticals: ['Vertical 1', 'Vertical 2'],
      horizontals: ['Horizontal 1', 'Horizontal 2'],
      cells: [
        [
          {
            verticalIndex: 0,
            horizontalIndex: 0,
            content: {
              customText: 'Element 1-1',
              linkedReferences: [],
              linkedOfferings: [],
              lastUpdated: '2024-01-01T00:00:00.000Z',
              updatedBy: 'test-user'
            }
          },
          {
            verticalIndex: 1,
            horizontalIndex: 0,
            content: {
              customText: 'Element 1-2',
              linkedReferences: [],
              linkedOfferings: [],
              lastUpdated: '2024-01-01T00:00:00.000Z',
              updatedBy: 'test-user'
            }
          }
        ],
        [
          {
            verticalIndex: 0,
            horizontalIndex: 1,
            content: {
              customText: 'Element 2-1',
              linkedReferences: [],
              linkedOfferings: [],
              lastUpdated: '2024-01-01T00:00:00.000Z',
              updatedBy: 'test-user'
            }
          },
          {
            verticalIndex: 1,
            horizontalIndex: 1,
            content: {
              customText: 'Element 2-2',
              linkedReferences: [],
              linkedOfferings: [],
              lastUpdated: '2024-01-01T00:00:00.000Z',
              updatedBy: 'test-user'
            }
          }
        ]
      ],
      status: 'draft' as any,
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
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
      expect(body.message).toBe('Solution Matrix Voting Handler is running');
    });
  });

  describe('OPTIONS Request (CORS)', () => {
    it('should handle OPTIONS request for CORS', async () => {
      const event = createMockEvent('OPTIONS', null, '/solution-matrix/test-id/vote/vertical/0');

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(result.headers).toHaveProperty('Access-Control-Allow-Origin');
      expect(result.headers).toHaveProperty('Access-Control-Allow-Methods');
    });
  });

  describe('Vote for Vertical', () => {
    it('should vote for vertical successfully', async () => {
      const event = createMockEvent('POST', { id: 'test-matrix-id', index: '0' }, '/solution-matrix/test-matrix-id/vote/vertical/0');

      mockRepository.get.mockResolvedValue(mockMatrix);
      mockRepository.put.mockResolvedValue(undefined);

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(mockRepository.get).toHaveBeenCalledWith('test-matrix-id');
      expect(mockRepository.put).toHaveBeenCalled();

      const savedMatrix = mockRepository.put.mock.calls[0][0];
      expect(savedMatrix.voting.verticalVotes[0]).toBe(1);
    });

    it('should initialize voting if not present', async () => {
      const matrixWithoutVoting = { ...mockMatrix };
      delete matrixWithoutVoting.voting;

      const event = createMockEvent('POST', { id: 'test-matrix-id', index: '1' }, '/solution-matrix/test-matrix-id/vote/vertical/1');

      mockRepository.get.mockResolvedValue(matrixWithoutVoting);
      mockRepository.put.mockResolvedValue(undefined);

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);

      const savedMatrix = mockRepository.put.mock.calls[0][0];
      expect(savedMatrix.voting).toBeDefined();
      expect(savedMatrix.voting.verticalVotes[1]).toBe(1);
      expect(savedMatrix.voting.horizontalVotes).toEqual([0, 0]);
    });

    it('should return error for invalid vertical index', async () => {
      const event = createMockEvent('POST', { id: 'test-matrix-id', index: 'invalid' }, '/solution-matrix/test-matrix-id/vote/vertical/invalid');

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error).toBe('Invalid vertical index');
    });

    it('should return error for out of bounds vertical index', async () => {
      const event = createMockEvent('POST', { id: 'test-matrix-id', index: '5' }, '/solution-matrix/test-matrix-id/vote/vertical/5');

      mockRepository.get.mockResolvedValue(mockMatrix);

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error).toBe('Vertical index 5 is out of bounds');
    });

    it('should return error when matrix not found', async () => {
      const event = createMockEvent('POST', { id: 'non-existent-id', index: '0' }, '/solution-matrix/non-existent-id/vote/vertical/0');

      mockRepository.get.mockResolvedValue(null);

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error).toBe('Solution matrix with id non-existent-id not found');
    });
  });

  describe('Vote for Horizontal', () => {
    it('should vote for horizontal successfully', async () => {
      const event = createMockEvent('POST', { id: 'test-matrix-id', index: '1' }, '/solution-matrix/test-matrix-id/vote/horizontal/1');

      mockRepository.get.mockResolvedValue(mockMatrix);
      mockRepository.put.mockResolvedValue(undefined);

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(mockRepository.get).toHaveBeenCalledWith('test-matrix-id');
      expect(mockRepository.put).toHaveBeenCalled();

      const savedMatrix = mockRepository.put.mock.calls[0][0];
      expect(savedMatrix.voting.horizontalVotes[1]).toBe(1);
    });

    it('should return error for invalid horizontal index', async () => {
      const event = createMockEvent('POST', { id: 'test-matrix-id', index: '-1' }, '/solution-matrix/test-matrix-id/vote/horizontal/-1');

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error).toBe('Invalid horizontal index');
    });

    it('should return error for out of bounds horizontal index', async () => {
      const event = createMockEvent('POST', { id: 'test-matrix-id', index: '10' }, '/solution-matrix/test-matrix-id/vote/horizontal/10');

      mockRepository.get.mockResolvedValue(mockMatrix);

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error).toBe('Horizontal index 10 is out of bounds');
    });
  });

  describe('Reset Votes', () => {
    it('should reset all votes successfully', async () => {
      const matrixWithVotes = {
        ...mockMatrix,
        voting: {
          verticalVotes: [5, 3],
          horizontalVotes: [2, 7]
        }
      };

      const event = createMockEvent('DELETE', { id: 'test-matrix-id' }, '/solution-matrix/test-matrix-id/votes');

      mockRepository.get.mockResolvedValue(matrixWithVotes);
      mockRepository.put.mockResolvedValue(undefined);

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(mockRepository.get).toHaveBeenCalledWith('test-matrix-id');
      expect(mockRepository.put).toHaveBeenCalled();

      const savedMatrix = mockRepository.put.mock.calls[0][0];
      expect(savedMatrix.voting.verticalVotes).toEqual([0, 0]);
      expect(savedMatrix.voting.horizontalVotes).toEqual([0, 0]);
    });

    it('should return error when matrix not found for reset', async () => {
      const event = createMockEvent('DELETE', { id: 'non-existent-id' }, '/solution-matrix/non-existent-id/votes');

      mockRepository.get.mockResolvedValue(null);

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error).toBe('Solution matrix with id non-existent-id not found');
    });
  });

  describe('Method Not Allowed', () => {
    it('should return method not allowed for unsupported methods', async () => {
      const event = createMockEvent('GET', { id: 'test-matrix-id' }, '/solution-matrix/test-matrix-id/vote/vertical/0');

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
      const body = JSON.parse(result.body);
      expect(body.error).toBe('Method GET not allowed');
    });

    it('should return method not allowed for unsupported POST paths', async () => {
      const event = createMockEvent('POST', { id: 'test-matrix-id' }, '/solution-matrix/test-matrix-id/unsupported');

      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
      const body = JSON.parse(result.body);
      expect(body.error).toBe('Method POST not allowed');
    });
  });
});