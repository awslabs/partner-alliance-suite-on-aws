import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { swotExportHandler, swotExportOptionsHandler } from '../../../../src/domains/business-plan/handlers/swot-export-handler';
import { SwotPptxService } from '../../../../src/domains/business-plan/services/swot-pptx.service';

// Mock the SwotPptxService
import { beforeEach, describe, expect, it, test, vi } from 'vitest';

vi.mock('../../../../src/domains/business-plan/services/swot-pptx.service');
const MockSwotPptxService = SwotPptxService as jest.MockedClass<typeof SwotPptxService>;

describe('SWOT Export Handler', () => {
  let mockEvent: APIGatewayProxyEvent;
  let mockGeneratePptx: jest.Mock;

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Setup mock for SwotPptxService
    mockGeneratePptx = vi.fn();
    MockSwotPptxService.mockImplementation(function() { return {
      generatePptx: mockGeneratePptx
    } as any; });

    // Base event structure
    mockEvent = {
      httpMethod: 'POST',
      path: '/business-plans/bp-123/swot-export/pptx',
      pathParameters: { id: 'bp-123' },
      headers: {},
      multiValueHeaders: {},
      queryStringParameters: null,
      multiValueQueryStringParameters: null,
      body: JSON.stringify({
        businessPlanData: {
          title: 'Test Business Plan',
          id: 'bp-123'
        },
        swotItemsData: [
          { type: 'strength', content: 'Strong team' },
          { type: 'weakness', content: 'Limited budget' }
        ],
        options: {
          includeAnalysis: true
        }
      }),
      isBase64Encoded: false,
      requestContext: {} as any,
      resource: '',
      stageVariables: null
    };
  });

  describe('swotExportHandler', () => {
    it('should handle OPTIONS request correctly', async () => {
      // Arrange
      mockEvent.httpMethod = 'OPTIONS';

      // Act
      const result = await swotExportHandler(mockEvent);

      // Assert
      expect(result.statusCode).toBe(200);
      expect(result.headers).toEqual({
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
        'Access-Control-Allow-Methods': 'POST,OPTIONS'
      });
      expect(result.body).toBe('');
    });

    it('should return 405 for non-POST/OPTIONS methods', async () => {
      // Arrange
      mockEvent.httpMethod = 'GET';

      // Act
      const result = await swotExportHandler(mockEvent);

      // Assert
      expect(result.statusCode).toBe(405);
      expect(JSON.parse(result.body)).toEqual({
        success: false,
        error: 'Method Not Allowed'
      });
    });

    it('should return 400 when business plan ID is missing', async () => {
      // Arrange
      mockEvent.pathParameters = null;

      // Act
      const result = await swotExportHandler(mockEvent);

      // Assert
      expect(result.statusCode).toBe(400);
      expect(JSON.parse(result.body)).toEqual({
        success: false,
        error: 'Business Plan ID is required'
      });
    });

    it('should return 400 when request body is missing', async () => {
      // Arrange
      mockEvent.body = null;

      // Act
      const result = await swotExportHandler(mockEvent);

      // Assert
      expect(result.statusCode).toBe(400);
      expect(JSON.parse(result.body)).toEqual({
        success: false,
        error: 'Request body is required'
      });
    });

    it('should return 400 when business plan data is missing', async () => {
      // Arrange
      mockEvent.body = JSON.stringify({
        swotItemsData: []
      });

      // Act
      const result = await swotExportHandler(mockEvent);

      // Assert
      expect(result.statusCode).toBe(400);
      expect(JSON.parse(result.body)).toEqual({
        success: false,
        error: 'Business Plan data is required'
      });
    });

    it('should return 400 when SWOT items data is missing', async () => {
      // Arrange
      mockEvent.body = JSON.stringify({
        businessPlanData: {
          title: 'Test Business Plan',
          id: 'bp-123'
        }
      });

      // Act
      const result = await swotExportHandler(mockEvent);

      // Assert
      expect(result.statusCode).toBe(400);
      expect(JSON.parse(result.body)).toEqual({
        success: false,
        error: 'SWOT items data is required'
      });
    });

    it('should return 400 when SWOT items data is not an array', async () => {
      // Arrange
      mockEvent.body = JSON.stringify({
        businessPlanData: {
          title: 'Test Business Plan',
          id: 'bp-123'
        },
        swotItemsData: 'not an array'
      });

      // Act
      const result = await swotExportHandler(mockEvent);

      // Assert
      expect(result.statusCode).toBe(400);
      expect(JSON.parse(result.body)).toEqual({
        success: false,
        error: 'SWOT items data must be an array'
      });
    });

    it('should return 400 when business plan title is missing', async () => {
      // Arrange
      mockEvent.body = JSON.stringify({
        businessPlanData: {
          id: 'bp-123'
          // title missing
        },
        swotItemsData: []
      });

      // Act
      const result = await swotExportHandler(mockEvent);

      // Assert
      expect(result.statusCode).toBe(400);
      expect(JSON.parse(result.body)).toEqual({
        success: false,
        error: 'Business Plan title is required'
      });
    });

    it('should generate PPTX successfully with valid request', async () => {
      // Arrange
      const mockBuffer = Buffer.from('mock-pptx-content');
      mockGeneratePptx.mockResolvedValue(mockBuffer);

      // Act
      const result = await swotExportHandler(mockEvent);

      // Assert
      expect(result.statusCode).toBe(200);
      expect(result.headers).toEqual({
        'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'Content-Disposition': expect.stringMatching(/^attachment; filename="SWOT_Analysis_Test_Business_Plan_\d{4}-\d{2}-\d{2}\.pptx"$/),
        'Content-Length': mockBuffer.length.toString(),
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
        'Access-Control-Allow-Methods': 'POST,OPTIONS'
      });
      expect(result.body).toBe(mockBuffer.toString('base64'));
      expect(result.isBase64Encoded).toBe(true);

      expect(mockGeneratePptx).toHaveBeenCalledWith(
        { title: 'Test Business Plan', id: 'bp-123' },
        [
          { type: 'strength', content: 'Strong team' },
          { type: 'weakness', content: 'Limited budget' }
        ],
        { includeAnalysis: true }
      );
    });

    it('should return 413 when generated file is too large', async () => {
      // Arrange
      const largeBuffer = Buffer.alloc(11 * 1024 * 1024); // 11MB
      mockGeneratePptx.mockResolvedValue(largeBuffer);

      // Act
      const result = await swotExportHandler(mockEvent);

      // Assert
      expect(result.statusCode).toBe(413);
      expect(JSON.parse(result.body)).toEqual({
        success: false,
        error: 'Generated file is too large (>10MB)'
      });
    });

    it('should handle PPTX generation errors', async () => {
      // Arrange
      const mockError = new Error('PPTX generation failed');
      mockGeneratePptx.mockRejectedValue(mockError);

      // Act
      const result = await swotExportHandler(mockEvent);

      // Assert
      expect(result.statusCode).toBe(500);
      expect(JSON.parse(result.body)).toEqual({
        success: false,
        error: 'Internal server error: PPTX generation failed'
      });
    });

    it('should handle JSON parsing errors', async () => {
      // Arrange
      mockEvent.body = 'invalid json';

      // Act
      const result = await swotExportHandler(mockEvent);

      // Assert
      expect(result.statusCode).toBe(500);
      expect(JSON.parse(result.body).success).toBe(false);
      expect(JSON.parse(result.body).error).toContain('Internal server error:');
    });

    it('should generate correct filename with special characters', async () => {
      // Arrange
      const mockBuffer = Buffer.from('mock-pptx-content');
      mockGeneratePptx.mockResolvedValue(mockBuffer);
      
      mockEvent.body = JSON.stringify({
        businessPlanData: {
          title: 'Test Plan with Special @#$% Characters!',
          id: 'bp-123'
        },
        swotItemsData: []
      });

      // Act
      const result = await swotExportHandler(mockEvent);

      // Assert
      expect(result.statusCode).toBe(200);
      expect(result.headers!['Content-Disposition']).toMatch(
        /^attachment; filename="SWOT_Analysis_Test_Plan_with_Special______Characters__\d{4}-\d{2}-\d{2}\.pptx"$/
      );
    });
  });

  describe('swotExportOptionsHandler', () => {
    it('should return correct CORS headers for OPTIONS request', async () => {
      // Arrange
      mockEvent.httpMethod = 'OPTIONS';

      // Act
      const result = await swotExportOptionsHandler(mockEvent);

      // Assert
      expect(result.statusCode).toBe(200);
      expect(result.headers).toEqual({
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
        'Access-Control-Allow-Methods': 'POST,OPTIONS'
      });
      expect(result.body).toBe('');
    });
  });
});