import { describe, expect, it, test, vi } from 'vitest';
import {
  handleError,
  withErrorHandling,
  parseJsonBody,
  getPathParameter,
  getQueryParameter,
  getNumericQueryParameter,
  getPaginationParams,
  getUserFromEvent,
  generateId,
  generateTimestamp,
  checkPermission,
  getHttpMethod,
  getPathParameters
} from '../../../src/shared/utils/error.utils';
import { ValidationError, NotFoundError, UnauthorizedError, DomainError } from '../../../src/shared/types';
import { APIGatewayProxyEvent, Context } from 'aws-lambda';

describe('error.utils', () => {
  describe('handleError', () => {
    it('should handle ValidationError', () => {
      // Arrange
      const error = new ValidationError('Invalid input');

      // Act
      const result = handleError(error, 'test-request-id');

      // Assert
      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should handle NotFoundError', () => {
      // Arrange
      const error = new NotFoundError('Resource not found');

      // Act
      const result = handleError(error);

      // Assert
      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.error.code).toBe('NOT_FOUND');
    });

    it('should handle UnauthorizedError', () => {
      // Arrange
      const error = new UnauthorizedError('Access denied');

      // Act
      const result = handleError(error);

      // Assert
      expect(result.statusCode).toBe(401);
      const body = JSON.parse(result.body);
      expect(body.error.code).toBe('UNAUTHORIZED');
    });

    it('should handle DomainError', () => {
      // Arrange
      const error = new DomainError('CUSTOM_ERROR', 'Custom error message', 422);

      // Act
      const result = handleError(error);

      // Assert
      expect(result.statusCode).toBe(422);
      const body = JSON.parse(result.body);
      expect(body.error.code).toBe('CUSTOM_ERROR');
    });

    it('should handle ConditionalCheckFailedException', () => {
      // Arrange
      const error = new Error('Conditional check failed');
      (error as any).name = 'ConditionalCheckFailedException';

      // Act
      const result = handleError(error);

      // Assert
      expect(result.statusCode).toBe(409);
      const body = JSON.parse(result.body);
      expect(body.error.code).toBe('CONDITIONAL_CHECK_FAILED');
    });

    it('should handle ResourceNotFoundException', () => {
      // Arrange
      const error = new Error('Resource not found');
      (error as any).name = 'ResourceNotFoundException';

      // Act
      const result = handleError(error);

      // Assert
      expect(result.statusCode).toBe(404);
    });

    it('should handle ValidationException', () => {
      // Arrange
      const error = new Error('Validation failed');
      (error as any).name = 'ValidationException';

      // Act
      const result = handleError(error);

      // Assert
      expect(result.statusCode).toBe(400);
    });

    it('should handle AccessDeniedException', () => {
      // Arrange
      const error = new Error('Access denied');
      (error as any).name = 'AccessDeniedException';

      // Act
      const result = handleError(error);

      // Assert
      expect(result.statusCode).toBe(401);
    });

    it('should handle JSON SyntaxError', () => {
      // Arrange
      const error = new SyntaxError('Unexpected token in JSON');

      // Act
      const result = handleError(error);

      // Assert
      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should handle generic errors', () => {
      // Arrange
      const error = new Error('Unknown error');

      // Act
      const result = handleError(error);

      // Assert
      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error.code).toBe('INTERNAL_ERROR');
    });
  });

  describe('withErrorHandling', () => {
    it('should return handler result on success', async () => {
      // Arrange
      const mockHandler = vi.fn().mockResolvedValue({
        statusCode: 200,
        body: JSON.stringify({ success: true })
      });
      const wrappedHandler = withErrorHandling(mockHandler);
      const mockEvent = {} as APIGatewayProxyEvent;
      const mockContext = { awsRequestId: 'test-id' } as Context;

      // Act
      const result = await wrappedHandler(mockEvent, mockContext);

      // Assert
      expect(result.statusCode).toBe(200);
      expect(mockHandler).toHaveBeenCalledWith(mockEvent, mockContext);
    });

    it('should handle errors thrown by handler', async () => {
      // Arrange
      const mockHandler = vi.fn().mockRejectedValue(new ValidationError('Test error'));
      const wrappedHandler = withErrorHandling(mockHandler);
      const mockEvent = {} as APIGatewayProxyEvent;
      const mockContext = { awsRequestId: 'test-id' } as Context;

      // Act
      const result = await wrappedHandler(mockEvent, mockContext);

      // Assert
      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('parseJsonBody', () => {
    it('should parse valid JSON body', () => {
      // Arrange
      const body = JSON.stringify({ name: 'Test', value: 123 });

      // Act
      const result = parseJsonBody(body);

      // Assert
      expect(result).toEqual({ name: 'Test', value: 123 });
    });

    it('should throw error for null body', () => {
      // Act & Assert
      expect(() => parseJsonBody(null)).toThrow('Request body is required');
    });

    it('should throw error for empty string body', () => {
      // Act & Assert
      expect(() => parseJsonBody('')).toThrow('Request body is required');
    });

    it('should throw error for invalid JSON', () => {
      // Act & Assert
      expect(() => parseJsonBody('invalid json')).toThrow('Invalid JSON format');
    });

    it('should throw error for array JSON', () => {
      // Arrange
      const body = JSON.stringify([1, 2, 3]);

      // Act & Assert
      expect(() => parseJsonBody(body)).toThrow('Request body must be a valid JSON object');
    });

    it('should decode base64 encoded body', () => {
      // Arrange
      const data = { name: 'Test' };
      const body = Buffer.from(JSON.stringify(data)).toString('base64');

      // Act
      const result = parseJsonBody(body, true);

      // Assert
      expect(result).toEqual(data);
    });
  });

  describe('getPathParameter', () => {
    it('should extract path parameter', () => {
      // Arrange
      const event = {
        pathParameters: { id: 'test-123' }
      } as any;

      // Act
      const result = getPathParameter(event, 'id');

      // Assert
      expect(result).toBe('test-123');
    });

    it('should throw error for missing parameter', () => {
      // Arrange
      const event = {
        pathParameters: {}
      } as any;

      // Act & Assert
      expect(() => getPathParameter(event, 'id')).toThrow('Missing required path parameter: id');
    });

    it('should throw error for null pathParameters', () => {
      // Arrange
      const event = {} as any;

      // Act & Assert
      expect(() => getPathParameter(event, 'id')).toThrow('Missing required path parameter');
    });
  });

  describe('getQueryParameter', () => {
    it('should extract query parameter', () => {
      // Arrange
      const event = {
        queryStringParameters: { filter: 'active' }
      } as any;

      // Act
      const result = getQueryParameter(event, 'filter');

      // Assert
      expect(result).toBe('active');
    });

    it('should return default value when parameter missing', () => {
      // Arrange
      const event = {
        queryStringParameters: {}
      } as any;

      // Act
      const result = getQueryParameter(event, 'filter', 'all');

      // Assert
      expect(result).toBe('all');
    });

    it('should return undefined when parameter missing and no default', () => {
      // Arrange
      const event = {
        queryStringParameters: {}
      } as any;

      // Act
      const result = getQueryParameter(event, 'filter');

      // Assert
      expect(result).toBeUndefined();
    });
  });

  describe('getNumericQueryParameter', () => {
    it('should extract numeric query parameter', () => {
      // Arrange
      const event = {
        queryStringParameters: { page: '5' }
      } as any;

      // Act
      const result = getNumericQueryParameter(event, 'page');

      // Assert
      expect(result).toBe(5);
    });

    it('should return default value when parameter missing', () => {
      // Arrange
      const event = {
        queryStringParameters: {}
      } as any;

      // Act
      const result = getNumericQueryParameter(event, 'page', 1);

      // Assert
      expect(result).toBe(1);
    });

    it('should throw error for non-numeric value', () => {
      // Arrange
      const event = {
        queryStringParameters: { page: 'abc' }
      } as any;

      // Act & Assert
      expect(() => getNumericQueryParameter(event, 'page')).toThrow('Invalid numeric value for parameter: page');
    });
  });

  describe('getPaginationParams', () => {
    it('should extract pagination parameters', () => {
      // Arrange
      const event = {
        queryStringParameters: { page: '2', limit: '50' }
      } as any;

      // Act
      const result = getPaginationParams(event);

      // Assert
      expect(result).toEqual({ page: 2, limit: 50 });
    });

    it('should use default values', () => {
      // Arrange
      const event = {
        queryStringParameters: {}
      } as any;

      // Act
      const result = getPaginationParams(event);

      // Assert
      expect(result).toEqual({ page: 1, limit: 20 });
    });

    it('should throw error for page less than 1', () => {
      // Arrange
      const event = {
        queryStringParameters: { page: '0' }
      } as any;

      // Act & Assert
      expect(() => getPaginationParams(event)).toThrow('Page number must be greater than 0');
    });

    it('should throw error for limit less than 1', () => {
      // Arrange
      const event = {
        queryStringParameters: { limit: '0' }
      } as any;

      // Act & Assert
      expect(() => getPaginationParams(event)).toThrow('Limit must be between 1 and 100');
    });

    it('should throw error for limit greater than 100', () => {
      // Arrange
      const event = {
        queryStringParameters: { limit: '101' }
      } as any;

      // Act & Assert
      expect(() => getPaginationParams(event)).toThrow('Limit must be between 1 and 100');
    });
  });

  describe('getUserFromEvent', () => {
    it('should extract user from authorization claims', () => {
      // Arrange
      const event = {
        requestContext: {
          authorizer: {
            claims: {
              sub: 'user-123',
              email: 'user@example.com',
              'cognito:username': 'testuser'
            }
          }
        }
      } as any;

      // Act
      const result = getUserFromEvent(event);

      // Assert
      expect(result).toEqual({
        userId: 'user-123',
        email: 'user@example.com',
        username: 'testuser'
      });
    });

    it('should return test user for test events', () => {
      // Arrange
      const event = {
        requestContext: {
          requestId: 'c6af9ac6-7b61-11e6-9a41-93e8deadbeef'
        }
      } as any;

      // Act
      const result = getUserFromEvent(event);

      // Assert
      expect(result.userId).toBe('test-user-id');
      expect(result.email).toBe('test@example.com');
    });

    it('should throw error for missing authorization context', () => {
      // Arrange
      const event = {
        requestContext: {}
      } as any;

      // Act & Assert
      expect(() => getUserFromEvent(event)).toThrow('No authorization context found');
    });
  });

  describe('generateId', () => {
    it('should generate unique IDs', () => {
      // Act
      const id1 = generateId();
      const id2 = generateId();

      // Assert
      expect(id1).not.toBe(id2);
      expect(id1).toMatch(/^\d+-[a-z0-9]+$/);
    });
  });

  describe('generateTimestamp', () => {
    it('should generate ISO timestamp', () => {
      // Act
      const timestamp = generateTimestamp();

      // Assert
      expect(timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
      expect(new Date(timestamp).toISOString()).toBe(timestamp);
    });
  });

  describe('checkPermission', () => {
    it('should pass for authenticated user', () => {
      // Arrange
      const user = { userId: 'user-123' };

      // Act & Assert
      expect(() => checkPermission(user, 'resource', 'read')).not.toThrow();
    });

    it('should throw error for unauthenticated user', () => {
      // Act & Assert
      expect(() => checkPermission(null, 'resource', 'read')).toThrow('User not authenticated');
    });

    it('should throw error for user without userId', () => {
      // Arrange
      const user = { email: 'test@example.com' };

      // Act & Assert
      expect(() => checkPermission(user, 'resource', 'read')).toThrow('User not authenticated');
    });
  });

  describe('getHttpMethod', () => {
    it('should extract method from REST API event', () => {
      // Arrange
      const event = {
        httpMethod: 'POST'
      } as any;

      // Act
      const result = getHttpMethod(event);

      // Assert
      expect(result).toBe('POST');
    });

    it('should extract method from HTTP API event', () => {
      // Arrange
      const event = {
        requestContext: {
          http: {
            method: 'GET'
          }
        }
      } as any;

      // Act
      const result = getHttpMethod(event);

      // Assert
      expect(result).toBe('GET');
    });

    it('should return undefined for missing method', () => {
      // Arrange
      const event = {} as any;

      // Act
      const result = getHttpMethod(event);

      // Assert
      expect(result).toBeUndefined();
    });
  });

  describe('getPathParameters', () => {
    it('should extract path parameters', () => {
      // Arrange
      const event = {
        pathParameters: { id: '123', type: 'test' }
      } as any;

      // Act
      const result = getPathParameters(event);

      // Assert
      expect(result).toEqual({ id: '123', type: 'test' });
    });

    it('should return empty object for missing path parameters', () => {
      // Arrange
      const event = {} as any;

      // Act
      const result = getPathParameters(event);

      // Assert
      expect(result).toEqual({});
    });
  });

  describe('Custom Status Code Errors (non-DomainError)', () => {
    it('should handle error with customStatusCode 401', () => {
      // Arrange
      const error: any = new Error('Unauthorized access');
      error.statusCode = 401;

      // Act
      const result = handleError(error, 'test-request-id');

      // Assert
      expect(result.statusCode).toBe(401);
      const body = JSON.parse(result.body);
      expect(body.error.code).toBe('UNAUTHORIZED');
      expect(body.error.message).toBe('Unauthorized access');
    });

    it('should handle error with customStatusCode 403', () => {
      // Arrange
      const error: any = new Error('Forbidden resource');
      error.statusCode = 403;

      // Act
      const result = handleError(error, 'test-request-id');

      // Assert
      // Note: unauthorizedResponse always returns 401, even for 403
      expect(result.statusCode).toBe(401);
      const body = JSON.parse(result.body);
      expect(body.error.code).toBe('UNAUTHORIZED');
      expect(body.error.message).toBe('Forbidden resource');
    });

    it('should handle error with customStatusCode 404', () => {
      // Arrange
      const error: any = new Error('Item not found');
      error.statusCode = 404;

      // Act
      const result = handleError(error, 'test-request-id');

      // Assert
      expect(result.statusCode).toBe(404);
      const body = JSON.parse(result.body);
      expect(body.error.code).toBe('NOT_FOUND');
    });

    it('should handle error with customStatusCode 400', () => {
      // Arrange
      const error: any = new Error('Bad request data');
      error.statusCode = 400;

      // Act
      const result = handleError(error, 'test-request-id');

      // Assert
      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should handle error with other customStatusCode', () => {
      // Arrange
      const error: any = new Error('Custom error');
      error.statusCode = 418; // I'm a teapot

      // Act
      const result = handleError(error, 'test-request-id');

      // Assert
      expect(result.statusCode).toBe(418);
      const body = JSON.parse(result.body);
      expect(body.error.code).toBe('CUSTOM_ERROR');
      expect(body.error.message).toBe('Custom error');
    });
  });
});
