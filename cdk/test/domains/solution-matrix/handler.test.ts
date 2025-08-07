import { handler } from '../../../src/domains/solution-matrix/handler';
import { APIGatewayProxyEvent, Context } from 'aws-lambda';

// Mock des variables d'environnement
process.env.SOLUTION_MATRIX_TABLE_NAME = 'test-solution-matrix';
process.env.CUSTOMER_REFERENCES_TABLE_NAME = 'test-customer-references';
process.env.PACKAGED_OFFERINGS_TABLE_NAME = 'test-packaged-offerings';

// Test basique pour vérifier que le handler fonctionne
describe('Solution Matrix Handler', () => {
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
    done: () => {},
    fail: () => {},
    succeed: () => {}
  };

  test('should handle direct Lambda test event', async () => {
    const testEvent = {
      test: true,
      message: 'Direct test event'
    };

    const result = await handler(testEvent as any, mockContext);
    
    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body);
    expect(body.success).toBe(true);
    expect(body.data.message).toBe('Solution Matrix Lambda function is working correctly');
    expect(body.data.functionName).toBe('solution-matrix');
  });

  test('should handle OPTIONS request (CORS)', async () => {
    const optionsEvent: Partial<APIGatewayProxyEvent> = {
      httpMethod: 'OPTIONS',
      path: '/solution-matrix',
      headers: {},
      pathParameters: null,
      queryStringParameters: null,
      body: null,
      requestContext: {
        requestId: 'test-request-id',
        httpMethod: 'OPTIONS',
        path: '/solution-matrix'
      } as any
    };

    const result = await handler(optionsEvent as APIGatewayProxyEvent, mockContext);
    
    expect(result.statusCode).toBe(200);
    expect(result.headers).toHaveProperty('Access-Control-Allow-Origin');
    expect(result.headers).toHaveProperty('Access-Control-Allow-Methods');
    expect(result.headers).toHaveProperty('Access-Control-Allow-Headers');
  });

  test('should return method not allowed for unsupported method', async () => {
    const invalidEvent: Partial<APIGatewayProxyEvent> = {
      httpMethod: 'PATCH',
      path: '/solution-matrix',
      headers: {},
      pathParameters: null,
      queryStringParameters: null,
      body: null,
      requestContext: {
        requestId: 'test-request-id',
        httpMethod: 'PATCH',
        path: '/solution-matrix'
      } as any
    };

    const result = await handler(invalidEvent as APIGatewayProxyEvent, mockContext);
    
    expect(result.statusCode).toBe(405);
    const body = JSON.parse(result.body);
    expect(body.success).toBe(false);
    expect(body.error.code).toBe('METHOD_NOT_ALLOWED');
  });
});