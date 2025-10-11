// ============================================================================
// ENTERPRISE HANDLER INTEGRATION TESTS
// ============================================================================

import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { beforeEach, describe, expect, it, test, vi } from 'vitest';
import {
  Enterprise,
  CreateEnterpriseRequest,
  UpdateEnterpriseRequest,
  AIPopulateRequest,
  AIPopulateResponse
} from '../../../src/shared/types/index';
import {
  EnterpriseNotFoundError,
  EnterpriseValidationError,
  AIServiceError
} from '../../../src/domains/enterprise/types/enterprise.types';
import { ValidationError } from '../../../src/shared/types/index';

// ============================================================================
// MOCK HELPERS
// ============================================================================

/**
 * Helper function to create mock API Gateway events
 */
function createMockEvent(
  httpMethod: string,
  path: string,
  pathParameters: any = null,
  queryStringParameters: any = null,
  body: string | null = null,
  userId: string = 'test-user-id'
): APIGatewayProxyEvent {
  return {
    httpMethod,
    path,
    pathParameters,
    queryStringParameters,
    multiValueQueryStringParameters: null,
    headers: {},
    multiValueHeaders: {},
    body,
    isBase64Encoded: false,
    stageVariables: null,
    resource: path,
    requestContext: {
      authorizer: {
        claims: {
          sub: userId,
          email: 'test@example.com',
          'cognito:username': 'test-user',
        },
      },
      requestId: 'test-request-id',
      httpMethod,
      path,
    } as any,
  } as APIGatewayProxyEvent;
}

/**
 * Mock context for Lambda
 */
const mockContext: Context = {
  callbackWaitsForEmptyEventLoop: false,
  functionName: 'test-function',
  functionVersion: '1',
  invokedFunctionArn: 'arn:aws:lambda:us-east-1:123456789012:function:test-function',
  memoryLimitInMB: '256',
  awsRequestId: 'test-request-id',
  logGroupName: '/aws/lambda/test-function',
  logStreamName: '2023/01/01/[$LATEST]test-stream',
  getRemainingTimeInMillis: () => 30000,
  done: vi.fn(),
  fail: vi.fn(),
  succeed: vi.fn(),
};

// ============================================================================
// SERVICE MOCKS
// ============================================================================

/**
 * Mock Enterprise Service
 */
const mockEnterpriseService = {
  getEnterprise: vi.fn(),
  createOrUpdateEnterprise: vi.fn(),
  resetEnterprise: vi.fn(),
  checkEnterpriseExists: vi.fn(),
};

/**
 * Mock Enterprise AI Service
 */
const mockEnterpriseAIService = {
  populateEnterpriseData: vi.fn(),
};

// Mock the services
vi.mock('../../../src/domains/enterprise/services/enterprise.service', () => ({
  enterpriseService: mockEnterpriseService,
}));

vi.mock('../../../src/domains/enterprise/services/enterprise-ai.service', () => ({
  enterpriseAIService: mockEnterpriseAIService,
}));

// Mock error handling wrapper - use the real error handling logic
const { handleError } = jest.requireActual('../../../src/shared/utils/error.utils');

vi.mock('../../../src/shared/utils/error.utils', () => ({
  ...jest.requireActual('../../../src/shared/utils/error.utils'),
  withErrorHandling: (fn: any) => async (event: any, context: any) => {
    try {
      return await fn(event, context);
    } catch (error: any) {
      // Use the real error handling logic
      return handleError(error, context.awsRequestId);
    }
  },
}));

// Import handler after mocks
import { handler } from '../../../src/domains/enterprise/handler';

// ============================================================================
// TEST DATA
// ============================================================================

const mockUser = {
  userId: 'test-user-id',
  email: 'test@example.com',
  username: 'test-user',
};

