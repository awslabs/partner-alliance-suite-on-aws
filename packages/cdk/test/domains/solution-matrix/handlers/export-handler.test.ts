import { APIGatewayProxyEvent } from 'aws-lambda';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { exportHandler } from '../../../../src/domains/solution-matrix/handlers/export-handler';
import { ExportRequest, MatrixExportData, RoadmapExportData } from '../../../../src/domains/solution-matrix/types/export.types';

// Mock du MatrixPptxService

const mockGeneratePptx = vi.fn();
vi.mock('../../../../src/domains/solution-matrix/services/matrix-pptx.service', () => ({
  MatrixPptxService: vi.fn().mockImplementation(function() { return {
    generatePptx: mockGeneratePptx
  }; })
}));

// Mock context pour les tests
const mockContext = {} as any;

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

// Données de test
const mockMatrixData: MatrixExportData = {
  name: 'Test Matrix',
  description: 'Test description',
  verticals: ['Vertical 1', 'Vertical 2'],
  horizontals: ['Horizontal 1', 'Horizontal 2'],
  cells: [
    [
      {
        customTexts: ['Cell 1,1'],
        customNote: 'Note 1,1',
        linkedReferences: ['ref-1'],
        linkedOfferings: ['offer-1'],
        isEmpty: false
      },
      {
        customTexts: [],
        linkedReferences: [],
        linkedOfferings: [],
        isEmpty: true
      }
    ],
    [
      {
        customTexts: ['Cell 2,1'],
        linkedReferences: [],
        linkedOfferings: [],
        isEmpty: false
      },
      {
        customTexts: [],
        linkedReferences: [],
        linkedOfferings: [],
        isEmpty: true
      }
    ]
  ],
  status: 'published',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z'
};

const mockRoadmapData: RoadmapExportData = {
  startQuarter: 'Q1 2024',
  endQuarter: 'Q4 2024',
  quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
  workstreams: [
    {
      name: 'Workstream 1',
      color: '#FF5733',
      activities: [
        {
          name: 'Activity 1',
          description: 'Test activity',
          startQuarter: 'Q1 2024',
          endQuarter: 'Q2 2024',
          status: 'in-progress'
        }
      ],
      milestones: [
        {
          name: 'Milestone 1',
          description: 'Test milestone',
          quarter: 'Q2 2024',
          status: 'planned'
        }
      ]
    }
  ]
};

