import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock du repository avec vi.hoisted
const mocks = vi.hoisted(() => ({
  mockRepository: {
    get: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    scan: vi.fn(),
    queryByIndex: vi.fn()
  }
}));

// Mock des modules AWS
vi.mock('@aws-sdk/client-dynamodb');
vi.mock('@aws-sdk/lib-dynamodb');

vi.mock('../../../src/shared/infrastructure/dynamodb-client', () => ({
  createRepository: vi.fn(() => mocks.mockRepository),
  dynamoDbClient: {
    send: vi.fn()
  }
}));

// Mock des handlers d'export
vi.mock('../../../src/domains/solution-matrix/handlers/export-handler', () => ({
  exportHandler: vi.fn(),
  exportOptionsHandler: vi.fn()
}));

// Import du handler après les mocks
import { handler } from '../../../src/domains/solution-matrix/handler';

// Helper pour créer un événement API Gateway de test
function createAPIGatewayEvent(
  httpMethod: string,
  path: string,
  body?: string,
  pathParameters?: { [key: string]: string }
): APIGatewayProxyEvent {
  return {
    httpMethod,
    path,
    body: body || null,
    pathParameters: pathParameters || null,
    queryStringParameters: null,
    multiValueQueryStringParameters: null,
    headers: {
      'Content-Type': 'application/json',
    },
    multiValueHeaders: {},
    isBase64Encoded: false,
    stageVariables: null,
    resource: path,
    requestContext: {
      requestId: 'test-request-id',
      httpMethod,
      path,
      resourcePath: path,
      stage: 'test',
      accountId: '123456789012',
      apiId: 'test-api-id',
      protocol: 'HTTP/1.1',
      requestTime: '01/Jan/2024:00:00:00 +0000',
      requestTimeEpoch: 1704067200,
      resourceId: 'test-resource-id',
      identity: {
        sourceIp: '127.0.0.1',
        userAgent: 'test-agent',
      } as any,
      authorizer: {} as any,
    },
  } as APIGatewayProxyEvent;
}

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

describe('Solution Matrix Handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.SOLUTION_MATRIX_TABLE_NAME = 'test-solution-matrix-table';
    process.env.CUSTOMER_REFERENCES_TABLE_NAME = 'test-customer-references-table';
    process.env.PACKAGED_OFFERINGS_TABLE_NAME = 'test-packaged-offerings-table';
  });

  describe('Health Check', () => {
    it('should return health check response for direct Lambda invocation', async () => {
      // Direct Lambda invocation (no httpMethod)
      const event = {
        test: true
      } as any;
      
      const result = await handler(event, mockContext);
      
      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.message).toBe('Solution Matrix Lambda function is working correctly');
      expect(body.data.functionName).toBe('solution-matrix');
    });
  });

  describe('CORS Preflight', () => {
    it('should handle OPTIONS requests', async () => {
      const event = createAPIGatewayEvent('OPTIONS', '/solution-matrix');
      
      const result = await handler(event, mockContext);
      
      expect(result.statusCode).toBe(200);
    });
  });

  describe('GET /solution-matrix', () => {
    it('should list solution matrices', async () => {
      const mockMatrices = [
        {
          id: 'matrix-1',
          name: 'Matrix 1',
          version: 1,
          verticals: ['V1'],
          horizontals: ['H1'],
          cells: [[{ customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }]],
          status: 'draft',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'test-user',
          updatedBy: 'test-user'
        }
      ];

      // Mock pour le scan qui retourne les matrices
      mocks.mockRepository.scan.mockResolvedValue({ items: mockMatrices });

      const event = createAPIGatewayEvent('GET', '/solution-matrix');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data).toHaveLength(1);
    });
  });

  describe('POST /solution-matrix', () => {
    it('should create a new solution matrix', async () => {
      const createRequest = {
        name: 'New Matrix',
        description: 'Test description',
        verticals: ['V1', 'V2'],
        horizontals: ['H1', 'H2']
      };

      mocks.mockRepository.put.mockResolvedValue(undefined);

      const event = createAPIGatewayEvent('POST', '/solution-matrix', JSON.stringify(createRequest));
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(201);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
    });

    it('should return 400 for invalid request', async () => {
      const invalidRequest = {
        // Missing required fields
      };

      const event = createAPIGatewayEvent('POST', '/solution-matrix', JSON.stringify(invalidRequest));
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
    });
  });

  describe('Method Not Allowed', () => {
    it('should return 405 for unsupported methods', async () => {
      const event = createAPIGatewayEvent('PATCH', '/solution-matrix');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
    });
  });
});
