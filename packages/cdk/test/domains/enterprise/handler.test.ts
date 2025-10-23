// ============================================================================
// ENTERPRISE HANDLER TESTS
// ============================================================================

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { APIGatewayProxyEvent, Context } from 'aws-lambda';

// Mock des modules AWS
vi.mock('@aws-sdk/client-dynamodb');
vi.mock('@aws-sdk/lib-dynamodb');

// Mock du service Enterprise
vi.mock('../../../src/domains/enterprise/services/enterprise.service', () => ({
  enterpriseService: {
    getEnterprise: vi.fn(),
    createOrUpdateEnterprise: vi.fn(),
    resetEnterprise: vi.fn(),
    checkEnterpriseExists: vi.fn(),
    getServiceStats: vi.fn()
  }
}));

// Mock du service IA
vi.mock('../../../src/domains/enterprise/services/enterprise-ai.service', () => ({
  enterpriseAIService: {
    populateEnterpriseData: vi.fn()
  }
}));

// Import du handler après les mocks
import { handler } from '../../../src/domains/enterprise/handler';
import { enterpriseService } from '../../../src/domains/enterprise/services/enterprise.service';
import { enterpriseAIService } from '../../../src/domains/enterprise/services/enterprise-ai.service';
import type { Enterprise, AIPopulateResponse } from '../../../src/shared/types/index';
import { 
  EnterpriseValidationError, 
  EnterpriseNotFoundError, 
  AIServiceError 
} from '../../../src/domains/enterprise/types/enterprise.types';

// ============================================================================
// TEST HELPERS
// ============================================================================

function createAPIGatewayEvent(
  httpMethod: string,
  path: string,
  body?: any,
  userId: string = 'test-user-123'
): APIGatewayProxyEvent {
  return {
    httpMethod,
    path,
    body: body ? JSON.stringify(body) : null,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token',
    },
    multiValueHeaders: {},
    isBase64Encoded: false,
    pathParameters: null,
    queryStringParameters: null,
    multiValueQueryStringParameters: null,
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
        cognitoIdentityId: userId,
        cognitoAuthenticationProvider: `cognito-idp.us-east-1.amazonaws.com/us-east-1_test,cognito-idp.us-east-1.amazonaws.com/us-east-1_test:CognitoSignIn:${userId}`,
      } as any,
      authorizer: {
        claims: {
          sub: userId,
          email: 'test@example.com',
          'cognito:username': 'testuser',
        },
      } as any,
    },
  } as APIGatewayProxyEvent;
}

function createMockContext(): Context {
  return {
    callbackWaitsForEmptyEventLoop: false,
    functionName: 'test-function',
    functionVersion: '1',
    invokedFunctionArn: 'arn:aws:lambda:us-east-1:123456789:function:test',
    memoryLimitInMB: '128',
    awsRequestId: 'test-request-id',
    logGroupName: '/aws/lambda/test',
    logStreamName: '2024/01/01/[$LATEST]test',
    getRemainingTimeInMillis: () => 30000,
    done: () => {},
    fail: () => {},
    succeed: () => {}
  } as Context;
}

const mockEnterprise: Enterprise = {
  id: 'enterprise-123',
  userId: 'test-user-123',
  name: 'Test Enterprise',
  sector: 'Technology',
  size: '251-5000',
  revenue: 5000000,
  revenueCurrency: 'EUR',
  employeeCount: 500,
  headquarters: 'Paris, France',
  website: 'https://test-enterprise.com',
  description: 'A test enterprise',
  strategy: 'Market expansion',
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z'
};

// ============================================================================
// TESTS
// ============================================================================

