import { afterEach, beforeEach, describe, expect, it, test, vi } from 'vitest';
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
  logInfo,
  logError,
  logWarning,
  getHttpMethod,
  getPathParameters
} from '../../../../src/shared/utils/error.utils';
import {
  DomainError,
  ValidationError,
  NotFoundError,
  UnauthorizedError
} from '../../../../src/shared/types';
import type { APIGatewayProxyEvent, Context } from 'aws-lambda';

// Mock console methods
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

describe('Error Utils', () => {
  beforeEach(() => {
    console.error = vi.fn();
    console.warn = vi.fn();
  });

  afterEach(() => {
    console.error = originalConsoleError;
    console.warn = originalConsoleWarn;
  });

  describe('handleError', () => {
    it('should handle ValidationError correctly', () => {
      const error = new ValidationError('Invalid input', { field: 'name' });
      const result = handleError(error, 'test-request-id');

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('VALIDATION_ERROR');
      expect(body.error.message).toBe('Invalid input');
      expect(body.error.details).toEqual({ field: 'name' });
    });

    it('should handle NotFoundError correctly', () => {
      const error = new NotFoundError('User', 'user-123');
      const result = handleError(error, 'test-request-id');

      expect(result.statusCode).toBe(404);
      expect(JSON.parse(result.body)).toMatchObject({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: expect.stringContaining('not found')
        }
      });
    });

    it('should handle UnauthorizedError correctly', () => {
      const error = new UnauthorizedError('Access denied');
      const result = handleError(error, 'test-request-id');

      expect(result.statusCode).toBe(401);
      expect(JSON.parse(result.body)).toMatchObject({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Access denied'
        }
      });
    });

    it('should handle DomainError correctly', () => {
      const error = new DomainError('BUSINESS_LOGIC_ERROR', 'Business rule violated', 422, { rule: 'max_items' });
      const result = handleError(error, 'test-request-id');

      expect(result.statusCode).toBe(422);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('BUSINESS_LOGIC_ERROR');
      expect(body.error.message).toBe('Business rule violated');
      expect(body.error.details).toEqual({ rule: 'max_items' });
    });

    it('should handle ConditionalCheckFailedException', () => {
      const error = new Error('Conditional check failed');
      error.name = 'ConditionalCheckFailedException';
      const result = handleError(error, 'test-request-id');

      expect(result.statusCode).toBe(409);
      expect(JSON.parse(result.body)).toMatchObject({
        success: false,
        error: {
          code: 'CONDITIONAL_CHECK_FAILED',
          message: 'Resource has been modified by another request'
        }
      });
    });

    it('should handle ResourceNotFoundException', () => {
      const error = new Error('Resource not found');
      error.name = 'ResourceNotFoundException';
      const result = handleError(error, 'test-request-id');

      expect(result.statusCode).toBe(404);
      expect(JSON.parse(result.body)).toMatchObject({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Resource with id unknown not found',
          details: {
            resource: 'Resource',
            id: 'unknown'
          }
        }
      });
    });

    it('should handle ValidationException', () => {
      const error = new Error('Validation failed');
      error.name = 'ValidationException';
      const result = handleError(error, 'test-request-id');

      expect(result.statusCode).toBe(400);
      expect(JSON.parse(result.body)).toMatchObject({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Validation failed'
        }
      });
    });

    it('should handle AccessDeniedException', () => {
      const error = new Error('Access denied');
      error.name = 'AccessDeniedException';
      const result = handleError(error, 'test-request-id');

      expect(result.statusCode).toBe(401);
      expect(JSON.parse(result.body)).toMatchObject({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Access denied'
        }
      });
    });

    it('should handle JSON SyntaxError', () => {
      const error = new SyntaxError('Unexpected token in JSON at position 0');
      const result = handleError(error, 'test-request-id');

      expect(result.statusCode).toBe(400);
      expect(JSON.parse(result.body)).toMatchObject({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid JSON format'
        }
      });
    });

    it('should handle generic errors', () => {
      const error = new Error('Unexpected error');
      const result = handleError(error, 'test-request-id');

      expect(result.statusCode).toBe(500);
      expect(JSON.parse(result.body)).toMatchObject({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred'
        }
      });
    });

    it('should handle unknown error types', () => {
      const error = 'String error';
      const result = handleError(error, 'test-request-id');

      expect(result.statusCode).toBe(500);
      expect(console.error).toHaveBeenCalledWith('Error occurred:', expect.objectContaining({
        error: 'Unknown error',
        requestId: 'test-request-id'
      }));
    });

    it('should handle error without requestId', () => {
      const error = new Error('Test error');
      const result = handleError(error);

      expect(result.statusCode).toBe(500);
      expect(console.error).toHaveBeenCalledWith('Error occurred:', expect.objectContaining({
        error: 'Test error',
        requestId: undefined
      }));
    });
  });

  describe('withErrorHandling', () => {
    it('should return handler result when no error occurs', async () => {
      const mockHandler = vi.fn().mockResolvedValue({
        statusCode: 200,
        body: JSON.stringify({ success: true })
      });

      const wrappedHandler = withErrorHandling(mockHandler);
      const mockEvent = { test: 'event' };
      const mockContext = { awsRequestId: 'test-request-id' };

      const result = await wrappedHandler(mockEvent, mockContext);

      expect(mockHandler).toHaveBeenCalledWith(mockEvent, mockContext);
      expect(result.statusCode).toBe(200);
    });

    it('should handle errors thrown by handler', async () => {
      const mockHandler = vi.fn().mockRejectedValue(new ValidationError('Handler error'));

      const wrappedHandler = withErrorHandling(mockHandler);
      const mockEvent = { test: 'event' };
      const mockContext = { awsRequestId: 'test-request-id' };

      const result = await wrappedHandler(mockEvent, mockContext);

      expect(result.statusCode).toBe(400);
      expect(JSON.parse(result.body)).toMatchObject({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Handler error'
        }
      });
    });

    it('should handle context without awsRequestId', async () => {
      const mockHandler = vi.fn().mockRejectedValue(new Error('Test error'));

      const wrappedHandler = withErrorHandling(mockHandler);
      const mockEvent = { test: 'event' };
      const mockContext = {};

      const result = await wrappedHandler(mockEvent, mockContext);

      expect(result.statusCode).toBe(500);
    });
  });

  describe('parseJsonBody', () => {
    it('should parse valid JSON body', () => {
      const body = JSON.stringify({ name: 'test', value: 123 });
      const result = parseJsonBody(body);

      expect(result).toEqual({ name: 'test', value: 123 });
    });

    it('should parse base64 encoded JSON body', () => {
      const originalBody = JSON.stringify({ name: 'test', value: 123 });
      const base64Body = Buffer.from(originalBody).toString('base64');
      const result = parseJsonBody(base64Body, true);

      expect(result).toEqual({ name: 'test', value: 123 });
    });

    it('should throw ValidationError for null body', () => {
      expect(() => parseJsonBody(null)).toThrow(ValidationError);
      expect(() => parseJsonBody(null)).toThrow('Request body is required');
    });

    it('should throw ValidationError for empty body', () => {
      expect(() => parseJsonBody('')).toThrow(ValidationError);
      expect(() => parseJsonBody('')).toThrow('Request body is required');
    });

    it('should throw ValidationError for invalid JSON', () => {
      expect(() => parseJsonBody('invalid json')).toThrow(ValidationError);
      expect(() => parseJsonBody('invalid json')).toThrow('Invalid JSON format in request body');
    });

    it('should throw ValidationError for non-object JSON', () => {
      expect(() => parseJsonBody('"string"')).toThrow(ValidationError);
      expect(() => parseJsonBody('"string"')).toThrow('Request body must be a valid JSON object');
    });

    it('should throw ValidationError for null JSON object', () => {
      expect(() => parseJsonBody('null')).toThrow(ValidationError);
      expect(() => parseJsonBody('null')).toThrow('Request body must be a valid JSON object');
    });

    it('should handle array JSON (should throw ValidationError)', () => {
      expect(() => parseJsonBody('[1,2,3]')).toThrow(ValidationError);
      expect(() => parseJsonBody('[1,2,3]')).toThrow('Request body must be a valid JSON object');
    });
  });

  describe('getPathParameter', () => {
    it('should extract path parameter successfully', () => {
      const event = {
        pathParameters: {
          id: 'test-id',
          name: 'test-name'
        }
      };

      expect(getPathParameter(event, 'id')).toBe('test-id');
      expect(getPathParameter(event, 'name')).toBe('test-name');
    });

    it('should throw ValidationError for missing parameter', () => {
      const event = {
        pathParameters: {
          id: 'test-id'
        }
      };

      expect(() => getPathParameter(event, 'missing')).toThrow(ValidationError);
      expect(() => getPathParameter(event, 'missing')).toThrow('Missing required path parameter: missing');
    });

    it('should throw ValidationError for null pathParameters', () => {
      const event = {
        pathParameters: null
      };

      expect(() => getPathParameter(event, 'id')).toThrow(ValidationError);
    });

    it('should throw ValidationError for undefined pathParameters', () => {
      const event = {};

      expect(() => getPathParameter(event, 'id')).toThrow(ValidationError);
    });
  });

  describe('getQueryParameter', () => {
    it('should extract query parameter successfully', () => {
      const event = {
        queryStringParameters: {
          filter: 'active',
          sort: 'name'
        }
      };

      expect(getQueryParameter(event, 'filter')).toBe('active');
      expect(getQueryParameter(event, 'sort')).toBe('name');
    });

    it('should return default value for missing parameter', () => {
      const event = {
        queryStringParameters: {
          filter: 'active'
        }
      };

      expect(getQueryParameter(event, 'missing', 'default')).toBe('default');
    });

    it('should return undefined for missing parameter without default', () => {
      const event = {
        queryStringParameters: {
          filter: 'active'
        }
      };

      expect(getQueryParameter(event, 'missing')).toBeUndefined();
    });

    it('should handle null queryStringParameters', () => {
      const event = {
        queryStringParameters: null
      };

      expect(getQueryParameter(event, 'filter', 'default')).toBe('default');
    });

    it('should handle undefined queryStringParameters', () => {
      const event = {};

      expect(getQueryParameter(event, 'filter', 'default')).toBe('default');
    });
  });

  describe('getNumericQueryParameter', () => {
    it('should extract numeric query parameter successfully', () => {
      const event = {
        queryStringParameters: {
          page: '1',
          limit: '20'
        }
      };

      expect(getNumericQueryParameter(event, 'page')).toBe(1);
      expect(getNumericQueryParameter(event, 'limit')).toBe(20);
    });

    it('should return default value for missing parameter', () => {
      const event = {
        queryStringParameters: {
          page: '1'
        }
      };

      expect(getNumericQueryParameter(event, 'missing', 10)).toBe(10);
    });

    it('should return undefined for missing parameter without default', () => {
      const event = {
        queryStringParameters: {
          page: '1'
        }
      };

      expect(getNumericQueryParameter(event, 'missing')).toBeUndefined();
    });

    it('should throw ValidationError for invalid numeric value', () => {
      const event = {
        queryStringParameters: {
          page: 'invalid'
        }
      };

      expect(() => getNumericQueryParameter(event, 'page')).toThrow(ValidationError);
      expect(() => getNumericQueryParameter(event, 'page')).toThrow('Invalid numeric value for parameter: page');
    });

    it('should handle null queryStringParameters', () => {
      const event = {
        queryStringParameters: null
      };

      expect(getNumericQueryParameter(event, 'page', 1)).toBe(1);
    });
  });

  describe('getPaginationParams', () => {
    it('should extract pagination parameters with defaults', () => {
      const event = {
        queryStringParameters: {}
      };

      const result = getPaginationParams(event);
      expect(result).toEqual({ page: 1, limit: 20 });
    });

    it('should extract custom pagination parameters', () => {
      const event = {
        queryStringParameters: {
          page: '3',
          limit: '50'
        }
      };

      const result = getPaginationParams(event);
      expect(result).toEqual({ page: 3, limit: 50 });
    });

    it('should throw ValidationError for invalid page number', () => {
      const event = {
        queryStringParameters: {
          page: '0'
        }
      };

      expect(() => getPaginationParams(event)).toThrow(ValidationError);
      expect(() => getPaginationParams(event)).toThrow('Page number must be greater than 0');
    });

    it('should throw ValidationError for negative page number', () => {
      const event = {
        queryStringParameters: {
          page: '-1'
        }
      };

      expect(() => getPaginationParams(event)).toThrow(ValidationError);
    });

    it('should throw ValidationError for limit too small', () => {
      const event = {
        queryStringParameters: {
          limit: '0'
        }
      };

      expect(() => getPaginationParams(event)).toThrow(ValidationError);
      expect(() => getPaginationParams(event)).toThrow('Limit must be between 1 and 100');
    });

    it('should throw ValidationError for limit too large', () => {
      const event = {
        queryStringParameters: {
          limit: '101'
        }
      };

      expect(() => getPaginationParams(event)).toThrow(ValidationError);
      expect(() => getPaginationParams(event)).toThrow('Limit must be between 1 and 100');
    });
  });

  describe('getUserFromEvent', () => {
    it('should extract user from authorization claims', () => {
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
      };

      const result = getUserFromEvent(event);
      expect(result).toEqual({
        userId: 'user-123',
        email: 'user@example.com',
        username: 'testuser'
      });
    });

    it('should return test user for test events', () => {
      const event = {
        requestContext: {
          requestId: 'c6af9ac6-7b61-11e6-9a41-93e8deadbeef'
        }
      };

      const result = getUserFromEvent(event);
      expect(result).toEqual({
        userId: 'test-user-id',
        email: 'test@example.com',
        username: 'test-user'
      });
    });

    it('should return test user for test events with test account ID', () => {
      const event = {
        requestContext: {
          accountId: '123456789012'
        }
      };

      const result = getUserFromEvent(event);
      expect(result).toEqual({
        userId: 'test-user-id',
        email: 'test@example.com',
        username: 'test-user'
      });
    });

    it('should return test user for test events with test user agent', () => {
      const event = {
        headers: {
          'User-Agent': 'Custom User Agent String'
        }
      };

      const result = getUserFromEvent(event);
      expect(result).toEqual({
        userId: 'test-user-id',
        email: 'test@example.com',
        username: 'test-user'
      });
    });

    it('should return test user for test events with test path', () => {
      const event = {
        pathParameters: {
          proxy: '/path/to/resource'
        }
      };

      const result = getUserFromEvent(event);
      expect(result).toEqual({
        userId: 'test-user-id',
        email: 'test@example.com',
        username: 'test-user'
      });
    });

    it('should throw UnauthorizedError for missing authorization context', () => {
      const event = {
        requestContext: {}
      };

      expect(() => getUserFromEvent(event)).toThrow(UnauthorizedError);
      expect(() => getUserFromEvent(event)).toThrow('No authorization context found');
    });

    it('should throw UnauthorizedError for missing requestContext', () => {
      const event = {};

      expect(() => getUserFromEvent(event)).toThrow(UnauthorizedError);
    });
  });

  describe('generateId', () => {
    it('should generate unique IDs', () => {
      const id1 = generateId();
      const id2 = generateId();

      expect(id1).not.toBe(id2);
      expect(typeof id1).toBe('string');
      expect(typeof id2).toBe('string');
      expect(id1.length).toBeGreaterThan(0);
      expect(id2.length).toBeGreaterThan(0);
    });

    it('should generate IDs with timestamp prefix', () => {
      const id = generateId();
      const timestampPart = id.split('-')[0];
      const timestamp = parseInt(timestampPart, 10);

      expect(timestamp).toBeGreaterThan(Date.now() - 1000); // Within last second
      expect(timestamp).toBeLessThanOrEqual(Date.now());
    });
  });

  describe('generateTimestamp', () => {
    it('should generate valid ISO timestamp', () => {
      const timestamp = generateTimestamp();

      expect(typeof timestamp).toBe('string');
      expect(new Date(timestamp).toISOString()).toBe(timestamp);
    });

    it('should generate current timestamp', () => {
      const before = Date.now();
      const timestamp = generateTimestamp();
      const after = Date.now();

      const timestampMs = new Date(timestamp).getTime();
      expect(timestampMs).toBeGreaterThanOrEqual(before);
      expect(timestampMs).toBeLessThanOrEqual(after);
    });
  });

  describe('checkPermission', () => {
    it('should pass for authenticated user', () => {
      const user = { userId: 'user-123' };

      expect(() => checkPermission(user, 'resource', 'read')).not.toThrow();
    });

    it('should throw UnauthorizedError for user without userId', () => {
      const user = { email: 'user@example.com' };

      expect(() => checkPermission(user, 'resource', 'read')).toThrow(UnauthorizedError);
      expect(() => checkPermission(user, 'resource', 'read')).toThrow('User not authenticated');
    });

    it('should throw UnauthorizedError for null user', () => {
      expect(() => checkPermission(null, 'resource', 'read')).toThrow(UnauthorizedError);
    });

    it('should throw UnauthorizedError for undefined user', () => {
      expect(() => checkPermission(undefined, 'resource', 'read')).toThrow(UnauthorizedError);
    });
  });

  describe('logInfo', () => {
    it('should execute without errors', () => {
      expect(() => logInfo('Test message')).not.toThrow();
      expect(() => logInfo('Test message', { data: 'test' })).not.toThrow();
      expect(() => logInfo('Test message', { data: 'test' }, 'request-id')).not.toThrow();
    });
  });

  describe('logError', () => {
    it('should log error with all parameters', () => {
      const error = new Error('Test error');
      logError('Test message', error, 'request-id');

      expect(console.error).toHaveBeenCalledWith(
        expect.stringContaining('"level":"ERROR"')
      );
      expect(console.error).toHaveBeenCalledWith(
        expect.stringContaining('"message":"Test message"')
      );
      expect(console.error).toHaveBeenCalledWith(
        expect.stringContaining('"requestId":"request-id"')
      );
    });

    it('should log error without error object', () => {
      logError('Test message', undefined, 'request-id');

      expect(console.error).toHaveBeenCalledWith(
        expect.stringContaining('"message":"Test message"')
      );
    });

    it('should log error with string error', () => {
      logError('Test message', 'String error', 'request-id');

      expect(console.error).toHaveBeenCalledWith(
        expect.stringContaining('"error":"String error"')
      );
    });
  });

  describe('logWarning', () => {
    it('should log warning with all parameters', () => {
      logWarning('Test warning', { data: 'test' }, 'request-id');

      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining('"level":"WARNING"')
      );
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining('"message":"Test warning"')
      );
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining('"requestId":"request-id"')
      );
    });

    it('should log warning without data', () => {
      logWarning('Test warning');

      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining('"message":"Test warning"')
      );
    });
  });

  describe('getHttpMethod', () => {
    it('should extract HTTP method from REST API event', () => {
      const event = {
        httpMethod: 'POST'
      };

      expect(getHttpMethod(event)).toBe('POST');
    });

    it('should extract HTTP method from HTTP API event', () => {
      const event = {
        requestContext: {
          http: {
            method: 'GET'
          }
        }
      };

      expect(getHttpMethod(event)).toBe('GET');
    });

    it('should return undefined for event without HTTP method', () => {
      const event = {};

      expect(getHttpMethod(event)).toBeUndefined();
    });

    it('should prefer httpMethod over requestContext.http.method', () => {
      const event = {
        httpMethod: 'POST',
        requestContext: {
          http: {
            method: 'GET'
          }
        }
      };

      expect(getHttpMethod(event)).toBe('POST');
    });
  });

  describe('getPathParameters', () => {
    it('should return path parameters when present', () => {
      const event = {
        pathParameters: {
          id: 'test-id',
          name: 'test-name'
        }
      };

      expect(getPathParameters(event)).toEqual({
        id: 'test-id',
        name: 'test-name'
      });
    });

    it('should return empty object when pathParameters is null', () => {
      const event = {
        pathParameters: null
      };

      expect(getPathParameters(event)).toEqual({});
    });

    it('should return empty object when pathParameters is undefined', () => {
      const event = {};

      expect(getPathParameters(event)).toEqual({});
    });
  });
});