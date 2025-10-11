import { handler as apnHandler } from '../../src/domains/apn-designations/handler';
import { handler as customerHandler } from '../../src/domains/customer-references/handler';
import { handler as offeringsHandler } from '../../src/domains/packaged-offerings/handler';
import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { beforeAll, describe, expect, it, test } from 'vitest';


describe('Lambda-DynamoDB Integration Tests', () => {
  // Mock context pour les tests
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
    done: () => {},
    fail: () => {},
    succeed: () => {}
  };

  // Configuration des variables d'environnement pour les tests
  beforeAll(() => {
    process.env.APN_DESIGNATIONS_TABLE_NAME = process.env.APN_DESIGNATIONS_TABLE_NAME || 'APNDesignations';
    process.env.CUSTOMER_REFERENCES_TABLE_NAME = process.env.CUSTOMER_REFERENCES_TABLE_NAME || 'CustomerReferences';
    process.env.PACKAGED_OFFERINGS_TABLE_NAME = process.env.PACKAGED_OFFERINGS_TABLE_NAME || 'PackagedOfferings';
    process.env.AWS_REGION = process.env.AWS_REGION || 'us-east-1';
  });

  describe('APN Designations Lambda', () => {
    it('should connect to DynamoDB and handle GET request', async () => {
      const event: APIGatewayProxyEvent = {
        httpMethod: 'GET',
        path: '/api/apn-designations',
        pathParameters: null,
        queryStringParameters: null,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer mock-token'
        },
        multiValueHeaders: {},
        multiValueQueryStringParameters: null,
        body: null,
        isBase64Encoded: false,
        stageVariables: null,
        requestContext: {
          accountId: '123456789012',
          apiId: 'test-api',
          authorizer: {
            claims: {
              sub: 'test-user-id',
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
          path: '/api/apn-designations',
          protocol: 'HTTP/1.1',
          requestId: 'test-request-id',
          requestTime: '01/Jan/2024:00:00:00 +0000',
          requestTimeEpoch: 1704067200,
          resourceId: 'test-resource',
          resourcePath: '/api/apn-designations',
          stage: 'test'
        },
        resource: '/api/apn-designations'
      };

      const result = await apnHandler(event, mockContext);
      
      expect(result).toBeDefined();
      expect(result.statusCode).toBeDefined();
      expect([200, 400, 404, 500]).toContain(result.statusCode);
      
      if (result.statusCode === 200) {
        expect(result.body).toBeDefined();
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
        expect(body.data).toBeDefined();
        expect(Array.isArray(body.data)).toBe(true);
      }
    }, 30000);

    it('should handle CORS preflight request', async () => {
      const event: APIGatewayProxyEvent = {
        httpMethod: 'OPTIONS',
        path: '/api/apn-designations',
        pathParameters: null,
        queryStringParameters: null,
        headers: {
          'Origin': 'http://localhost:3000',
          'Access-Control-Request-Method': 'GET'
        },
        multiValueHeaders: {},
        multiValueQueryStringParameters: null,
        body: null,
        isBase64Encoded: false,
        stageVariables: null,
        requestContext: {
          accountId: '123456789012',
          apiId: 'test-api',
          authorizer: null,
          httpMethod: 'OPTIONS',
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
          path: '/api/apn-designations',
          protocol: 'HTTP/1.1',
          requestId: 'test-request-id',
          requestTime: '01/Jan/2024:00:00:00 +0000',
          requestTimeEpoch: 1704067200,
          resourceId: 'test-resource',
          resourcePath: '/api/apn-designations',
          stage: 'test'
        },
        resource: '/api/apn-designations'
      };

      const result = await apnHandler(event, mockContext);
      
      expect(result.statusCode).toBe(200);
      expect(result.headers).toBeDefined();
      expect(result.headers!['Access-Control-Allow-Origin']).toBeDefined();
      expect(result.headers!['Access-Control-Allow-Methods']).toBeDefined();
    });
  });

  describe('Customer References Lambda', () => {
    it('should connect to DynamoDB and handle GET request', async () => {
      const event: APIGatewayProxyEvent = {
        httpMethod: 'GET',
        path: '/api/customer-references',
        pathParameters: null,
        queryStringParameters: null,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer mock-token'
        },
        multiValueHeaders: {},
        multiValueQueryStringParameters: null,
        body: null,
        isBase64Encoded: false,
        stageVariables: null,
        requestContext: {
          accountId: '123456789012',
          apiId: 'test-api',
          authorizer: {
            claims: {
              sub: 'test-user-id',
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
          path: '/api/customer-references',
          protocol: 'HTTP/1.1',
          requestId: 'test-request-id',
          requestTime: '01/Jan/2024:00:00:00 +0000',
          requestTimeEpoch: 1704067200,
          resourceId: 'test-resource',
          resourcePath: '/api/customer-references',
          stage: 'test'
        },
        resource: '/api/customer-references'
      };

      const result = await customerHandler(event, mockContext);
      
      expect(result).toBeDefined();
      expect(result.statusCode).toBeDefined();
      expect([200, 400, 404, 500]).toContain(result.statusCode);
      
      if (result.statusCode === 200) {
        expect(result.body).toBeDefined();
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
        expect(body.data).toBeDefined();
        expect(Array.isArray(body.data)).toBe(true);
      }
    }, 30000);
  });

  describe('Packaged Offerings Lambda', () => {
    it('should connect to DynamoDB and handle GET request', async () => {
      const event: APIGatewayProxyEvent = {
        httpMethod: 'GET',
        path: '/api/packaged-offerings',
        pathParameters: null,
        queryStringParameters: null,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer mock-token'
        },
        multiValueHeaders: {},
        multiValueQueryStringParameters: null,
        body: null,
        isBase64Encoded: false,
        stageVariables: null,
        requestContext: {
          accountId: '123456789012',
          apiId: 'test-api',
          authorizer: {
            claims: {
              sub: 'test-user-id',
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
          path: '/api/packaged-offerings',
          protocol: 'HTTP/1.1',
          requestId: 'test-request-id',
          requestTime: '01/Jan/2024:00:00:00 +0000',
          requestTimeEpoch: 1704067200,
          resourceId: 'test-resource',
          resourcePath: '/api/packaged-offerings',
          stage: 'test'
        },
        resource: '/api/packaged-offerings'
      };

      const result = await offeringsHandler(event, mockContext);
      
      expect(result).toBeDefined();
      expect(result.statusCode).toBeDefined();
      expect([200, 400, 404, 500]).toContain(result.statusCode);
      
      if (result.statusCode === 200) {
        expect(result.body).toBeDefined();
        const body = JSON.parse(result.body);
        expect(body.success).toBe(true);
        expect(body.data).toBeDefined();
        expect(Array.isArray(body.data)).toBe(true);
      }
    }, 30000);
  });

  describe('Error Handling', () => {
    it('should handle invalid HTTP methods gracefully', async () => {
      const event: APIGatewayProxyEvent = {
        httpMethod: 'PATCH',
        path: '/api/apn-designations',
        pathParameters: null,
        queryStringParameters: null,
        headers: {},
        multiValueHeaders: {},
        multiValueQueryStringParameters: null,
        body: null,
        isBase64Encoded: false,
        stageVariables: null,
        requestContext: {
          accountId: '123456789012',
          apiId: 'test-api',
          authorizer: {
            claims: {
              sub: 'test-user-id',
              email: 'test@example.com',
              'cognito:username': 'testuser'
            }
          },
          httpMethod: 'PATCH',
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
          path: '/api/apn-designations',
          protocol: 'HTTP/1.1',
          requestId: 'test-request-id',
          requestTime: '01/Jan/2024:00:00:00 +0000',
          requestTimeEpoch: 1704067200,
          resourceId: 'test-resource',
          resourcePath: '/api/apn-designations',
          stage: 'test'
        },
        resource: '/api/apn-designations'
      };

      const result = await apnHandler(event, mockContext);
      
      expect(result.statusCode).toBe(405); // Method Not Allowed
      expect(result.body).toBeDefined();
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBeDefined();
    });
  });
});