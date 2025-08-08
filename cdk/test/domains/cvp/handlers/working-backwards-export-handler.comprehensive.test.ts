import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { 
  workingBackwardsExportHandler,
  workingBackwardsExportOptionsHandler
} from '../../../../src/domains/cvp/handlers/working-backwards-export-handler';
import type { WorkingBackwardsExportRequest } from '../../../../src/domains/cvp/types/working-backwards-export.types';
import type { WorkingBackwardsAnalysis, WorkingBackwardsPostIt, WorkingBackwardsQuestion } from '../../../../src/shared/types/index';

// Mock du service PPTX
const mockGeneratePptx = jest.fn();
jest.mock('../../../../src/domains/cvp/services/working-backwards-pptx.service', () => ({
  WorkingBackwardsPptxService: jest.fn().mockImplementation(() => ({
    generatePptx: mockGeneratePptx
  }))
}));

describe('Working Backwards Export Handler - Comprehensive Tests', () => {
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

  // Mock data pour les tests
  const mockAnalysisData: WorkingBackwardsAnalysis = {
    id: 'analysis-1',
    title: 'Test Working Backwards Analysis',
    description: 'Test analysis for comprehensive testing',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    cvpId: 'cvp-1',
    currentStep: 'customer' as WorkingBackwardsQuestion,
    status: 'draft'
  };

  const mockPostItsData: WorkingBackwardsPostIt[] = [
    {
      id: 'postit-1',
      content: 'Customer need 1',
      question: 'customer' as WorkingBackwardsQuestion,
      votes: 5,
      position: { x: 100, y: 100 },
      stackChildren: [],
      stackOrder: 0,
      connectionsRight: ['postit-2'],
      connectionsLeft: [],
      analysisId: 'analysis-1',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z'
    },
    {
      id: 'postit-2',
      content: 'Problem statement',
      question: 'problem' as WorkingBackwardsQuestion,
      votes: 3,
      position: { x: 200, y: 100 },
      stackChildren: [],
      stackOrder: 0,
      connectionsRight: [],
      connectionsLeft: ['postit-1'],
      analysisId: 'analysis-1',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z'
    }
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    // Mock console methods to avoid noise in tests
    jest.spyOn(console, 'log').mockImplementation();
    jest.spyOn(console, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Successful PPTX Generation', () => {
    it('should generate PPTX successfully with valid data', async () => {
      const mockPptxBuffer = Buffer.from('mock-pptx-content');
      mockGeneratePptx.mockResolvedValue(mockPptxBuffer);

      const validRequest: WorkingBackwardsExportRequest = {
        analysisData: mockAnalysisData,
        postItsData: mockPostItsData,
        options: {}
      };

      const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(validRequest));
      const response = await workingBackwardsExportHandler(event);

      expect(response.statusCode).toBe(200);
      expect(response.headers!['Content-Type']).toBe('application/vnd.openxmlformats-officedocument.presentationml.presentation');
      expect(response.headers!['Content-Disposition']).toContain('attachment; filename=');
      expect(response.headers!['Content-Disposition']).toContain('.pptx');
      expect(response.headers!['Content-Length']).toBe(mockPptxBuffer.length.toString());
      expect(response.isBase64Encoded).toBe(true);
      expect(response.body).toBe(mockPptxBuffer.toString('base64'));

      expect(mockGeneratePptx).toHaveBeenCalledWith(
        mockAnalysisData,
        mockPostItsData,
        {}
      );
    });

    it('should generate PPTX with custom options', async () => {
      const mockPptxBuffer = Buffer.from('mock-pptx-content-with-options');
      mockGeneratePptx.mockResolvedValue(mockPptxBuffer);

      const customOptions = {
        includeConnections: true,
        theme: 'dark'
      };

      const validRequest: WorkingBackwardsExportRequest = {
        analysisData: mockAnalysisData,
        postItsData: mockPostItsData,
        options: customOptions
      };

      const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(validRequest));
      const response = await workingBackwardsExportHandler(event);

      expect(response.statusCode).toBe(200);
      expect(mockGeneratePptx).toHaveBeenCalledWith(
        mockAnalysisData,
        mockPostItsData,
        customOptions
      );
    });

    it('should generate PPTX with empty post-its array', async () => {
      const mockPptxBuffer = Buffer.from('mock-pptx-empty');
      mockGeneratePptx.mockResolvedValue(mockPptxBuffer);

      const validRequest: WorkingBackwardsExportRequest = {
        analysisData: mockAnalysisData,
        postItsData: [],
        options: {}
      };

      const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(validRequest));
      const response = await workingBackwardsExportHandler(event);

      expect(response.statusCode).toBe(200);
      expect(mockGeneratePptx).toHaveBeenCalledWith(
        mockAnalysisData,
        [],
        {}
      );
    });

    it('should include proper CORS headers in success response', async () => {
      const mockPptxBuffer = Buffer.from('mock-pptx-content');
      mockGeneratePptx.mockResolvedValue(mockPptxBuffer);

      const validRequest: WorkingBackwardsExportRequest = {
        analysisData: mockAnalysisData,
        postItsData: mockPostItsData,
        options: {}
      };

      const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(validRequest));
      const response = await workingBackwardsExportHandler(event);

      expect(response.headers!['Access-Control-Allow-Origin']).toBe('*');
      expect(response.headers!['Access-Control-Allow-Headers']).toBe('Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token');
      expect(response.headers!['Access-Control-Allow-Methods']).toBe('POST,OPTIONS');
    });
  });

  describe('File Name Generation', () => {
    it('should generate proper filename with sanitized title', async () => {
      const mockPptxBuffer = Buffer.from('mock-pptx-content');
      mockGeneratePptx.mockResolvedValue(mockPptxBuffer);

      const analysisWithSpecialChars: WorkingBackwardsAnalysis = {
        ...mockAnalysisData,
        title: 'Test Analysis with Special @#$%^&*() Characters!'
      };

      const validRequest: WorkingBackwardsExportRequest = {
        analysisData: analysisWithSpecialChars,
        postItsData: mockPostItsData,
        options: {}
      };

      const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(validRequest));
      const response = await workingBackwardsExportHandler(event);

      expect(response.statusCode).toBe(200);
      const contentDisposition = response.headers!['Content-Disposition'];
      expect(contentDisposition).toContain('Working_Backwards_');
      expect(contentDisposition).toContain('.pptx');
      expect(contentDisposition).not.toContain('@#$%^&*()');
    });

    it('should include current date in filename', async () => {
      const mockPptxBuffer = Buffer.from('mock-pptx-content');
      mockGeneratePptx.mockResolvedValue(mockPptxBuffer);

      const validRequest: WorkingBackwardsExportRequest = {
        analysisData: mockAnalysisData,
        postItsData: mockPostItsData,
        options: {}
      };

      const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(validRequest));
      const response = await workingBackwardsExportHandler(event);

      expect(response.statusCode).toBe(200);
      const contentDisposition = response.headers!['Content-Disposition'];
      const currentDate = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      expect(contentDisposition).toContain(currentDate);
    });

    it('should handle very long titles', async () => {
      const mockPptxBuffer = Buffer.from('mock-pptx-content');
      mockGeneratePptx.mockResolvedValue(mockPptxBuffer);

      const analysisWithLongTitle: WorkingBackwardsAnalysis = {
        ...mockAnalysisData,
        title: 'A'.repeat(200) // Very long title
      };

      const validRequest: WorkingBackwardsExportRequest = {
        analysisData: analysisWithLongTitle,
        postItsData: mockPostItsData,
        options: {}
      };

      const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(validRequest));
      const response = await workingBackwardsExportHandler(event);

      expect(response.statusCode).toBe(200);
      const contentDisposition = response.headers!['Content-Disposition'];
      expect(contentDisposition).toContain('Working_Backwards_');
      expect(contentDisposition).toContain('.pptx');
    });
  });

  describe('File Size Validation', () => {
    it('should return 413 when generated file is too large', async () => {
      // Create a buffer larger than 10MB
      const largePptxBuffer = Buffer.alloc(11 * 1024 * 1024, 'x'); // 11MB
      mockGeneratePptx.mockResolvedValue(largePptxBuffer);

      const validRequest: WorkingBackwardsExportRequest = {
        analysisData: mockAnalysisData,
        postItsData: mockPostItsData,
        options: {}
      };

      const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(validRequest));
      const response = await workingBackwardsExportHandler(event);

      expect(response.statusCode).toBe(413);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Generated file is too large (>10MB)');
    });

    it('should handle file exactly at 10MB limit', async () => {
      // Create a buffer exactly 10MB
      const exactLimitBuffer = Buffer.alloc(10 * 1024 * 1024, 'x'); // Exactly 10MB
      mockGeneratePptx.mockResolvedValue(exactLimitBuffer);

      const validRequest: WorkingBackwardsExportRequest = {
        analysisData: mockAnalysisData,
        postItsData: mockPostItsData,
        options: {}
      };

      const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(validRequest));
      const response = await workingBackwardsExportHandler(event);

      expect(response.statusCode).toBe(200);
      expect(response.headers!['Content-Length']).toBe(exactLimitBuffer.length.toString());
    });

    it('should handle very small files', async () => {
      const smallPptxBuffer = Buffer.from('small');
      mockGeneratePptx.mockResolvedValue(smallPptxBuffer);

      const validRequest: WorkingBackwardsExportRequest = {
        analysisData: mockAnalysisData,
        postItsData: mockPostItsData,
        options: {}
      };

      const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(validRequest));
      const response = await workingBackwardsExportHandler(event);

      expect(response.statusCode).toBe(200);
      expect(response.headers!['Content-Length']).toBe(smallPptxBuffer.length.toString());
    });
  });

  describe('Error Handling', () => {
    it('should handle PPTX generation service errors', async () => {
      mockGeneratePptx.mockRejectedValue(new Error('PPTX generation failed'));

      const validRequest: WorkingBackwardsExportRequest = {
        analysisData: mockAnalysisData,
        postItsData: mockPostItsData,
        options: {}
      };

      const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(validRequest));
      const response = await workingBackwardsExportHandler(event);

      expect(response.statusCode).toBe(500);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Internal server error: PPTX generation failed');
    });

    it('should handle service initialization errors', async () => {
      mockGeneratePptx.mockRejectedValue(new Error('Service initialization failed'));

      const validRequest: WorkingBackwardsExportRequest = {
        analysisData: mockAnalysisData,
        postItsData: mockPostItsData,
        options: {}
      };

      const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(validRequest));
      const response = await workingBackwardsExportHandler(event);

      expect(response.statusCode).toBe(500);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Internal server error: Service initialization failed');
    });

    it('should handle malformed JSON in request body', async () => {
      const event = createEvent('POST', { id: 'cvp-1' }, 'invalid json');
      const response = await workingBackwardsExportHandler(event);

      expect(response.statusCode).toBe(500);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Internal server error');
    });

    it('should handle unknown errors gracefully', async () => {
      mockGeneratePptx.mockRejectedValue(new Error());

      const validRequest: WorkingBackwardsExportRequest = {
        analysisData: mockAnalysisData,
        postItsData: mockPostItsData,
        options: {}
      };

      const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(validRequest));
      const response = await workingBackwardsExportHandler(event);

      expect(response.statusCode).toBe(500);
      const body = parseResponse(response);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Internal server error');
    });

    it('should include CORS headers in error responses', async () => {
      mockGeneratePptx.mockRejectedValue(new Error('Test error'));

      const validRequest: WorkingBackwardsExportRequest = {
        analysisData: mockAnalysisData,
        postItsData: mockPostItsData,
        options: {}
      };

      const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(validRequest));
      const response = await workingBackwardsExportHandler(event);

      expect(response.statusCode).toBe(500);
      expect(response.headers!['Access-Control-Allow-Origin']).toBe('*');
      expect(response.headers!['Access-Control-Allow-Headers']).toBe('Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token');
      expect(response.headers!['Access-Control-Allow-Methods']).toBe('POST,OPTIONS');
    });
  });

  describe('Advanced Validation Scenarios', () => {
    it('should handle analysis data with missing optional fields', async () => {
      const mockPptxBuffer = Buffer.from('mock-pptx-content');
      mockGeneratePptx.mockResolvedValue(mockPptxBuffer);

      const minimalAnalysisData: WorkingBackwardsAnalysis = {
        id: 'analysis-1',
        title: 'Minimal Analysis',
        // Missing description, dates, etc.
        cvpId: 'cvp-1',
        currentStep: 'customer' as WorkingBackwardsQuestion,
        status: 'draft',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      };

      const validRequest: WorkingBackwardsExportRequest = {
        analysisData: minimalAnalysisData,
        postItsData: mockPostItsData,
        options: {}
      };

      const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(validRequest));
      const response = await workingBackwardsExportHandler(event);

      expect(response.statusCode).toBe(200);
      expect(mockGeneratePptx).toHaveBeenCalledWith(
        minimalAnalysisData,
        mockPostItsData,
        {}
      );
    });

    it('should handle post-its with complex data structures', async () => {
      const mockPptxBuffer = Buffer.from('mock-pptx-content');
      mockGeneratePptx.mockResolvedValue(mockPptxBuffer);

      const complexPostIts: WorkingBackwardsPostIt[] = [
        {
          ...mockPostItsData[0],
          stackChildren: ['child-1', 'child-2'],
          connectionsRight: ['postit-2', 'postit-3'],
          connectionsLeft: ['postit-0']
        }
      ];

      const validRequest: WorkingBackwardsExportRequest = {
        analysisData: mockAnalysisData,
        postItsData: complexPostIts,
        options: {}
      };

      const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(validRequest));
      const response = await workingBackwardsExportHandler(event);

      expect(response.statusCode).toBe(200);
      expect(mockGeneratePptx).toHaveBeenCalledWith(
        mockAnalysisData,
        complexPostIts,
        {}
      );
    });

    it('should handle large number of post-its', async () => {
      const mockPptxBuffer = Buffer.from('mock-pptx-content');
      mockGeneratePptx.mockResolvedValue(mockPptxBuffer);

      const manyPostIts: WorkingBackwardsPostIt[] = Array.from({ length: 100 }, (_, i) => ({
        id: `postit-${i}`,
        content: `Post-it content ${i}`,
        question: ['customer', 'problem', 'big_idea', 'validation', 'experience'][i % 5] as WorkingBackwardsQuestion,
        votes: i,
        position: { x: i * 10, y: i * 10 },
        stackChildren: [],
        stackOrder: 0,
        connectionsRight: [],
        connectionsLeft: [],
        analysisId: 'analysis-1',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      }));

      const validRequest: WorkingBackwardsExportRequest = {
        analysisData: mockAnalysisData,
        postItsData: manyPostIts,
        options: {}
      };

      const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(validRequest));
      const response = await workingBackwardsExportHandler(event);

      expect(response.statusCode).toBe(200);
      expect(mockGeneratePptx).toHaveBeenCalledWith(
        mockAnalysisData,
        manyPostIts,
        {}
      );
    });
  });

  describe('OPTIONS Handler Extended Tests', () => {
    it('should handle OPTIONS with different path parameters', async () => {
      const event = createEvent('OPTIONS', { id: 'different-cvp-id' });
      const response = await workingBackwardsExportOptionsHandler(event);

      expect(response.statusCode).toBe(200);
      expect(response.body).toBe('');
      expect(response.headers!['Access-Control-Allow-Origin']).toBe('*');
    });

    it('should handle OPTIONS without path parameters', async () => {
      const event = createEvent('OPTIONS');
      const response = await workingBackwardsExportOptionsHandler(event);

      expect(response.statusCode).toBe(200);
      expect(response.body).toBe('');
      expect(response.headers!['Access-Control-Allow-Origin']).toBe('*');
    });

    it('should return consistent CORS headers', async () => {
      const event = createEvent('OPTIONS', { id: 'cvp-1' });
      const response = await workingBackwardsExportOptionsHandler(event);

      expect(response.headers!['Access-Control-Allow-Headers']).toBe('Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token');
      expect(response.headers!['Access-Control-Allow-Methods']).toBe('POST,OPTIONS');
    });
  });

  describe('Logging and Debugging', () => {
    it('should log request details on successful generation', async () => {
      const mockPptxBuffer = Buffer.from('mock-pptx-content');
      mockGeneratePptx.mockResolvedValue(mockPptxBuffer);

      const validRequest: WorkingBackwardsExportRequest = {
        analysisData: mockAnalysisData,
        postItsData: mockPostItsData,
        options: {}
      };

      const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(validRequest));
      await workingBackwardsExportHandler(event);

      expect(console.log).toHaveBeenCalledWith(
        'Working Backwards export handler called:',
        expect.objectContaining({
          httpMethod: 'POST',
          path: '/export',
          pathParameters: { id: 'cvp-1' }
        })
      );
    });

    it('should log error details on failure', async () => {
      mockGeneratePptx.mockRejectedValue(new Error('Test error'));

      const validRequest: WorkingBackwardsExportRequest = {
        analysisData: mockAnalysisData,
        postItsData: mockPostItsData,
        options: {}
      };

      const event = createEvent('POST', { id: 'cvp-1' }, JSON.stringify(validRequest));
      await workingBackwardsExportHandler(event);

      expect(console.error).toHaveBeenCalledWith(
        'Error in Working Backwards export handler:',
        expect.objectContaining({
          error: 'Test error',
          cvpId: 'cvp-1'
        })
      );
    });
  });
});