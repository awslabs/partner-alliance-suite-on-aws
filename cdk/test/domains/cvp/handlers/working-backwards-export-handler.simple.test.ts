import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { describe, expect, it, test } from 'vitest';
import {
  workingBackwardsExportHandler,
  workingBackwardsExportOptionsHandler
} from '../../../../src/domains/cvp/handlers/working-backwards-export-handler';

describe('Working Backwards Export Handler - Simple Tests', () => {
  // Helper pour créer un événement API Gateway
  const createEvent = (
    httpMethod: string,
    pathParameters: Record<string, string> = {},
    body: string | null = null
  ): APIGatewayProxyEvent => ({
    httpMethod,
    pathParameters,
    body,
    path: '/export',
    resource: '/export',
    headers: {},
    multiValueHeaders: {},
    queryStringParameters: null,
    multiValueQueryStringParameters: null,
    requestContext: {} as any,
    stageVariables: null,
    isBase64Encoded: false
  });

  // Helper pour parser la réponse JSON
  const parseResponse = (response: APIGatewayProxyResult) => {
    return JSON.parse(response.body);
  };

  describe('workingBackwardsExportHandler', () => {
    describe('Validation errors', () => {
      it('should return 405 for non-POST methods', async () => {
        const event = createEvent('GET', { id: 'cvp-1' });
        const response = await workingBackwardsExportHandler(event);

        expect(response.statusCode).toBe(405);
        const body = parseResponse(response);
        expect(body.success).toBe(false);
        expect(body.error).toBe('Method Not Allowed');
      });

      it('should return 400 when CVP ID is missing', async () => {
        const validExportRequest = {
          analysisData: { title: 'Test' },
          postItsData: []
        };
        const event = createEvent('POST', {}, JSON.stringify(validExportRequest));
        const response = await workingBackwardsExportHandler(event);

        expect(response.statusCode).toBe(400);
        const body = parseResponse(response);
        expect(body.success).toBe(false);
        expect(body.error).toBe('CVP ID is required');
      });

      it('should return 400 when request body is missing', async () => {
        const event = createEvent('POST', { id: 'cvp-1' });
        const response = await workingBackwardsExportHandler(event);

        expect(response.statusCode).toBe(400);
        const body = parseResponse(response);
        expect(body.success).toBe(false);
        expect(body.error).toBe('Request body is required');
      });

      it('should return 400 when analysis data is missing', async () => {
        const invalidRequest = {
          postItsData: [],
          options: {}
        };

        const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(invalidRequest));
        const response = await workingBackwardsExportHandler(event);

        expect(response.statusCode).toBe(400);
        const body = parseResponse(response);
        expect(body.success).toBe(false);
        expect(body.error).toBe('Analysis data is required');
      });

      it('should return 400 when post-its data is missing', async () => {
        const invalidRequest = {
          analysisData: { title: 'Test' },
          options: {}
        };

        const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(invalidRequest));
        const response = await workingBackwardsExportHandler(event);

        expect(response.statusCode).toBe(400);
        const body = parseResponse(response);
        expect(body.success).toBe(false);
        expect(body.error).toBe('Post-its data is required');
      });

      it('should return 400 when post-its data is not an array', async () => {
        const invalidRequest = {
          analysisData: { title: 'Test' },
          postItsData: 'not an array',
          options: {}
        };

        const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(invalidRequest));
        const response = await workingBackwardsExportHandler(event);

        expect(response.statusCode).toBe(400);
        const body = parseResponse(response);
        expect(body.success).toBe(false);
        expect(body.error).toBe('Post-its data must be an array');
      });

      it('should return 400 when analysis title is missing', async () => {
        const invalidRequest = {
          analysisData: {
            id: 'analysis-1',
            description: 'Test description',
            cvpId: 'cvp-1'
            // title missing
          },
          postItsData: [],
          options: {}
        };

        const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(invalidRequest));
        const response = await workingBackwardsExportHandler(event);

        expect(response.statusCode).toBe(400);
        const body = parseResponse(response);
        expect(body.success).toBe(false);
        expect(body.error).toBe('Analysis title is required');
      });
    });

    describe('CORS headers', () => {
      it('should include proper CORS headers in error response', async () => {
        const event = createEvent('GET', { id: 'cvp-1' });
        const response = await workingBackwardsExportHandler(event);

        expect(response.headers!['Access-Control-Allow-Origin']).toBe('*');
        expect(response.headers!['Access-Control-Allow-Headers']).toBe('Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token');
        expect(response.headers!['Access-Control-Allow-Methods']).toBe('POST,OPTIONS');
      });
    });
  });

  describe('workingBackwardsExportOptionsHandler', () => {
    it('should handle OPTIONS request for CORS preflight', async () => {
      const event = createEvent('OPTIONS', { id: 'cvp-1' });
      const response = await workingBackwardsExportOptionsHandler(event);

      expect(response.statusCode).toBe(200);
      expect(response.body).toBe('');
      expect(response.headers!['Access-Control-Allow-Origin']).toBe('*');
      expect(response.headers!['Access-Control-Allow-Headers']).toBe('Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token');
      expect(response.headers!['Access-Control-Allow-Methods']).toBe('POST,OPTIONS');
    });
  });
});