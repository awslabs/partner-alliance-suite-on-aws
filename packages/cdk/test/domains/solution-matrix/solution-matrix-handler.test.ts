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
  },
  mockCrudHandler: {
    listMatrices: vi.fn(),
    getMatrix: vi.fn(),
    getMatrixByBusinessPlan: vi.fn(),
    createMatrix: vi.fn(),
    updateMatrix: vi.fn(),
    patchMatrix: vi.fn(),
    deleteMatrix: vi.fn()
  },
  mockCellHandler: {
    updateCell: vi.fn()
  },
  mockLinkedDataHandler: {
    getLinkedData: vi.fn(),
    validateLinks: vi.fn()
  },
  mockRoadmapHandler: {
    getRoadmap: vi.fn(),
    createRoadmap: vi.fn(),
    updateRoadmap: vi.fn(),
    deleteRoadmap: vi.fn(),
    createWorkstream: vi.fn(),
    createMilestone: vi.fn(),
    createActivity: vi.fn()
  },
  mockExportHandler: vi.fn(),
  mockVotingHandler: vi.fn()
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

// Mock des handlers
vi.mock('../../../src/domains/solution-matrix/handlers/crud-handler', () => mocks.mockCrudHandler);
vi.mock('../../../src/domains/solution-matrix/handlers/cell-handler', () => mocks.mockCellHandler);
vi.mock('../../../src/domains/solution-matrix/handlers/linked-data-handler', () => mocks.mockLinkedDataHandler);
vi.mock('../../../src/domains/solution-matrix/handlers/roadmap-handler', () => mocks.mockRoadmapHandler);
vi.mock('../../../src/domains/solution-matrix/handlers/export-handler', () => ({
  exportHandler: mocks.mockExportHandler
}));
vi.mock('../../../src/domains/solution-matrix/handlers/voting-handler', () => ({
  handler: mocks.mockVotingHandler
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

  describe('Export Routes', () => {
    it('should route to export handler for PPTX export', async () => {
      const mockResponse = {
        statusCode: 200,
        body: JSON.stringify({ success: true }),
        headers: {}
      };
      mocks.mockExportHandler.mockResolvedValue(mockResponse);

      const event = createAPIGatewayEvent('POST', '/solution-matrix/matrix-1/export/pptx');
      const result = await handler(event, mockContext);

      expect(mocks.mockExportHandler).toHaveBeenCalledWith(event, mockContext);
      expect(result).toEqual(mockResponse);
    });
  });

  describe('Voting Routes', () => {
    it('should route to voting handler', async () => {
      const mockResponse = {
        statusCode: 200,
        body: JSON.stringify({ success: true }),
        headers: {}
      };
      mocks.mockVotingHandler.mockResolvedValue(mockResponse);

      const event = createAPIGatewayEvent('POST', '/solution-matrix/matrix-1/vote');
      const result = await handler(event, mockContext);

      expect(mocks.mockVotingHandler).toHaveBeenCalledWith(event, mockContext);
      expect(result).toEqual(mockResponse);
    });
  });

  describe('Roadmap Routes', () => {
    it('should create milestone', async () => {
      const mockResponse = {
        statusCode: 201,
        body: JSON.stringify({ success: true }),
        headers: {}
      };
      mocks.mockRoadmapHandler.createMilestone.mockResolvedValue(mockResponse);

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/matrix-1/roadmap/workstreams/ws-1/milestones'
      );
      const result = await handler(event, mockContext);

      expect(mocks.mockRoadmapHandler.createMilestone).toHaveBeenCalledWith(event, mockContext);
      expect(result).toEqual(mockResponse);
    });

    it('should create activity', async () => {
      const mockResponse = {
        statusCode: 201,
        body: JSON.stringify({ success: true }),
        headers: {}
      };
      mocks.mockRoadmapHandler.createActivity.mockResolvedValue(mockResponse);

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/matrix-1/roadmap/workstreams/ws-1/activities'
      );
      const result = await handler(event, mockContext);

      expect(mocks.mockRoadmapHandler.createActivity).toHaveBeenCalledWith(event, mockContext);
      expect(result).toEqual(mockResponse);
    });

    it('should create workstream', async () => {
      const mockResponse = {
        statusCode: 201,
        body: JSON.stringify({ success: true }),
        headers: {}
      };
      mocks.mockRoadmapHandler.createWorkstream.mockResolvedValue(mockResponse);

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/matrix-1/roadmap/workstreams'
      );
      const result = await handler(event, mockContext);

      expect(mocks.mockRoadmapHandler.createWorkstream).toHaveBeenCalledWith(event, mockContext);
      expect(result).toEqual(mockResponse);
    });

    it('should get roadmap', async () => {
      const mockResponse = {
        statusCode: 200,
        body: JSON.stringify({ success: true }),
        headers: {}
      };
      mocks.mockRoadmapHandler.getRoadmap.mockResolvedValue(mockResponse);

      const event = createAPIGatewayEvent('GET', '/solution-matrix/matrix-1/roadmap');
      const result = await handler(event, mockContext);

      expect(mocks.mockRoadmapHandler.getRoadmap).toHaveBeenCalledWith(event, mockContext);
      expect(result).toEqual(mockResponse);
    });

    it('should create roadmap', async () => {
      const mockResponse = {
        statusCode: 201,
        body: JSON.stringify({ success: true }),
        headers: {}
      };
      mocks.mockRoadmapHandler.createRoadmap.mockResolvedValue(mockResponse);

      const event = createAPIGatewayEvent('POST', '/solution-matrix/matrix-1/roadmap');
      const result = await handler(event, mockContext);

      expect(mocks.mockRoadmapHandler.createRoadmap).toHaveBeenCalledWith(event, mockContext);
      expect(result).toEqual(mockResponse);
    });

    it('should update roadmap', async () => {
      const mockResponse = {
        statusCode: 200,
        body: JSON.stringify({ success: true }),
        headers: {}
      };
      mocks.mockRoadmapHandler.updateRoadmap.mockResolvedValue(mockResponse);

      const event = createAPIGatewayEvent('PUT', '/solution-matrix/matrix-1/roadmap');
      const result = await handler(event, mockContext);

      expect(mocks.mockRoadmapHandler.updateRoadmap).toHaveBeenCalledWith(event, mockContext);
      expect(result).toEqual(mockResponse);
    });

    it('should delete roadmap', async () => {
      const mockResponse = {
        statusCode: 204,
        body: '',
        headers: {}
      };
      mocks.mockRoadmapHandler.deleteRoadmap.mockResolvedValue(mockResponse);

      const event = createAPIGatewayEvent('DELETE', '/solution-matrix/matrix-1/roadmap');
      const result = await handler(event, mockContext);

      expect(mocks.mockRoadmapHandler.deleteRoadmap).toHaveBeenCalledWith(event, mockContext);
      expect(result).toEqual(mockResponse);
    });
  });

  describe('Cell Routes', () => {
    it('should update cell', async () => {
      const mockResponse = {
        statusCode: 200,
        body: JSON.stringify({ success: true }),
        headers: {}
      };
      mocks.mockCellHandler.updateCell.mockResolvedValue(mockResponse);

      const event = createAPIGatewayEvent('PUT', '/solution-matrix/matrix-1/cell/0/1');
      const result = await handler(event, mockContext);

      expect(mocks.mockCellHandler.updateCell).toHaveBeenCalledWith(event, mockContext);
      expect(result).toEqual(mockResponse);
    });
  });

  describe('Linked Data Routes', () => {
    it('should get linked data', async () => {
      const mockResponse = {
        statusCode: 200,
        body: JSON.stringify({ success: true }),
        headers: {}
      };
      mocks.mockLinkedDataHandler.getLinkedData.mockResolvedValue(mockResponse);

      const event = createAPIGatewayEvent('GET', '/solution-matrix/matrix-1/linked-data');
      const result = await handler(event, mockContext);

      expect(mocks.mockLinkedDataHandler.getLinkedData).toHaveBeenCalledWith(event, mockContext);
      expect(result).toEqual(mockResponse);
    });

    it('should validate links', async () => {
      const mockResponse = {
        statusCode: 200,
        body: JSON.stringify({ success: true }),
        headers: {}
      };
      mocks.mockLinkedDataHandler.validateLinks.mockResolvedValue(mockResponse);

      const event = createAPIGatewayEvent('POST', '/solution-matrix/matrix-1/validate-links');
      const result = await handler(event, mockContext);

      expect(mocks.mockLinkedDataHandler.validateLinks).toHaveBeenCalledWith(event, mockContext);
      expect(result).toEqual(mockResponse);
    });
  });

  describe('CRUD Routes', () => {
    it('should list matrices', async () => {
      const mockResponse = {
        statusCode: 200,
        body: JSON.stringify({ success: true, data: [] }),
        headers: {}
      };
      mocks.mockCrudHandler.listMatrices.mockResolvedValue(mockResponse);

      const event = createAPIGatewayEvent('GET', '/solution-matrix');
      const result = await handler(event, mockContext);

      expect(mocks.mockCrudHandler.listMatrices).toHaveBeenCalledWith(event, mockContext);
      expect(result).toEqual(mockResponse);
    });

    it('should get matrix by business plan', async () => {
      const mockResponse = {
        statusCode: 200,
        body: JSON.stringify({ success: true }),
        headers: {}
      };
      mocks.mockCrudHandler.getMatrixByBusinessPlan.mockResolvedValue(mockResponse);

      const event = createAPIGatewayEvent('GET', '/solution-matrix/by-business-plan/bp-1');
      const result = await handler(event, mockContext);

      expect(mocks.mockCrudHandler.getMatrixByBusinessPlan).toHaveBeenCalledWith(event, mockContext);
      expect(result).toEqual(mockResponse);
    });

    it('should get matrix by id', async () => {
      const mockResponse = {
        statusCode: 200,
        body: JSON.stringify({ success: true }),
        headers: {}
      };
      mocks.mockCrudHandler.getMatrix.mockResolvedValue(mockResponse);

      const event = createAPIGatewayEvent('GET', '/solution-matrix/matrix-1', undefined, { id: 'matrix-1' });
      const result = await handler(event, mockContext);

      expect(mocks.mockCrudHandler.getMatrix).toHaveBeenCalledWith(event, mockContext);
      expect(result).toEqual(mockResponse);
    });

    it('should create matrix', async () => {
      const mockResponse = {
        statusCode: 201,
        body: JSON.stringify({ success: true }),
        headers: {}
      };
      mocks.mockCrudHandler.createMatrix.mockResolvedValue(mockResponse);

      const event = createAPIGatewayEvent('POST', '/solution-matrix', JSON.stringify({ name: 'Test' }));
      const result = await handler(event, mockContext);

      expect(mocks.mockCrudHandler.createMatrix).toHaveBeenCalledWith(event, mockContext);
      expect(result).toEqual(mockResponse);
    });

    it('should update matrix', async () => {
      const mockResponse = {
        statusCode: 200,
        body: JSON.stringify({ success: true }),
        headers: {}
      };
      mocks.mockCrudHandler.updateMatrix.mockResolvedValue(mockResponse);

      const event = createAPIGatewayEvent('PUT', '/solution-matrix/matrix-1', JSON.stringify({ name: 'Updated' }), { id: 'matrix-1' });
      const result = await handler(event, mockContext);

      expect(mocks.mockCrudHandler.updateMatrix).toHaveBeenCalledWith(event, mockContext);
      expect(result).toEqual(mockResponse);
    });

    it('should patch matrix', async () => {
      const mockResponse = {
        statusCode: 200,
        body: JSON.stringify({ success: true }),
        headers: {}
      };
      mocks.mockCrudHandler.patchMatrix.mockResolvedValue(mockResponse);

      const event = createAPIGatewayEvent('PATCH', '/solution-matrix/matrix-1', JSON.stringify({ name: 'Patched' }), { id: 'matrix-1' });
      const result = await handler(event, mockContext);

      expect(mocks.mockCrudHandler.patchMatrix).toHaveBeenCalledWith(event, mockContext);
      expect(result).toEqual(mockResponse);
    });

    it('should delete matrix', async () => {
      const mockResponse = {
        statusCode: 204,
        body: '',
        headers: {}
      };
      mocks.mockCrudHandler.deleteMatrix.mockResolvedValue(mockResponse);

      const event = createAPIGatewayEvent('DELETE', '/solution-matrix/matrix-1', undefined, { id: 'matrix-1' });
      const result = await handler(event, mockContext);

      expect(mocks.mockCrudHandler.deleteMatrix).toHaveBeenCalledWith(event, mockContext);
      expect(result).toEqual(mockResponse);
    });
  });

  describe('Method Not Allowed', () => {
    it('should return 405 for unsupported PUT without id', async () => {
      const event = createAPIGatewayEvent('PUT', '/solution-matrix');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
    });

    it('should return 405 for unsupported PATCH without id', async () => {
      const event = createAPIGatewayEvent('PATCH', '/solution-matrix');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
    });

    it('should return 405 for unsupported DELETE without id', async () => {
      const event = createAPIGatewayEvent('DELETE', '/solution-matrix');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
    });

    it('should return 405 for completely unsupported method', async () => {
      const event = createAPIGatewayEvent('HEAD', '/solution-matrix');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
    });
  });
});