describe('Enterprise Handler', () => {
  let mockContext: Context;

  beforeEach(() => {
    mockContext = createMockContext();
    vi.clearAllMocks();
  });

  // ==========================================================================
  // CORS HANDLING
  // ==========================================================================

  describe('CORS Handling', () => {
    it('should handle OPTIONS request', async () => {
      const event = createAPIGatewayEvent('OPTIONS', '/enterprise');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(result.headers).toHaveProperty('Access-Control-Allow-Origin');
      expect(result.headers).toHaveProperty('Access-Control-Allow-Methods');
    });
  });

  // ==========================================================================
  // GET /enterprise
  // ==========================================================================

  describe('GET /enterprise', () => {
    it('should return enterprise when it exists', async () => {
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(mockEnterprise);

      const event = createAPIGatewayEvent('GET', '/enterprise');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data).toEqual(mockEnterprise);
      expect(enterpriseService.getEnterprise).toHaveBeenCalledWith('test-user-123');
    });

    it('should return 404 when enterprise does not exist', async () => {
      vi.mocked(enterpriseService.getEnterprise).mockResolvedValue(null);

      const event = createAPIGatewayEvent('GET', '/enterprise');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });

    it('should handle validation errors', async () => {
      vi.mocked(enterpriseService.getEnterprise).mockRejectedValue(
        new EnterpriseValidationError('userId', 'Invalid user ID')
      );

      const event = createAPIGatewayEvent('GET', '/enterprise');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Invalid user ID');
    });

    it('should handle internal errors', async () => {
      vi.mocked(enterpriseService.getEnterprise).mockRejectedValue(
        new Error('Database error')
      );

      const event = createAPIGatewayEvent('GET', '/enterprise');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });

  // ==========================================================================
  // PUT /enterprise
  // ==========================================================================

  describe('PUT /enterprise', () => {
    const createRequest = {
      name: 'New Enterprise',
      sector: 'Finance',
      size: '11-250' as const,
      revenue: 1000000,
      revenueCurrency: 'EUR',
      employeeCount: 100
    };

    it('should create new enterprise', async () => {
      const newEnterprise = { ...mockEnterprise, ...createRequest, updatedAt: mockEnterprise.createdAt };
      vi.mocked(enterpriseService.createOrUpdateEnterprise).mockResolvedValue(newEnterprise);

      const event = createAPIGatewayEvent('PUT', '/enterprise', createRequest);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(201);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.name).toBe('New Enterprise');
    });

    it('should update existing enterprise', async () => {
      const updatedEnterprise = {
        ...mockEnterprise,
        ...createRequest,
        updatedAt: '2024-01-02T00:00:00.000Z'
      };
      vi.mocked(enterpriseService.createOrUpdateEnterprise).mockResolvedValue(updatedEnterprise);

      const event = createAPIGatewayEvent('PUT', '/enterprise', createRequest);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
    });

    it('should handle validation errors', async () => {
      vi.mocked(enterpriseService.createOrUpdateEnterprise).mockRejectedValue(
        new EnterpriseValidationError('name', 'Name is required')
      );

      const event = createAPIGatewayEvent('PUT', '/enterprise', createRequest);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Name is required');
    });

    it('should handle internal errors', async () => {
      vi.mocked(enterpriseService.createOrUpdateEnterprise).mockRejectedValue(
        new Error('Database error')
      );

      const event = createAPIGatewayEvent('PUT', '/enterprise', createRequest);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });

  // ==========================================================================
  // DELETE /enterprise
  // ==========================================================================

  describe('DELETE /enterprise', () => {
    it('should reset enterprise successfully', async () => {
      vi.mocked(enterpriseService.resetEnterprise).mockResolvedValue(undefined);

      const event = createAPIGatewayEvent('DELETE', '/enterprise');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(204);
      expect(enterpriseService.resetEnterprise).toHaveBeenCalledWith('test-user-123');
    });

    it('should handle not found errors', async () => {
      vi.mocked(enterpriseService.resetEnterprise).mockRejectedValue(
        new EnterpriseNotFoundError('test-user-123')
      );

      const event = createAPIGatewayEvent('DELETE', '/enterprise');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });

    it('should handle validation errors', async () => {
      vi.mocked(enterpriseService.resetEnterprise).mockRejectedValue(
        new EnterpriseValidationError('userId', 'Invalid user ID')
      );

      const event = createAPIGatewayEvent('DELETE', '/enterprise');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });

    it('should handle internal errors', async () => {
      vi.mocked(enterpriseService.resetEnterprise).mockRejectedValue(
        new Error('Database error')
      );

      const event = createAPIGatewayEvent('DELETE', '/enterprise');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });

  // ==========================================================================
  // GET /enterprise/exists
  // ==========================================================================

  describe('GET /enterprise/exists', () => {
    it('should return true when enterprise exists', async () => {
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(true);

      const event = createAPIGatewayEvent('GET', '/enterprise/exists');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.exists).toBe(true);
    });

    it('should return false when enterprise does not exist', async () => {
      vi.mocked(enterpriseService.checkEnterpriseExists).mockResolvedValue(false);

      const event = createAPIGatewayEvent('GET', '/enterprise/exists');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.exists).toBe(false);
    });

    it('should handle validation errors', async () => {
      vi.mocked(enterpriseService.checkEnterpriseExists).mockRejectedValue(
        new EnterpriseValidationError('userId', 'Invalid user ID')
      );

      const event = createAPIGatewayEvent('GET', '/enterprise/exists');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.exists).toBe(false);
    });

    it('should return false on internal error', async () => {
      vi.mocked(enterpriseService.checkEnterpriseExists).mockRejectedValue(
        new Error('Database error')
      );

      const event = createAPIGatewayEvent('GET', '/enterprise/exists');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.exists).toBe(false);
    });
  });

  // ==========================================================================
  // POST /enterprise/ai-populate
  // ==========================================================================

  describe('POST /enterprise/ai-populate', () => {
    const aiRequest = { companyName: 'Test Company' };
    const aiResponse: AIPopulateResponse = {
      success: true,
      data: {
        sector: 'Technology',
        size: '251-5000',
        description: 'A tech company'
      },
      fieldsPopulated: ['sector', 'size', 'description']
    };

    it('should populate enterprise data successfully', async () => {
      vi.mocked(enterpriseAIService.populateEnterpriseData).mockResolvedValue(aiResponse);

      const event = createAPIGatewayEvent('POST', '/enterprise/ai-populate', aiRequest);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.data.success).toBe(true);
      expect(body.data.fieldsPopulated).toHaveLength(3);
    });

    it('should handle missing company name', async () => {
      const event = createAPIGatewayEvent('POST', '/enterprise/ai-populate', {});
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toContain('Company name is required');
    });

    it('should handle empty company name', async () => {
      const event = createAPIGatewayEvent('POST', '/enterprise/ai-populate', { companyName: '' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });

    it('should handle whitespace-only company name', async () => {
      const event = createAPIGatewayEvent('POST', '/enterprise/ai-populate', { companyName: '   ' });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });

    it('should handle non-string company name', async () => {
      const event = createAPIGatewayEvent('POST', '/enterprise/ai-populate', { companyName: 123 });
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });

    it('should handle AI service errors gracefully', async () => {
      const errorResponse: AIPopulateResponse = {
        success: false,
        error: 'AI service unavailable'
      };
      vi.mocked(enterpriseAIService.populateEnterpriseData).mockResolvedValue(errorResponse);

      const event = createAPIGatewayEvent('POST', '/enterprise/ai-populate', aiRequest);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.success).toBe(false);
      expect(body.data.error).toBeDefined();
    });

    it('should handle AIServiceError exceptions', async () => {
      vi.mocked(enterpriseAIService.populateEnterpriseData).mockRejectedValue(
        new AIServiceError('Service unavailable')
      );

      const event = createAPIGatewayEvent('POST', '/enterprise/ai-populate', aiRequest);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.success).toBe(false);
      expect(body.data.error).toBe('Service unavailable');
    });

    it('should handle validation errors', async () => {
      vi.mocked(enterpriseAIService.populateEnterpriseData).mockRejectedValue(
        new EnterpriseValidationError('companyName', 'Invalid company name')
      );

      const event = createAPIGatewayEvent('POST', '/enterprise/ai-populate', aiRequest);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });

    it('should handle generic errors with fallback response', async () => {
      vi.mocked(enterpriseAIService.populateEnterpriseData).mockRejectedValue(
        new Error('Unexpected error')
      );

      const event = createAPIGatewayEvent('POST', '/enterprise/ai-populate', aiRequest);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.data.success).toBe(false);
      expect(body.data.error).toBe('Service d\'IA temporairement indisponible');
    });
  });

  // ==========================================================================
  // METHOD NOT ALLOWED
  // ==========================================================================

  describe('Method Not Allowed', () => {
    it('should return 405 for unsupported method on /enterprise', async () => {
      const event = createAPIGatewayEvent('PATCH', '/enterprise');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });

    it('should return 405 for unknown path', async () => {
      const event = createAPIGatewayEvent('GET', '/enterprise/unknown');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });
  });

  // Coverage Placeholders supprimés - voir COVERAGE-IMPROVEMENTS-2025-10-20.md
});