const mockEnterprise: Enterprise = {
  id: 'enterprise-1',
  name: 'Test Enterprise',
  sector: 'Technology',
  size: '11-250',
  revenue: 1000000,
  revenueCurrency: 'EUR',
  employeeCount: 50,
  headquarters: 'Paris, France',
  website: 'https://test-enterprise.com',
  description: 'A test enterprise for testing purposes',
  isAIGenerated: false,
  aiGeneratedFields: [],
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
  createdBy: 'test-user-id',
  updatedBy: 'test-user-id',
};

const mockCreateRequest: CreateEnterpriseRequest = {
  name: 'New Enterprise',
  sector: 'Technology',
  size: '11-250',
  revenue: 500000,
  revenueCurrency: 'EUR',
  employeeCount: 25,
  headquarters: 'Lyon, France',
  website: 'https://new-enterprise.com',
  description: 'A new enterprise',
};

const mockUpdateRequest: UpdateEnterpriseRequest = {
  name: 'Updated Enterprise',
  sector: 'Finance',
  revenue: 2000000,
};

const mockAIPopulateRequest: AIPopulateRequest = {
  companyName: 'Microsoft',
};

const mockAIPopulateResponse: AIPopulateResponse = {
  success: true,
  data: {
    sector: 'Technology',
    size: '5000+',
    description: 'Microsoft Corporation is a multinational technology company',
    website: 'https://microsoft.com',
    estimatedRevenue: 200000000000,
    estimatedEmployees: 220000,
  },
  fieldsPopulated: ['sector', 'size', 'description', 'website', 'estimatedRevenue', 'estimatedEmployees'],
};

// ============================================================================
// TESTS
// ============================================================================

