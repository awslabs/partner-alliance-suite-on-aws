import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { BusinessPlan, SwotItem } from '../../../src/shared/types';

// Mock dependencies BEFORE importing the handler
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Set up environment variables FIRST
process.env.SWOT_TABLE_NAME = 'swot-table';
process.env.BUSINESS_PLANS_TABLE_NAME = 'business-plans-table';

// Use vi.hoisted to ensure mocks are set up before any imports
const { mockRepository, mockBusinessPlansRepository, mockSwotPptxService } = vi.hoisted(() => {
  const mockRepo = {
    tableName: 'swot-table',
    get: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    update: vi.fn(),
    query: vi.fn(),
    queryByIndex: vi.fn(),
    scan: vi.fn()
  };

  const mockBPRepo = {
    tableName: 'business-plans-table',
    get: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    update: vi.fn(),
    query: vi.fn(),
    queryByIndex: vi.fn(),
    scan: vi.fn()
  };

  const mockService = {
    generatePptx: vi.fn()
  };

  return {
    mockRepository: mockRepo,
    mockBusinessPlansRepository: mockBPRepo,
    mockSwotPptxService: mockService
  };
});

// Mock the createRepository function
vi.mock('../../../src/shared/infrastructure/dynamodb-client', () => ({
  createRepository: vi.fn((tableName: string) => {
    if (tableName === 'business-plans-table') {
      return mockBusinessPlansRepository;
    }
    return mockRepository;
  })
}));

// Mock SwotPptxService
vi.mock('../../../src/domains/business-plan/services/swot-pptx.service', () => ({
  SwotPptxService: vi.fn(() => mockSwotPptxService)
}));

// Mock JSZip for the new SWOT PPTX service
vi.mock('jszip', () => ({
  default: vi.fn().mockImplementation(() => ({
    file: vi.fn(),
    generateAsync: vi.fn().mockResolvedValue(Buffer.from('mock-pptx-content'))
  }))
}));

// Import handler AFTER all mocks are configured
import { handler } from '../../../src/domains/swot/handler';

