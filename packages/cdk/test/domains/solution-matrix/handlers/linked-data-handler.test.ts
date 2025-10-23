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
import * as linkedDataHandler from '../../../../src/domains/solution-matrix/handlers/linked-data-handler';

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
    path: '/solution-matrix/matrix-1/linked-data',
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

describe('Linked Data Handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.SOLUTION_MATRIX_TABLE_NAME = 'test-table';
    process.env.CUSTOMER_REFERENCES_TABLE_NAME = 'test-customer-references-table';
    process.env.PACKAGED_OFFERINGS_TABLE_NAME = 'test-packaged-offerings-table';
  });

  describe('getLinkedData', () => {
    it('should get linked data for a matrix', async () => {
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
                linkedReferences: ['ref-1'],
                linkedOfferings: ['offer-1'],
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
      mocks.mockRepository.scan.mockResolvedValue({ items: [] });

      const event = createEvent({
        pathParameters: { id: 'matrix-1' }
      });

      const result = await linkedDataHandler.getLinkedData(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(mocks.mockRepository.get).toHaveBeenCalledWith('matrix-1');
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
    });

    it('should get linked data with multiple cells', async () => {
      const mockMatrix: SolutionMatrix = {
        id: 'matrix-1',
        version: 1,
        name: 'Test Matrix',
        verticals: ['V1', 'V2'],
        horizontals: ['H1', 'H2'],
        cells: [
          [
            {
              content: {
                linkedReferences: ['ref-1', 'ref-2'],
                linkedOfferings: ['offer-1'],
                lastUpdated: '2024-01-01T00:00:00Z',
                updatedBy: 'user1'
              }
            } as any,
            {
              content: {
                linkedReferences: ['ref-3'],
                linkedOfferings: ['offer-2', 'offer-3'],
                lastUpdated: '2024-01-01T00:00:00Z',
                updatedBy: 'user1'
              }
            } as any
          ],
          [
            {
              content: {
                linkedReferences: [],
                linkedOfferings: [],
                lastUpdated: '2024-01-01T00:00:00Z',
                updatedBy: 'user1'
              }
            } as any,
            {
              content: {
                linkedReferences: ['ref-1'],
                linkedOfferings: ['offer-1'],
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
      mocks.mockRepository.scan.mockResolvedValue({ items: [] });

      const event = createEvent({
        pathParameters: { id: 'matrix-1' }
      });

      const result = await linkedDataHandler.getLinkedData(event, mockContext);

      expect(result.statusCode).toBe(200);
    });

    it('should handle errors when matrix not found', async () => {
      mocks.mockRepository.get.mockResolvedValue(null);

      const event = createEvent({
        pathParameters: { id: 'nonexistent' }
      });

      await expect(linkedDataHandler.getLinkedData(event, mockContext)).rejects.toThrow('Solution matrix with id nonexistent not found');
    });
  });

  describe('validateLinks', () => {
    it('should validate links successfully', async () => {
      mocks.mockRepository.scan.mockResolvedValue({ items: [] });

      const event = createEvent({
        httpMethod: 'POST',
        pathParameters: { id: 'matrix-1' },
        body: JSON.stringify({
          links: ['ref-1', 'offer-1']
        })
      });

      const result = await linkedDataHandler.validateLinks(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
    });

    it('should validate empty links array', async () => {
      mocks.mockRepository.scan.mockResolvedValue({ items: [] });

      const event = createEvent({
        httpMethod: 'POST',
        pathParameters: { id: 'matrix-1' },
        body: JSON.stringify({
          links: []
        })
      });

      const result = await linkedDataHandler.validateLinks(event, mockContext);

      expect(result.statusCode).toBe(200);
    });

    it('should validate multiple links', async () => {
      mocks.mockRepository.scan.mockResolvedValue({ items: [] });

      const event = createEvent({
        httpMethod: 'POST',
        pathParameters: { id: 'matrix-1' },
        body: JSON.stringify({
          links: ['ref-1', 'ref-2', 'offer-1', 'offer-2', 'offer-3']
        })
      });

      const result = await linkedDataHandler.validateLinks(event, mockContext);

      expect(result.statusCode).toBe(200);
    });
  });
});