describe('Enterprise Handler Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ============================================================================
  // GET /enterprise TESTS
  // ============================================================================

  describe('GET /enterprise', () => {
    it('should get enterprise successfully when it exists', async () => {
      mockEnterpriseService.getEnterprise.mockResolvedValue(mockEnterprise);

      const event = createMockEvent('GET', '/enterprise', null, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data).toEqual(mockEnterprise);
      expect(mockEnterpriseService.getEnterprise).toHaveBeenCalledWith(mockUser.userId);
    });

    it('should return 404 when enterprise does not exist', async () => {
      mockEnterpriseService.getEnterprise.mockResolvedValue(null);

      const event = createMockEvent('GET', '/enterprise', null, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(404);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
      expect(responseBody.error.code).toBe('NOT_FOUND');
    });

    it('should handle service validation errors', async () => {
      mockEnterpriseService.getEnterprise.mockRejectedValue(
        new EnterpriseValidationError('userId', 'User ID is required')
      );

      const event = createMockEvent('GET', '/enterprise', null, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
      expect(responseBody.error.code).toBe('VALIDATION_ERROR');
    });

    it('should handle internal server errors', async () => {
      mockEnterpriseService.getEnterprise.mockRejectedValue(new Error('Database connection failed'));

      const event = createMockEvent('GET', '/enterprise', null, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
      expect(responseBody.error.code).toBe('INTERNAL_ERROR');
    });
  });

  // ============================================================================
  // PUT /enterprise TESTS
  // ============================================================================

  describe('PUT /enterprise', () => {
    it('should create enterprise successfully', async () => {
      const createdEnterprise = { ...mockEnterprise, ...mockCreateRequest };
      mockEnterpriseService.createOrUpdateEnterprise.mockResolvedValue(createdEnterprise);

      const event = createMockEvent(
        'PUT',
        '/enterprise',
        null,
        null,
        JSON.stringify(mockCreateRequest),
        mockUser.userId
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(201);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data.name).toBe(mockCreateRequest.name);
      expect(mockEnterpriseService.createOrUpdateEnterprise).toHaveBeenCalledWith(
        mockCreateRequest,
        mockUser.userId
      );
    });

    it('should update enterprise successfully', async () => {
      const updatedEnterprise = {
        ...mockEnterprise,
        ...mockUpdateRequest,
        updatedAt: '2024-01-02T00:00:00.000Z',
      };
      mockEnterpriseService.createOrUpdateEnterprise.mockResolvedValue(updatedEnterprise);

      const event = createMockEvent(
        'PUT',
        '/enterprise',
        null,
        null,
        JSON.stringify(mockUpdateRequest),
        mockUser.userId
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data.name).toBe(mockUpdateRequest.name);
      expect(mockEnterpriseService.createOrUpdateEnterprise).toHaveBeenCalledWith(
        mockUpdateRequest,
        mockUser.userId
      );
    });

    it('should validate request body', async () => {
      const event = createMockEvent('PUT', '/enterprise', null, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
      expect(responseBody.error.message).toBe('Failed to create or update enterprise');
    });

    it('should validate JSON format', async () => {
      const event = createMockEvent(
        'PUT',
        '/enterprise',
        null,
        null,
        'invalid-json',
        mockUser.userId
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(500);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
      expect(responseBody.error.message).toBe('Failed to create or update enterprise');
    });

    it('should handle service validation errors', async () => {
      mockEnterpriseService.createOrUpdateEnterprise.mockRejectedValue(
        new EnterpriseValidationError('name', 'Name is required')
      );

      const event = createMockEvent(
        'PUT',
        '/enterprise',
        null,
        null,
        JSON.stringify(mockCreateRequest),
        mockUser.userId
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
      expect(responseBody.error.code).toBe('VALIDATION_ERROR');
    });
  });

  // ============================================================================
  // DELETE /enterprise TESTS
  // ============================================================================

  describe('DELETE /enterprise', () => {
    it('should reset enterprise successfully', async () => {
      mockEnterpriseService.resetEnterprise.mockResolvedValue(undefined);

      const event = createMockEvent('DELETE', '/enterprise', null, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(204);
      expect(result.body).toBe('');
      expect(mockEnterpriseService.resetEnterprise).toHaveBeenCalledWith(mockUser.userId);
    });

    it('should handle enterprise not found error', async () => {
      mockEnterpriseService.resetEnterprise.mockRejectedValue(
        new EnterpriseNotFoundError(mockUser.userId)
      );

      const event = createMockEvent('DELETE', '/enterprise', null, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(404);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
      expect(responseBody.error.code).toBe('NOT_FOUND');
    });

    it('should handle validation errors', async () => {
      mockEnterpriseService.resetEnterprise.mockRejectedValue(
        new EnterpriseValidationError('userId', 'User ID is required')
      );

      const event = createMockEvent('DELETE', '/enterprise', null, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
      expect(responseBody.error.code).toBe('VALIDATION_ERROR');
    });
  });

  // ============================================================================
  // POST /enterprise/ai-populate TESTS
  // ============================================================================

  describe('POST /enterprise/ai-populate', () => {
    it('should populate enterprise data with AI successfully', async () => {
      mockEnterpriseAIService.populateEnterpriseData.mockResolvedValue(mockAIPopulateResponse);

      const event = createMockEvent(
        'POST',
        '/enterprise/ai-populate',
        null,
        null,
        JSON.stringify(mockAIPopulateRequest),
        mockUser.userId
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data).toEqual(mockAIPopulateResponse);
      expect(mockEnterpriseAIService.populateEnterpriseData).toHaveBeenCalledWith(
        mockAIPopulateRequest.companyName
      );
    });

    it('should handle AI service failure gracefully', async () => {
      const aiErrorResponse: AIPopulateResponse = {
        success: false,
        error: 'No information found for this company',
      };
      mockEnterpriseAIService.populateEnterpriseData.mockResolvedValue(aiErrorResponse);

      const event = createMockEvent(
        'POST',
        '/enterprise/ai-populate',
        null,
        null,
        JSON.stringify(mockAIPopulateRequest),
        mockUser.userId
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data.success).toBe(false);
      expect(responseBody.data.error).toBe('No information found for this company');
    });

    it('should validate company name is required', async () => {
      const invalidRequest = { companyName: '' };

      const event = createMockEvent(
        'POST',
        '/enterprise/ai-populate',
        null,
        null,
        JSON.stringify(invalidRequest),
        mockUser.userId
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
      expect(responseBody.error.code).toBe('VALIDATION_ERROR');
    });

    it('should validate request body format', async () => {
      const event = createMockEvent(
        'POST',
        '/enterprise/ai-populate',
        null,
        null,
        null,
        mockUser.userId
      );
      const result = await handler(event, mockContext);

      // AI populate endpoint returns 200 with error response for validation errors
      expect(result.statusCode).toBe(200);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data.success).toBe(false);
      expect(responseBody.data.error).toBe('Service d\'IA temporairement indisponible');
    });

    it('should handle AI service exceptions', async () => {
      mockEnterpriseAIService.populateEnterpriseData.mockRejectedValue(
        new AIServiceError('Service temporarily unavailable')
      );

      const event = createMockEvent(
        'POST',
        '/enterprise/ai-populate',
        null,
        null,
        JSON.stringify(mockAIPopulateRequest),
        mockUser.userId
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data.success).toBe(false);
      expect(responseBody.data.error).toBe('Service temporarily unavailable');
    });

    it('should handle generic AI service errors', async () => {
      mockEnterpriseAIService.populateEnterpriseData.mockRejectedValue(
        new Error('Unexpected error')
      );

      const event = createMockEvent(
        'POST',
        '/enterprise/ai-populate',
        null,
        null,
        JSON.stringify(mockAIPopulateRequest),
        mockUser.userId
      );
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data.success).toBe(false);
      expect(responseBody.data.error).toBe('Service d\'IA temporairement indisponible');
    });
  });

  // ============================================================================
  // GET /enterprise/exists TESTS
  // ============================================================================

  describe('GET /enterprise/exists', () => {
    it('should return true when enterprise exists', async () => {
      mockEnterpriseService.checkEnterpriseExists.mockResolvedValue(true);

      const event = createMockEvent('GET', '/enterprise/exists', null, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data.exists).toBe(true);
      expect(mockEnterpriseService.checkEnterpriseExists).toHaveBeenCalledWith(mockUser.userId);
    });

    it('should return false when enterprise does not exist', async () => {
      mockEnterpriseService.checkEnterpriseExists.mockResolvedValue(false);

      const event = createMockEvent('GET', '/enterprise/exists', null, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data.exists).toBe(false);
    });

    it('should handle validation errors', async () => {
      mockEnterpriseService.checkEnterpriseExists.mockRejectedValue(
        new EnterpriseValidationError('userId', 'User ID is required')
      );

      const event = createMockEvent('GET', '/enterprise/exists', null, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
      expect(responseBody.error.code).toBe('VALIDATION_ERROR');
    });

    it('should return false on technical errors', async () => {
      mockEnterpriseService.checkEnterpriseExists.mockRejectedValue(
        new Error('Database connection failed')
      );

      const event = createMockEvent('GET', '/enterprise/exists', null, null, null, mockUser.userId);
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data.exists).toBe(false);
    });
  });

  // ============================================================================
  // ROUTING AND CORS TESTS
  // ============================================================================

  describe('Routing and CORS', () => {
    it('should handle OPTIONS requests (CORS preflight)', async () => {
      const event = createMockEvent('OPTIONS', '/enterprise');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(result.headers?.['Access-Control-Allow-Origin']).toBe('http://localhost:5173');
      expect(result.headers?.['Access-Control-Allow-Methods']).toBe('GET,POST,PUT,DELETE,OPTIONS');
      expect(result.body).toBe('');
    });

    it('should return 405 for unsupported methods on /enterprise', async () => {
      const event = createMockEvent('POST', '/enterprise');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
      expect(responseBody.error.code).toBe('METHOD_NOT_ALLOWED');
    });

    it('should return 405 for unsupported methods on /enterprise/ai-populate', async () => {
      const event = createMockEvent('GET', '/enterprise/ai-populate');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
      expect(responseBody.error.code).toBe('METHOD_NOT_ALLOWED');
    });

    it('should return 405 for unsupported methods on /enterprise/exists', async () => {
      const event = createMockEvent('POST', '/enterprise/exists');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
      expect(responseBody.error.code).toBe('METHOD_NOT_ALLOWED');
    });

    it('should return 405 for unknown routes', async () => {
      const event = createMockEvent('GET', '/enterprise/unknown');
      const result = await handler(event, mockContext);

      expect(result.statusCode).toBe(405);
      const responseBody = JSON.parse(result.body);
      expect(responseBody.success).toBe(false);
      expect(responseBody.error.code).toBe('METHOD_NOT_ALLOWED');
    });
  });

  // ============================================================================
  // INTEGRATION SCENARIOS
  // ============================================================================

  describe('Integration Scenarios', () => {
    it('should handle complete enterprise lifecycle', async () => {
      // 1. Check if enterprise exists (should be false)
      mockEnterpriseService.checkEnterpriseExists.mockResolvedValue(false);
      let event = createMockEvent('GET', '/enterprise/exists', null, null, null, mockUser.userId);
      let result = await handler(event, mockContext);
      expect(result.statusCode).toBe(200);
      expect(JSON.parse(result.body).data.exists).toBe(false);

      // 2. Create enterprise
      mockEnterpriseService.createOrUpdateEnterprise.mockResolvedValue(mockEnterprise);
      event = createMockEvent(
        'PUT',
        '/enterprise',
        null,
        null,
        JSON.stringify(mockCreateRequest),
        mockUser.userId
      );
      result = await handler(event, mockContext);
      expect(result.statusCode).toBe(201);

      // 3. Get enterprise (should exist now)
      mockEnterpriseService.getEnterprise.mockResolvedValue(mockEnterprise);
      event = createMockEvent('GET', '/enterprise', null, null, null, mockUser.userId);
      result = await handler(event, mockContext);
      expect(result.statusCode).toBe(200);
      expect(JSON.parse(result.body).data).toEqual(mockEnterprise);

      // 4. Update enterprise
      const updatedEnterprise = { 
        ...mockEnterprise, 
        ...mockUpdateRequest,
        updatedAt: '2024-01-02T00:00:00.000Z' // Different from createdAt to indicate update
      };
      mockEnterpriseService.createOrUpdateEnterprise.mockResolvedValue(updatedEnterprise);
      event = createMockEvent(
        'PUT',
        '/enterprise',
        null,
        null,
        JSON.stringify(mockUpdateRequest),
        mockUser.userId
      );
      result = await handler(event, mockContext);
      expect(result.statusCode).toBe(200);

      // 5. Reset enterprise
      mockEnterpriseService.resetEnterprise.mockResolvedValue(undefined);
      event = createMockEvent('DELETE', '/enterprise', null, null, null, mockUser.userId);
      result = await handler(event, mockContext);
      expect(result.statusCode).toBe(204);
    });

    it('should handle AI populate workflow', async () => {
      // 1. Use AI to populate data
      mockEnterpriseAIService.populateEnterpriseData.mockResolvedValue(mockAIPopulateResponse);
      let event = createMockEvent(
        'POST',
        '/enterprise/ai-populate',
        null,
        null,
        JSON.stringify(mockAIPopulateRequest),
        mockUser.userId
      );
      let result = await handler(event, mockContext);
      expect(result.statusCode).toBe(200);
      expect(JSON.parse(result.body).data.success).toBe(true);

      // 2. Create enterprise with AI data
      const enterpriseWithAIData = {
        ...mockEnterprise,
        ...mockAIPopulateResponse.data,
        isAIGenerated: true,
        aiGeneratedFields: mockAIPopulateResponse.fieldsPopulated,
      };
      mockEnterpriseService.createOrUpdateEnterprise.mockResolvedValue(enterpriseWithAIData);
      event = createMockEvent(
        'PUT',
        '/enterprise',
        null,
        null,
        JSON.stringify({
          name: mockAIPopulateRequest.companyName,
          ...mockAIPopulateResponse.data,
        }),
        mockUser.userId
      );
      result = await handler(event, mockContext);
      expect(result.statusCode).toBe(201);
    });
  });
});