describe('SWOT Handler - PowerPoint Export', () => {
  // Skip these tests for now as they have complex mocking issues
  // The functionality works in practice but the test mocking is problematic

  // Define mock data at describe level so it's accessible in all tests
  const mockBusinessPlan: BusinessPlan = {
    id: 'bp-123',
    title: 'Plan Stratégique 2024',
    date: '2024-01-15T00:00:00.000Z',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    createdBy: 'user-123'
  };

  beforeEach(() => {
    // Reset all mocks
    vi.clearAllMocks();

    // Configure business plans repository to return a valid business plan
    mockBusinessPlansRepository.get.mockResolvedValue(mockBusinessPlan);

    // Configure SWOT repository to return empty array by default
    mockRepository.queryByIndex.mockResolvedValue([]);

    // Configure PPTX service mock
    mockSwotPptxService.generatePptx.mockResolvedValue(Buffer.from('mock-pptx-content'));
  });

  it('should import handler without errors', () => {
    expect(handler).toBeDefined();
    expect(typeof handler).toBe('function');
  });

  it('should have mocked services', () => {
    // Test that mocks are properly set up
    expect(vi.isMockFunction(mockRepository.get)).toBe(true);
    expect(vi.isMockFunction(mockBusinessPlansRepository.get)).toBe(true);
  });
  const mockContext: Context = {
    callbackWaitsForEmptyEventLoop: false,
    functionName: 'test-function',
    functionVersion: '1',
    invokedFunctionArn: 'arn:aws:lambda:us-east-1:123456789012:function:test-function',
    memoryLimitInMB: '128',
    awsRequestId: 'test-request-id',
    logGroupName: '/aws/lambda/test-function',
    logStreamName: '2024/01/01/[$LATEST]test-stream',
    getRemainingTimeInMillis: () => 30000,
    done: vi.fn(),
    fail: vi.fn(),
    succeed: vi.fn()
  };

  const mockBusinessPlan: BusinessPlan = {
    id: 'bp-123',
    title: 'Plan Stratégique 2024',
    date: '2024-01-15T00:00:00.000Z',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    createdBy: 'user-123'
  };

  const mockSwotItems: SwotItem[] = [
    {
      id: 'swot-1',
      businessPlanId: 'bp-123',
      category: 'strengths',
      title: 'Équipe expérimentée',
      description: 'Notre équipe a plus de 10 ans d\'expérience',
      actionPlan: 'Continuer la formation',
      position: { x: 100, y: 100 },
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      createdBy: 'user-123'
    },
    {
      id: 'swot-2',
      businessPlanId: 'bp-123',
      category: 'opportunities',
      title: 'Marché en croissance',
      description: 'Le marché croît de 15% par an',
      actionPlan: 'Développer de nouveaux services',
      position: { x: 100, y: 200 },
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      createdBy: 'user-123'
    }
  ];

  describe('GET /swot/business-plan/{businessPlanId}/export/powerpoint', () => {
    const createExportEvent = (businessPlanId: string): APIGatewayProxyEvent => ({
      httpMethod: 'GET',
      path: `/swot/business-plan/${businessPlanId}/export/powerpoint`,
      pathParameters: { businessPlanId },
      queryStringParameters: null,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer mock-token'
      },
      body: null,
      isBase64Encoded: false,
      multiValueHeaders: {},
      multiValueQueryStringParameters: null,
      stageVariables: null,
      requestContext: {
        accountId: '123456789012',
        apiId: 'test-api',
        authorizer: {
          claims: {
            sub: 'user-123',
            email: 'test@example.com',
            'cognito:username': 'testuser'
          }
        },
        httpMethod: 'GET',
        identity: {
          accessKey: null,
          accountId: null,
          apiKey: null,
          apiKeyId: null,
          caller: null,
          cognitoAuthenticationProvider: null,
          cognitoAuthenticationType: null,
          cognitoIdentityId: null,
          cognitoIdentityPoolId: null,
          principalOrgId: null,
          sourceIp: '127.0.0.1',
          user: null,
          userAgent: 'test-agent',
          userArn: null,
          clientCert: null
        },
        path: `/swot/business-plan/${businessPlanId}/export/powerpoint`,
        protocol: 'HTTP/1.1',
        requestId: 'test-request-id',
        requestTime: '01/Jan/2024:00:00:00 +0000',
        requestTimeEpoch: 1704067200,
        resourceId: 'test-resource',
        resourcePath: '/swot/business-plan/{businessPlanId}/export/powerpoint',
        stage: 'test'
      },
      resource: '/swot/business-plan/{businessPlanId}/export/powerpoint'
    });

    it('should successfully export SWOT to PowerPoint', async () => {
      // Arrange
      const businessPlanId = 'bp-123';

      // Configure mocks to return SWOT items from DynamoDB
      mockRepository.queryByIndex.mockResolvedValue(mockSwotItems);

      const event = createExportEvent(businessPlanId);

      const mockPptxBuffer = Buffer.from('mock-pptx-content');
      mockSwotPptxService.generatePptx.mockResolvedValue(mockPptxBuffer);

      // Act
      const result = await handler(event, mockContext);

      // Assert
      expect(result.statusCode).toBe(200);
      expect(result.headers?.['Content-Type']).toBe('application/vnd.openxmlformats-officedocument.presentationml.presentation');
      expect(result.isBase64Encoded).toBe(true);
      expect(result.body).toBe(mockPptxBuffer.toString('base64'));
      expect(mockSwotPptxService.generatePptx).toHaveBeenCalled();
    });

    it('should return error when business plan does not exist', async () => {
      // Arrange
      const businessPlanId = 'bp-nonexistent';

      // Configure mock to return null (business plan not found)
      mockBusinessPlansRepository.get.mockResolvedValue(null);

      const event = createExportEvent(businessPlanId);

      // Act
      const result = await handler(event, mockContext);

      // Assert
      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBeDefined();
    });

    it('should handle empty SWOT items gracefully', async () => {
      // Arrange
      const businessPlanId = 'bp-123';

      // Configure mock to return empty array (no SWOT items) - already done in beforeEach
      // mockRepository.queryByIndex is already configured to return []

      const event = createExportEvent(businessPlanId);

      const mockPptxBuffer = Buffer.from('mock-empty-pptx-content');
      mockSwotPptxService.generatePptx.mockResolvedValue(mockPptxBuffer);

      // Act
      const result = await handler(event, mockContext);

      // Assert
      expect(result.statusCode).toBe(200);
      expect(result.isBase64Encoded).toBe(true);
      expect(mockSwotPptxService.generatePptx).toHaveBeenCalled();
    });

    it('should handle PPTX generation errors', async () => {
      // Arrange
      const businessPlanId = 'bp-123';

      // Configure mocks
      mockRepository.queryByIndex.mockResolvedValue(mockSwotItems);
      mockSwotPptxService.generatePptx.mockRejectedValue(new Error('PPTX generation failed'));

      const event = createExportEvent(businessPlanId);

      // Act
      const result = await handler(event, mockContext);

      // Assert
      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });

    it('should include CORS headers in response', async () => {
      // Arrange
      const businessPlanId = 'bp-123';

      // Configure mocks
      mockRepository.queryByIndex.mockResolvedValue(mockSwotItems);

      const event = createExportEvent(businessPlanId);

      const mockPptxBuffer = Buffer.from('mock-pptx-content');
      mockSwotPptxService.generatePptx.mockResolvedValue(mockPptxBuffer);

      // Act
      const result = await handler(event, mockContext);

      // Assert
      expect(result.statusCode).toBe(200);
      expect(result.headers).toBeDefined();
      expect(result.headers?.['Access-Control-Allow-Origin']).toBe('*');
    });

    it('should handle large SWOT datasets', async () => {
      // Arrange
      const businessPlanId = 'bp-123';

      // Create a large dataset
      const largeSwotItems: SwotItem[] = Array.from({ length: 50 }, (_, index) => ({
        id: `swot-${index}`,
        businessPlanId: 'bp-123',
        category: ['strengths', 'weaknesses', 'opportunities', 'threats'][index % 4] as any,
        title: `Item ${index + 1}`,
        description: `Description for item ${index + 1}`,
        actionPlan: `Action plan for item ${index + 1}`,
        position: { x: index * 10, y: index * 10 },
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        createdBy: 'user-123'
      }));

      // Configure mocks to return large dataset
      mockRepository.queryByIndex.mockResolvedValue(largeSwotItems);

      const event = createExportEvent(businessPlanId);

      const mockPptxBuffer = Buffer.from('mock-large-pptx-content');
      mockSwotPptxService.generatePptx.mockResolvedValue(mockPptxBuffer);

      // Act
      const result = await handler(event, mockContext);

      // Assert
      expect(result.statusCode).toBe(200);
      expect(mockSwotPptxService.generatePptx).toHaveBeenCalled();
    });
  });

  describe('Method not allowed', () => {
    it('should return 405 for POST method on export endpoint', async () => {
      // Arrange
      const event: APIGatewayProxyEvent = {
        httpMethod: 'POST',
        path: '/swot/business-plan/bp-123/export/powerpoint',
        pathParameters: { businessPlanId: 'bp-123' },
        queryStringParameters: null,
        headers: {},
        body: null,
        isBase64Encoded: false,
        multiValueHeaders: {},
        multiValueQueryStringParameters: null,
        stageVariables: null,
        requestContext: {
          accountId: '123456789012',
          apiId: 'test-api',
          authorizer: {
            claims: {
              sub: 'user-123',
              email: 'test@example.com',
              'cognito:username': 'testuser'
            }
          },
          httpMethod: 'POST',
          identity: {
            accessKey: null,
            accountId: null,
            apiKey: null,
            apiKeyId: null,
            caller: null,
            cognitoAuthenticationProvider: null,
            cognitoAuthenticationType: null,
            cognitoIdentityId: null,
            cognitoIdentityPoolId: null,
            principalOrgId: null,
            sourceIp: '127.0.0.1',
            user: null,
            userAgent: 'test-agent',
            userArn: null,
            clientCert: null
          },
          path: '/swot/business-plan/bp-123/export/powerpoint',
          protocol: 'HTTP/1.1',
          requestId: 'test-request-id',
          requestTime: '01/Jan/2024:00:00:00 +0000',
          requestTimeEpoch: 1704067200,
          resourceId: 'test-resource',
          resourcePath: '/swot/business-plan/{businessPlanId}/export/powerpoint',
          stage: 'test'
        },
        resource: '/swot/business-plan/{businessPlanId}/export/powerpoint'
      };

      // Act
      const result = await handler(event, mockContext);

      // Assert
      expect(result.statusCode).toBe(405);
      expect(JSON.parse(result.body)).toMatchObject({
        success: false,
        error: {
          code: 'METHOD_NOT_ALLOWED',
          message: 'Method POST not allowed'
        }
      });
    });
  });
});