describe('Solution Matrix Export Handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset mock to return a default buffer
    mockGeneratePptx.mockResolvedValue(Buffer.from('default-mock-pptx-content'));
    // Mock console methods to avoid logs during tests
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  describe('exportHandler', () => {
    it('should return 405 for non-POST methods', async () => {
      const event = createAPIGatewayEvent('GET', '/solution-matrix/test-id/export/pptx', undefined, { id: 'test-id' });
      const result = await exportHandler(event, mockContext);

      expect(result.statusCode).toBe(405);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toBe('Method Not Allowed');
    });

    it('should return 400 when matrix ID is missing', async () => {
      const event = createAPIGatewayEvent('POST', '/solution-matrix/export/pptx');
      const result = await exportHandler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toBe('Matrix ID is required');
    });

    it('should return 400 when request body is missing', async () => {
      const event = createAPIGatewayEvent('POST', '/solution-matrix/test-id/export/pptx', undefined, { id: 'test-id' });
      const result = await exportHandler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toBe('Request body is required');
    });



    it('should validate export request and return 400 for missing matrix data', async () => {
      const invalidRequest = {
        options: { includeMatrix: true, includeRoadmap: false }
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-id/export/pptx',
        JSON.stringify(invalidRequest),
        { id: 'test-id' }
      );
      const result = await exportHandler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toBe('Matrix data is required');
    });

    it('should validate export request and return 400 for missing options', async () => {
      const invalidRequest = {
        matrixData: mockMatrixData
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-id/export/pptx',
        JSON.stringify(invalidRequest),
        { id: 'test-id' }
      );
      const result = await exportHandler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toBe('Export options are required');
    });

    it('should validate that at least one export option is selected', async () => {
      const invalidRequest: ExportRequest = {
        matrixData: mockMatrixData,
        options: { includeMatrix: false, includeRoadmap: false }
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-id/export/pptx',
        JSON.stringify(invalidRequest),
        { id: 'test-id' }
      );
      const result = await exportHandler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toBe('At least one export option (matrix or roadmap) must be selected');
    });

    it('should validate roadmap data when includeRoadmap is true', async () => {
      const invalidRequest: ExportRequest = {
        matrixData: mockMatrixData,
        options: { includeMatrix: false, includeRoadmap: true }
        // Missing roadmapData
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-id/export/pptx',
        JSON.stringify(invalidRequest),
        { id: 'test-id' }
      );
      const result = await exportHandler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toBe('Roadmap data is required when includeRoadmap is true');
    });

    it('should validate matrix data structure', async () => {
      const invalidMatrixData = {
        ...mockMatrixData,
        name: '', // Invalid empty name
      };

      const invalidRequest: ExportRequest = {
        matrixData: invalidMatrixData,
        options: { includeMatrix: true, includeRoadmap: false }
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-id/export/pptx',
        JSON.stringify(invalidRequest),
        { id: 'test-id' }
      );
      const result = await exportHandler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toBe('Invalid matrix data: name, verticals, and horizontals are required');
    });

    it('should validate that verticals and horizontals are arrays', async () => {
      const invalidMatrixData = {
        ...mockMatrixData,
        verticals: 'not-an-array' as any,
      };

      const invalidRequest: ExportRequest = {
        matrixData: invalidMatrixData,
        options: { includeMatrix: true, includeRoadmap: false }
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-id/export/pptx',
        JSON.stringify(invalidRequest),
        { id: 'test-id' }
      );
      const result = await exportHandler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toBe('Invalid matrix data: verticals and horizontals must be arrays');
    });

    it('should validate that verticals and horizontals are not empty', async () => {
      const invalidMatrixData = {
        ...mockMatrixData,
        verticals: [],
      };

      const invalidRequest: ExportRequest = {
        matrixData: invalidMatrixData,
        options: { includeMatrix: true, includeRoadmap: false }
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-id/export/pptx',
        JSON.stringify(invalidRequest),
        { id: 'test-id' }
      );
      const result = await exportHandler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toBe('Invalid matrix data: verticals and horizontals cannot be empty');
    });

    it('should validate roadmap data structure when present', async () => {
      const invalidRoadmapData = {
        ...mockRoadmapData,
        startQuarter: '', // Invalid empty startQuarter
      };

      const invalidRequest: ExportRequest = {
        matrixData: mockMatrixData,
        roadmapData: invalidRoadmapData,
        options: { includeMatrix: true, includeRoadmap: true }
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-id/export/pptx',
        JSON.stringify(invalidRequest),
        { id: 'test-id' }
      );
      const result = await exportHandler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toBe('Invalid roadmap data: startQuarter and endQuarter are required');
    });

    it('should validate that workstreams is an array', async () => {
      const invalidRoadmapData = {
        ...mockRoadmapData,
        workstreams: 'not-an-array' as any,
      };

      const invalidRequest: ExportRequest = {
        matrixData: mockMatrixData,
        roadmapData: invalidRoadmapData,
        options: { includeMatrix: true, includeRoadmap: true }
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-id/export/pptx',
        JSON.stringify(invalidRequest),
        { id: 'test-id' }
      );
      const result = await exportHandler(event, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toBe('Invalid roadmap data: workstreams must be an array');
    });

    it('should successfully generate PPTX for matrix only', async () => {
      const mockBuffer = Buffer.from('mock-pptx-content');
      mockGeneratePptx.mockResolvedValue(mockBuffer);

      const validRequest: ExportRequest = {
        matrixData: mockMatrixData,
        options: { includeMatrix: true, includeRoadmap: false }
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-id/export/pptx',
        JSON.stringify(validRequest),
        { id: 'test-id' }
      );
      const result = await exportHandler(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(result.headers).toBeDefined();
      expect(result.headers!['Content-Type']).toBe('application/vnd.openxmlformats-officedocument.presentationml.presentation');
      expect(result.headers!['Content-Disposition']).toContain('attachment; filename=');
      expect(result.headers!['Content-Disposition']).toContain('Test_Matrix_matrice_');
      expect(result.headers!['Content-Disposition']).toContain('.pptx');
      expect(result.isBase64Encoded).toBe(true);
      expect(result.body).toBe(mockBuffer.toString('base64'));
      expect(mockGeneratePptx).toHaveBeenCalledWith(mockMatrixData, undefined, validRequest.options);
    });

    it('should successfully generate PPTX for matrix and roadmap', async () => {
      const mockBuffer = Buffer.from('mock-pptx-content-full');
      mockGeneratePptx.mockResolvedValue(mockBuffer);

      const validRequest: ExportRequest = {
        matrixData: mockMatrixData,
        roadmapData: mockRoadmapData,
        options: { includeMatrix: true, includeRoadmap: true }
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-id/export/pptx',
        JSON.stringify(validRequest),
        { id: 'test-id' }
      );
      const result = await exportHandler(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(result.headers).toBeDefined();
      expect(result.headers!['Content-Disposition']).toContain('Test_Matrix_complet_');
      expect(mockGeneratePptx).toHaveBeenCalledWith(mockMatrixData, mockRoadmapData, validRequest.options);
    });

    it('should successfully generate PPTX for roadmap only', async () => {
      const mockBuffer = Buffer.from('mock-pptx-roadmap-only');
      mockGeneratePptx.mockResolvedValue(mockBuffer);

      const validRequest: ExportRequest = {
        matrixData: mockMatrixData,
        roadmapData: mockRoadmapData,
        options: { includeMatrix: false, includeRoadmap: true }
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-id/export/pptx',
        JSON.stringify(validRequest),
        { id: 'test-id' }
      );
      const result = await exportHandler(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(result.headers).toBeDefined();
      expect(result.headers!['Content-Disposition']).toContain('Test_Matrix_roadmap_');
      expect(mockGeneratePptx).toHaveBeenCalledWith(mockMatrixData, mockRoadmapData, validRequest.options);
    });

    it('should return 413 when generated file is too large', async () => {
      // Créer un buffer de plus de 10MB
      const largeBuffer = Buffer.alloc(11 * 1024 * 1024, 'x'); // 11MB
      mockGeneratePptx.mockResolvedValue(largeBuffer);

      const validRequest: ExportRequest = {
        matrixData: mockMatrixData,
        options: { includeMatrix: true, includeRoadmap: false }
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-id/export/pptx',
        JSON.stringify(validRequest),
        { id: 'test-id' }
      );
      const result = await exportHandler(event, mockContext);

      expect(result.statusCode).toBe(413);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toBe('Generated file is too large (>10MB)');
    });

    it('should handle PPTX generation errors', async () => {
      mockGeneratePptx.mockRejectedValue(new Error('PPTX generation failed'));

      const validRequest: ExportRequest = {
        matrixData: mockMatrixData,
        options: { includeMatrix: true, includeRoadmap: false }
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-id/export/pptx',
        JSON.stringify(validRequest),
        { id: 'test-id' }
      );
      const result = await exportHandler(event, mockContext);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error.message).toBe('An unexpected error occurred');
    });

    it('should sanitize matrix name in filename', async () => {
      const mockBuffer = Buffer.from('mock-pptx-content');
      mockGeneratePptx.mockResolvedValue(mockBuffer);

      const matrixWithSpecialChars = {
        ...mockMatrixData,
        name: 'Test Matrix / With Special & Characters!'
      };

      const validRequest: ExportRequest = {
        matrixData: matrixWithSpecialChars,
        options: { includeMatrix: true, includeRoadmap: false }
      };

      const event = createAPIGatewayEvent(
        'POST',
        '/solution-matrix/test-id/export/pptx',
        JSON.stringify(validRequest),
        { id: 'test-id' }
      );
      const result = await exportHandler(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(result.headers).toBeDefined();
      expect(result.headers!['Content-Disposition']).toContain('Test_Matrix___With_Special___Characters__matrice_');
    });
  });

  describe('exportHandler - OPTIONS', () => {
    it('should handle OPTIONS requests for CORS preflight', async () => {
      const event = createAPIGatewayEvent('OPTIONS', '/solution-matrix/test-id/export/pptx');
      const result = await exportHandler(event, mockContext);

      expect(result.statusCode).toBe(200);
      expect(result.headers).toBeDefined();
      expect(result.headers!['Access-Control-Allow-Origin']).toBe('*');
      expect(result.headers!['Access-Control-Allow-Methods']).toBe('GET,POST,PUT,DELETE,OPTIONS,PATCH');
      expect(result.headers!['Access-Control-Allow-Headers']).toContain('Content-Type');
      expect(result.body).toBe('');
    });
  });
});
