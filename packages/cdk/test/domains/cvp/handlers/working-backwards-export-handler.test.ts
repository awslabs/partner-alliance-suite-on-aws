import { APIGatewayProxyEvent } from 'aws-lambda';
import { workingBackwardsExportHandler, workingBackwardsExportOptionsHandler } from '../../../../src/domains/cvp/handlers/working-backwards-export-handler';
import type { WorkingBackwardsExportRequest } from '../../../../src/domains/cvp/types/working-backwards-export.types';
import type { WorkingBackwardsAnalysis, WorkingBackwardsPostIt } from '../../../../src/shared/types/index';

// Mock du service PPTX
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../../src/domains/cvp/services/working-backwards-pptx.service', () => {
  return {
    WorkingBackwardsPptxService: vi.fn().mockImplementation(function() { return {
      generatePptx: vi.fn().mockResolvedValue(Buffer.from('fake-pptx-content'))
    }; })
  };
});

describe('Working Backwards Export Handler', () => {
  const mockAnalysisData: WorkingBackwardsAnalysis = {
    id: 'test-analysis-id',
    cvpId: 'test-cvp-id',
    title: 'Test Working Backwards Analysis',
    description: 'Une analyse de test',
    currentStep: 'customer',
    status: 'draft',
    createdAt: '2024-01-15T10:00:00Z',
    updatedAt: '2024-01-15T15:30:00Z',
    createdBy: 'test-user'
  };

  const mockPostItsData: WorkingBackwardsPostIt[] = [
    {
      id: 'postit-1',
      analysisId: 'test-analysis-id',
      question: 'customer',
      content: 'Client cible défini',
      votes: 5,
      position: { x: 100, y: 200 },
      createdAt: '2024-01-15T10:30:00Z',
      updatedAt: '2024-01-15T10:30:00Z',
      createdBy: 'test-user'
    },
    {
      id: 'postit-2',
      analysisId: 'test-analysis-id',
      question: 'problem',
      content: 'Problème identifié',
      votes: 3,
      position: { x: 150, y: 250 },
      createdAt: '2024-01-15T11:00:00Z',
      updatedAt: '2024-01-15T11:00:00Z',
      createdBy: 'test-user'
    }
  ];

  const mockExportRequest: WorkingBackwardsExportRequest = {
    analysisData: mockAnalysisData,
    postItsData: mockPostItsData,
    options: {
      includeVotes: true,
      includeConnections: false
    }
  };

  describe('workingBackwardsExportHandler', () => {
    it('should export PPTX successfully', async () => {
      const event: APIGatewayProxyEvent = {
        httpMethod: 'POST',
        path: '/cvp/test-cvp-id/working-backwards/export',
        pathParameters: { id: 'test-cvp-id' },
        queryStringParameters: null,
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(mockExportRequest),
        multiValueHeaders: {},
        multiValueQueryStringParameters: null,
        stageVariables: null,
        requestContext: {
          accountId: 'test-account',
          apiId: 'test-api',
          protocol: 'HTTP/1.1',
          httpMethod: 'POST',
          path: '/cvp/test-cvp-id/working-backwards/export',
          stage: 'test',
          requestId: 'test-request-id',
          requestTime: '2024-01-15T10:00:00Z',
          requestTimeEpoch: 1705312800000,
          authorizer: {},
          identity: {
            cognitoIdentityPoolId: null,
            accountId: null,
            cognitoIdentityId: null,
            caller: null,
            sourceIp: '127.0.0.1',
            principalOrgId: null,
            accessKey: null,
            cognitoAuthenticationType: null,
            cognitoAuthenticationProvider: null,
            userArn: null,
            userAgent: 'test-agent',
            user: null,
            apiKey: null,
            apiKeyId: null,
            clientCert: null
          },
          resourceId: 'test-resource',
          resourcePath: '/cvp/{id}/working-backwards/export'
        },
        resource: '/cvp/{id}/working-backwards/export',
        isBase64Encoded: false
      };

      const result = await workingBackwardsExportHandler(event);

      expect(result.statusCode).toBe(200);
      expect(result.headers).toBeDefined();
      expect(result.headers!['Content-Type']).toBe('application/vnd.openxmlformats-officedocument.presentationml.presentation');
      expect(result.headers!['Content-Disposition']).toContain('attachment');
      expect(result.headers!['Content-Disposition']).toContain('.pptx');
      expect(result.isBase64Encoded).toBe(true);
      expect(result.body).toBeTruthy();
    });

    it('should return 400 for missing CVP ID', async () => {
      const event: APIGatewayProxyEvent = {
        httpMethod: 'POST',
        path: '/cvp/working-backwards/export',
        pathParameters: null,
        queryStringParameters: null,
        headers: {},
        body: JSON.stringify(mockExportRequest),
        multiValueHeaders: {},
        multiValueQueryStringParameters: null,
        stageVariables: null,
        requestContext: {} as any,
        resource: '',
        isBase64Encoded: false
      };

      const result = await workingBackwardsExportHandler(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('CVP ID is required');
    });

    it('should return 405 for wrong HTTP method', async () => {
      const event: APIGatewayProxyEvent = {
        httpMethod: 'GET',
        path: '/cvp/test-cvp-id/working-backwards/export',
        pathParameters: { id: 'test-cvp-id' },
        queryStringParameters: null,
        headers: {},
        body: null,
        multiValueHeaders: {},
        multiValueQueryStringParameters: null,
        stageVariables: null,
        requestContext: {} as any,
        resource: '',
        isBase64Encoded: false
      };

      const result = await workingBackwardsExportHandler(event);

      expect(result.statusCode).toBe(405);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Method Not Allowed');
    });

    it('should return 400 for missing request body', async () => {
      const event: APIGatewayProxyEvent = {
        httpMethod: 'POST',
        path: '/cvp/test-cvp-id/working-backwards/export',
        pathParameters: { id: 'test-cvp-id' },
        queryStringParameters: null,
        headers: {},
        body: null,
        multiValueHeaders: {},
        multiValueQueryStringParameters: null,
        stageVariables: null,
        requestContext: {} as any,
        resource: '',
        isBase64Encoded: false
      };

      const result = await workingBackwardsExportHandler(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Request body is required');
    });

    it('should return 400 for invalid request body', async () => {
      const invalidRequest = {
        analysisData: null,
        postItsData: mockPostItsData,
        options: {}
      };

      const event: APIGatewayProxyEvent = {
        httpMethod: 'POST',
        path: '/cvp/test-cvp-id/working-backwards/export',
        pathParameters: { id: 'test-cvp-id' },
        queryStringParameters: null,
        headers: {},
        body: JSON.stringify(invalidRequest),
        multiValueHeaders: {},
        multiValueQueryStringParameters: null,
        stageVariables: null,
        requestContext: {} as any,
        resource: '',
        isBase64Encoded: false
      };

      const result = await workingBackwardsExportHandler(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Analysis data is required');
    });

    it('should return 400 for invalid post-its data', async () => {
      const invalidRequest = {
        analysisData: mockAnalysisData,
        postItsData: 'invalid-data',
        options: {}
      };

      const event: APIGatewayProxyEvent = {
        httpMethod: 'POST',
        path: '/cvp/test-cvp-id/working-backwards/export',
        pathParameters: { id: 'test-cvp-id' },
        queryStringParameters: null,
        headers: {},
        body: JSON.stringify(invalidRequest),
        multiValueHeaders: {},
        multiValueQueryStringParameters: null,
        stageVariables: null,
        requestContext: {} as any,
        resource: '',
        isBase64Encoded: false
      };

      const result = await workingBackwardsExportHandler(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Post-its data must be an array');
    });

    it('should return 400 for missing analysis title', async () => {
      const invalidAnalysis = {
        ...mockAnalysisData,
        title: ''
      };

      const invalidRequest = {
        analysisData: invalidAnalysis,
        postItsData: mockPostItsData,
        options: {}
      };

      const event: APIGatewayProxyEvent = {
        httpMethod: 'POST',
        path: '/cvp/test-cvp-id/working-backwards/export',
        pathParameters: { id: 'test-cvp-id' },
        queryStringParameters: null,
        headers: {},
        body: JSON.stringify(invalidRequest),
        multiValueHeaders: {},
        multiValueQueryStringParameters: null,
        stageVariables: null,
        requestContext: {} as any,
        resource: '',
        isBase64Encoded: false
      };

      const result = await workingBackwardsExportHandler(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Analysis title is required');
    });

    it('should generate correct filename', async () => {
      const event: APIGatewayProxyEvent = {
        httpMethod: 'POST',
        path: '/cvp/test-cvp-id/working-backwards/export',
        pathParameters: { id: 'test-cvp-id' },
        queryStringParameters: null,
        headers: {},
        body: JSON.stringify(mockExportRequest),
        multiValueHeaders: {},
        multiValueQueryStringParameters: null,
        stageVariables: null,
        requestContext: {} as any,
        resource: '',
        isBase64Encoded: false
      };

      const result = await workingBackwardsExportHandler(event);

      expect(result.statusCode).toBe(200);
      expect(result.headers).toBeDefined();
      expect(result.headers!['Content-Disposition']).toMatch(/Working_Backwards_.*\.pptx/);
      
      // Vérifier que le nom de fichier contient la date
      const today = new Date().toISOString().split('T')[0];
      expect(result.headers!['Content-Disposition']).toContain(today);
    });
  });

  describe('workingBackwardsExportOptionsHandler', () => {
    it('should handle OPTIONS request for CORS', async () => {
      const event: APIGatewayProxyEvent = {
        httpMethod: 'OPTIONS',
        path: '/cvp/test-cvp-id/working-backwards/export',
        pathParameters: { id: 'test-cvp-id' },
        queryStringParameters: null,
        headers: {},
        body: null,
        multiValueHeaders: {},
        multiValueQueryStringParameters: null,
        stageVariables: null,
        requestContext: {} as any,
        resource: '',
        isBase64Encoded: false
      };

      const result = await workingBackwardsExportOptionsHandler(event);

      expect(result.statusCode).toBe(200);
      expect(result.headers).toBeDefined();
      expect(result.headers!['Access-Control-Allow-Origin']).toBe('*');
      expect(result.headers!['Access-Control-Allow-Methods']).toContain('POST');
      expect(result.headers!['Access-Control-Allow-Methods']).toContain('OPTIONS');
      expect(result.body).toBe('');
    });
  });

  // Coverage Placeholders supprimés - voir COVERAGE-IMPROVEMENTS-2025-10-20.md
});