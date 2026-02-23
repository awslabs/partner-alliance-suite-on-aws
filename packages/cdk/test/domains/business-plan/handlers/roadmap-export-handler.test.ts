import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { handler } from '../../../../src/domains/business-plan/handlers/roadmap-export-handler';
import { RoadmapPptxService } from '../../../../src/domains/business-plan/services/roadmap-pptx.service';

// Mock du service PPTX
import { beforeEach, describe, expect, it, test, vi } from 'vitest';

vi.mock('../../../../src/domains/business-plan/services/roadmap-pptx.service');
const mockRoadmapPptxService = {
  generatePptx: vi.fn()
};
(RoadmapPptxService as jest.Mock).mockImplementation(function() { return mockRoadmapPptxService; });

// Mock des variables d'environnement
process.env.BUSINESS_PLANS_TABLE_NAME = 'test-business-plans-table';

describe('Roadmap Export Handler', () => {
  let mockContext: Context;
  let mockRoadmapData: any;

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Reset the service mock implementation
    (RoadmapPptxService as jest.Mock).mockImplementation(function() { return mockRoadmapPptxService; });
    
    mockContext = {
      awsRequestId: 'test-request-id',
      functionName: 'test-function',
      functionVersion: '1',
      invokedFunctionArn: 'test-arn',
      memoryLimitInMB: '128',
      getRemainingTimeInMillis: () => 30000,
      callbackWaitsForEmptyEventLoop: false,
      logGroupName: 'test-log-group',
      logStreamName: 'test-log-stream',
      identity: undefined,
      clientContext: undefined,
      done: vi.fn(),
      fail: vi.fn(),
      succeed: vi.fn()
    };

    mockRoadmapData = {
      startQuarter: 'Q1 2024',
      endQuarter: 'Q4 2024',
      workstreams: [
        {
          id: 'workstream-1',
          name: 'Workstream 1',
          description: 'First workstream',
          activities: [
            {
              id: 'activity-1',
              name: 'Activity 1',
              description: 'First activity',
              startDate: '2024-01-01',
              endDate: '2024-03-31'
            }
          ]
        },
        {
          id: 'workstream-2',
          name: 'Workstream 2',
          description: 'Second workstream',
          activities: [
            {
              id: 'activity-2',
              name: 'Activity 2',
              description: 'Second activity',
              startDate: '2024-04-01',
              endDate: '2024-06-30'
            }
          ]
        }
      ],
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z'
    };
  });

  describe('OPTIONS Request (CORS)', () => {
    it('should handle OPTIONS request for CORS', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'OPTIONS',
        path: '/business-plans/test-id/roadmap-export/pptx',
        pathParameters: { id: 'test-id' }
      };
      
      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(200);
      expect(result.headers).toHaveProperty('Access-Control-Allow-Origin');
      expect(result.headers).toHaveProperty('Access-Control-Allow-Methods');
      expect(result.headers).toHaveProperty('Access-Control-Allow-Headers');
    });
  });

  describe('POST /business-plans/{id}/roadmap-export/pptx', () => {
    it('should export roadmap to PPTX successfully', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/business-plans/test-id/roadmap-export/pptx',
        pathParameters: { id: 'test-id' },
        body: JSON.stringify({
          roadmapData: mockRoadmapData,
          businessPlanName: 'Test Business Plan',
          options: {
            customTitle: 'Custom Roadmap Export'
          }
        })
      };

      const mockPptxBuffer = Buffer.from('mock-pptx-content');
      mockRoadmapPptxService.generatePptx.mockResolvedValue(mockPptxBuffer);
      
      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(200);
      expect(mockRoadmapPptxService.generatePptx).toHaveBeenCalledWith(
        mockRoadmapData,
        'Test Business Plan',
        { customTitle: 'Custom Roadmap Export' }
      );
      expect(result.headers?.['Content-Type']).toBe('application/vnd.openxmlformats-officedocument.presentationml.presentation');
      expect(result.headers?.['Content-Disposition']).toContain('attachment');
      expect(result.isBase64Encoded).toBe(true);
    });

    it('should return error when no body provided', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/business-plans/test-id/roadmap-export/pptx',
        pathParameters: { id: 'test-id' },
        body: null
      };

      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Request body is required');
    });

    it('should handle roadmap with empty workstreams', async () => {
      const emptyRoadmapData = {
        startQuarter: 'Q1 2024',
        endQuarter: 'Q4 2024',
        workstreams: [],
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      };

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/business-plans/test-id/roadmap-export/pptx',
        pathParameters: { id: 'test-id' },
        body: JSON.stringify({
          roadmapData: emptyRoadmapData,
          businessPlanName: 'Test Business Plan'
        })
      };

      const mockPptxBuffer = Buffer.from('mock-pptx-content');
      mockRoadmapPptxService.generatePptx.mockResolvedValue(mockPptxBuffer);
      
      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(200);
      expect(mockRoadmapPptxService.generatePptx).toHaveBeenCalledWith(
        emptyRoadmapData,
        'Test Business Plan',
        {}
      );
    });

    it('should handle invalid JSON in request body', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/business-plans/test-id/roadmap-export/pptx',
        pathParameters: { id: 'test-id' },
        body: 'invalid json'
      };

      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('JSON');
    });

    it('should handle missing path parameters', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/business-plans//roadmap-export/pptx',
        pathParameters: null,
        body: JSON.stringify({})
      };

      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Business Plan ID is required');
    });

    it('should validate roadmap data structure', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/business-plans/test-id/roadmap-export/pptx',
        pathParameters: { id: 'test-id' },
        body: JSON.stringify({
          roadmapData: null,
          businessPlanName: 'Test Business Plan'
        })
      };

      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Roadmap data is required');
    });

    it('should validate business plan name', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/business-plans/test-id/roadmap-export/pptx',
        pathParameters: { id: 'test-id' },
        body: JSON.stringify({
          roadmapData: mockRoadmapData,
          businessPlanName: null
        })
      };

      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Business plan name is required');
    });

    it('should validate roadmap quarters', async () => {
      const invalidRoadmapData = {
        startQuarter: null,
        endQuarter: null,
        workstreams: []
      };

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/business-plans/test-id/roadmap-export/pptx',
        pathParameters: { id: 'test-id' },
        body: JSON.stringify({
          roadmapData: invalidRoadmapData,
          businessPlanName: 'Test Business Plan'
        })
      };

      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('startQuarter and endQuarter are required');
    });

    it('should validate workstreams array', async () => {
      const invalidRoadmapData = {
        startQuarter: 'Q1 2024',
        endQuarter: 'Q4 2024',
        workstreams: 'not an array'
      };

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/business-plans/test-id/roadmap-export/pptx',
        pathParameters: { id: 'test-id' },
        body: JSON.stringify({
          roadmapData: invalidRoadmapData,
          businessPlanName: 'Test Business Plan'
        })
      };

      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('workstreams must be an array');
    });
  });

  describe('Method Not Allowed', () => {
    it('should return method not allowed for GET requests', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'GET',
        path: '/business-plans/test-id/roadmap-export/pptx',
        pathParameters: { id: 'test-id' }
      };
      
      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(405);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('Method Not Allowed');
    });

    it('should return method not allowed for PUT requests', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'PUT',
        path: '/business-plans/test-id/roadmap-export/pptx',
        pathParameters: { id: 'test-id' }
      };
      
      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(405);
    });

    it('should return method not allowed for DELETE requests', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'DELETE',
        path: '/business-plans/test-id/roadmap-export/pptx',
        pathParameters: { id: 'test-id' }
      };
      
      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(405);
    });
  });

  describe('Error Handling', () => {
    it('should handle PPTX generation errors', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/business-plans/test-id/roadmap-export/pptx',
        pathParameters: { id: 'test-id' },
        body: JSON.stringify({
          roadmapData: mockRoadmapData,
          businessPlanName: 'Test Business Plan'
        })
      };

      mockRoadmapPptxService.generatePptx.mockRejectedValue(new Error('PPTX generation failed'));
      
      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('An unexpected error occurred');
    });

    it('should handle service instantiation errors', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/business-plans/test-id/roadmap-export/pptx',
        pathParameters: { id: 'test-id' },
        body: JSON.stringify({
          roadmapData: mockRoadmapData,
          businessPlanName: 'Test Business Plan'
        })
      };

      // Mock constructor to throw error
      (RoadmapPptxService as jest.Mock).mockImplementation(function() {
        throw new Error('Service initialization failed');
      });
      
      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error.message).toContain('An unexpected error occurred');
    });
  });

  describe('Export Options Validation', () => {
    it('should handle export with custom title', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/business-plans/test-id/roadmap-export/pptx',
        pathParameters: { id: 'test-id' },
        body: JSON.stringify({
          roadmapData: mockRoadmapData,
          businessPlanName: 'Test Business Plan',
          options: {
            customTitle: 'My Custom Roadmap Title'
          }
        })
      };

      const mockPptxBuffer = Buffer.from('mock-pptx-content');
      mockRoadmapPptxService.generatePptx.mockResolvedValue(mockPptxBuffer);
      
      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(200);
      expect(mockRoadmapPptxService.generatePptx).toHaveBeenCalledWith(
        mockRoadmapData,
        'Test Business Plan',
        { customTitle: 'My Custom Roadmap Title' }
      );
    });

    it('should handle export without options', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/business-plans/test-id/roadmap-export/pptx',
        pathParameters: { id: 'test-id' },
        body: JSON.stringify({
          roadmapData: mockRoadmapData,
          businessPlanName: 'Test Business Plan'
        })
      };

      const mockPptxBuffer = Buffer.from('mock-pptx-content');
      mockRoadmapPptxService.generatePptx.mockResolvedValue(mockPptxBuffer);
      
      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(200);
      expect(mockRoadmapPptxService.generatePptx).toHaveBeenCalledWith(
        mockRoadmapData,
        'Test Business Plan',
        {}
      );
    });

    it('should handle very long custom titles', async () => {
      const longTitle = 'A'.repeat(1000); // Very long title
      
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/business-plans/test-id/roadmap-export/pptx',
        pathParameters: { id: 'test-id' },
        body: JSON.stringify({
          roadmapData: mockRoadmapData,
          businessPlanName: 'Test Business Plan',
          options: {
            customTitle: longTitle
          }
        })
      };

      const mockPptxBuffer = Buffer.from('mock-pptx-content');
      mockRoadmapPptxService.generatePptx.mockResolvedValue(mockPptxBuffer);
      
      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(200);
      expect(mockRoadmapPptxService.generatePptx).toHaveBeenCalledWith(
        mockRoadmapData,
        'Test Business Plan',
        { customTitle: longTitle }
      );
    });
  });

  describe('Performance and Memory', () => {
    it('should handle large roadmaps efficiently', async () => {
      // Create a roadmap with many workstreams and activities
      const largeRoadmap = {
        startQuarter: 'Q1 2024',
        endQuarter: 'Q4 2026',
        workstreams: Array.from({ length: 50 }, (_, i) => ({
          id: `workstream-${i}`,
          name: `Workstream ${i}`,
          description: `Description for workstream ${i}`,
          activities: Array.from({ length: 20 }, (_, j) => ({
            id: `activity-${i}-${j}`,
            name: `Activity ${i}-${j}`,
            description: `Description for activity ${i}-${j}`,
            startDate: '2024-01-01',
            endDate: '2024-12-31'
          }))
        })),
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      };

      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/business-plans/test-id/roadmap-export/pptx',
        pathParameters: { id: 'test-id' },
        body: JSON.stringify({
          roadmapData: largeRoadmap,
          businessPlanName: 'Large Business Plan'
        })
      };

      const mockPptxBuffer = Buffer.from('mock-large-pptx-content');
      mockRoadmapPptxService.generatePptx.mockResolvedValue(mockPptxBuffer);
      
      const startTime = Date.now();
      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      const endTime = Date.now();
      
      expect(result.statusCode).toBe(200);
      expect(endTime - startTime).toBeLessThan(30000); // Should complete within 30 seconds
      expect(mockRoadmapPptxService.generatePptx).toHaveBeenCalledWith(
        largeRoadmap,
        'Large Business Plan',
        {}
      );
    });

    it('should handle concurrent export requests', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/business-plans/test-id/roadmap-export/pptx',
        pathParameters: { id: 'test-id' },
        body: JSON.stringify({
          roadmapData: mockRoadmapData,
          businessPlanName: 'Test Business Plan'
        })
      };

      const mockPptxBuffer = Buffer.from('mock-pptx-content');
      mockRoadmapPptxService.generatePptx.mockResolvedValue(mockPptxBuffer);

      // Make multiple concurrent requests
      const promises = [
        handler(event as APIGatewayProxyEvent, mockContext),
        handler(event as APIGatewayProxyEvent, mockContext),
        handler(event as APIGatewayProxyEvent, mockContext)
      ];

      const results = await Promise.all(promises);

      results.forEach(result => {
        expect(result.statusCode).toBe(200);
      });

      expect(mockRoadmapPptxService.generatePptx).toHaveBeenCalledTimes(3);
    });
  });

  describe('File Name Generation', () => {
    it('should generate proper file names', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/business-plans/test-id/roadmap-export/pptx',
        pathParameters: { id: 'test-id' },
        body: JSON.stringify({
          roadmapData: mockRoadmapData,
          businessPlanName: 'Test Business Plan with Special Characters!@#$%'
        })
      };

      const mockPptxBuffer = Buffer.from('mock-pptx-content');
      mockRoadmapPptxService.generatePptx.mockResolvedValue(mockPptxBuffer);
      
      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(200);
      expect(result.headers?.['Content-Disposition']).toMatch(/attachment; filename=".*\.pptx"/);
      // Should sanitize special characters in filename
      expect(result.headers?.['Content-Disposition']).not.toContain('!@#$%');
    });

    it('should include custom title in filename', async () => {
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'POST',
        path: '/business-plans/test-id/roadmap-export/pptx',
        pathParameters: { id: 'test-id' },
        body: JSON.stringify({
          roadmapData: mockRoadmapData,
          businessPlanName: 'Test Business Plan',
          options: {
            customTitle: 'Custom Export Title'
          }
        })
      };

      const mockPptxBuffer = Buffer.from('mock-pptx-content');
      mockRoadmapPptxService.generatePptx.mockResolvedValue(mockPptxBuffer);
      
      const result = await handler(event as APIGatewayProxyEvent, mockContext);
      
      expect(result.statusCode).toBe(200);
      expect(result.headers?.['Content-Disposition']).toContain('Custom_Export_Title');
    });
  });
});