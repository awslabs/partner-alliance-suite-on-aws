import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { SwotItem, BusinessPlan, CreateSwotItemRequest, UpdateSwotItemRequest } from '../../../src/shared/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Use vi.hoisted to ensure mocks are created before they're used
const { mockSwotRepository, mockBusinessPlansRepository, mockGeneratePptx } = vi.hoisted(() => ({
    mockSwotRepository: {
        get: vi.fn(),
        put: vi.fn(),
        delete: vi.fn(),
        scan: vi.fn(),
        query: vi.fn(),
        queryByIndex: vi.fn(),
    },
    mockBusinessPlansRepository: {
        get: vi.fn(),
        put: vi.fn(),
        delete: vi.fn(),
        scan: vi.fn(),
        query: vi.fn(),
        queryByIndex: vi.fn(),
    },
    mockGeneratePptx: vi.fn(),
}));

// Mock repositories
vi.mock('../../../src/shared/infrastructure/dynamodb-client', () => ({
    createRepository: vi.fn((tableName: string) => {
        if (tableName === 'test-swot-table') {
            return mockSwotRepository;
        }
        if (tableName === 'test-business-plans-table') {
            return mockBusinessPlansRepository;
        }
        return mockSwotRepository;
    }),
}));

// Helper function to create mock API Gateway events
function createMockEvent(
    httpMethod: string,
    path: string,
    pathParameters: any = null,
    queryStringParameters: any = null,
    body: string | null = null,
    userId: string = 'test-user-id'
): APIGatewayProxyEvent {
    return {
        httpMethod,
        path,
        pathParameters,
        queryStringParameters,
        multiValueQueryStringParameters: null,
        headers: {},
        multiValueHeaders: {},
        body,
        isBase64Encoded: false,
        stageVariables: null,
        resource: path,
        requestContext: {
            authorizer: {
                claims: {
                    sub: userId,
                    email: 'test@example.com',
                    'cognito:username': 'test-user',
                },
            },
            requestId: 'test-request-id',
            httpMethod,
            path,
        } as any,
    } as APIGatewayProxyEvent;
}

// Mock completion calculator service
vi.mock('../../../src/shared/services/completion-calculator.service', () => ({
    completionCalculatorService: {
        invalidateCompletionCache: vi.fn(),
        calculateCompletionStatus: vi.fn(),
        calculateBulkCompletionStatus: vi.fn(),
        cleanExpiredCache: vi.fn(),
    },
}));

// Mock SwotPptxService
vi.mock('../../../src/domains/business-plan/services/swot-pptx.service', () => ({
    SwotPptxService: vi.fn().mockImplementation(function() { return {
        generatePptx: mockGeneratePptx,
    }; }),
}));

// Import du handler après les mocks
import { handler } from '../../../src/domains/swot/handler';
import { completionCalculatorService } from '../../../src/shared/services/completion-calculator.service';

describe('SWOT Handler', () => {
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
        done: vi.fn(),
        fail: vi.fn(),
        succeed: vi.fn(),
    };

    const mockUser = {
        userId: 'test-user-id',
        email: 'test@example.com',
        username: 'test-user',
    };

    const mockBusinessPlan: BusinessPlan = {
        id: 'bp-1',
        title: 'Test Business Plan',
        date: '2024-01-01',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        createdBy: 'user-1',
        updatedBy: 'user-1',
    };

    const mockSwotItem: SwotItem = {
        id: 'swot-1',
        businessPlanId: 'bp-1',
        category: 'strengths',
        title: 'Strong Team',
        description: 'We have a strong development team',
        actionPlan: 'Continue investing in team development',
        position: { x: 100, y: 100 },
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        createdBy: 'user-1',
        updatedBy: 'user-1',
    };

    beforeEach(() => {
        // Reset mock call history but keep mock implementations
        mockSwotRepository.get.mockClear();
        mockSwotRepository.put.mockClear();
        mockSwotRepository.delete.mockClear();
        mockSwotRepository.queryByIndex.mockClear();
        mockBusinessPlansRepository.get.mockClear();
        mockBusinessPlansRepository.put.mockClear();
        mockBusinessPlansRepository.delete.mockClear();
        mockBusinessPlansRepository.queryByIndex.mockClear();
        mockGeneratePptx.mockClear();
        vi.mocked(completionCalculatorService.invalidateCompletionCache).mockClear();

        // Set default mock implementations
        mockSwotRepository.get.mockResolvedValue(null);
        mockSwotRepository.put.mockResolvedValue(undefined);
        mockSwotRepository.delete.mockResolvedValue(undefined);
        mockSwotRepository.queryByIndex.mockResolvedValue([]);
        mockBusinessPlansRepository.get.mockResolvedValue(null);
        mockBusinessPlansRepository.put.mockResolvedValue(undefined);
        mockBusinessPlansRepository.delete.mockResolvedValue(undefined);
        mockBusinessPlansRepository.queryByIndex.mockResolvedValue([]);
        mockGeneratePptx.mockResolvedValue(Buffer.from('mock-pptx'));
    });

    describe('GET /swot/business-plan/{businessPlanId}', () => {
        it('should get SWOT items for a business plan successfully', async () => {
            const mockSwotItems: SwotItem[] = [
                mockSwotItem,
                {
                    ...mockSwotItem,
                    id: 'swot-2',
                    category: 'weaknesses',
                    title: 'Limited Budget',
                    description: 'Budget constraints limit our options',
                    actionPlan: 'Seek additional funding sources',
                    position: { x: 200, y: 100 },
                },
            ];

            // Mock business plan repository to return a valid business plan
            mockBusinessPlansRepository.get.mockResolvedValue(mockBusinessPlan);
            mockSwotRepository.queryByIndex.mockResolvedValue(mockSwotItems);

            const event = createMockEvent('GET', '/swot/business-plan/bp-1', { businessPlanId: 'bp-1' });
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(200);
            const responseBody = JSON.parse(result.body);
            expect(responseBody.success).toBe(true);
            expect(responseBody.data.businessPlanId).toBe('bp-1');
            expect(responseBody.data.items).toHaveLength(2);
            expect(responseBody.data.itemsByCategory.strengths).toHaveLength(1);
            expect(responseBody.data.itemsByCategory.weaknesses).toHaveLength(1);
            expect(mockBusinessPlansRepository.get).toHaveBeenCalledWith('bp-1');
            expect(mockSwotRepository.queryByIndex).toHaveBeenCalledWith(
                'BusinessPlanIndex',
                'businessPlanId = :businessPlanId',
                { ':businessPlanId': 'bp-1' }
            );
        });

        it('should return error for non-existent business plan', async () => {
            mockBusinessPlansRepository.get.mockResolvedValue(null);

            const event = createMockEvent('GET', '/swot/business-plan/non-existent', { businessPlanId: 'non-existent' });
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(404);
            const responseBody = JSON.parse(result.body);
            expect(responseBody.success).toBe(false);
        });

        it('should organize items by category correctly', async () => {
            const mockSwotItems: SwotItem[] = [
                { ...mockSwotItem, id: 'swot-1', category: 'strengths' },
                { ...mockSwotItem, id: 'swot-2', category: 'strengths' },
                { ...mockSwotItem, id: 'swot-3', category: 'weaknesses' },
                { ...mockSwotItem, id: 'swot-4', category: 'opportunities' },
                { ...mockSwotItem, id: 'swot-5', category: 'threats' },
            ];

            mockBusinessPlansRepository.get.mockResolvedValue(mockBusinessPlan);
            mockSwotRepository.queryByIndex.mockResolvedValue(mockSwotItems);

            const event = createMockEvent('GET', '/swot/business-plan/bp-1', { businessPlanId: 'bp-1' });
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(200);
            const responseBody = JSON.parse(result.body);
            expect(responseBody.data.itemsByCategory.strengths).toHaveLength(2);
            expect(responseBody.data.itemsByCategory.weaknesses).toHaveLength(1);
            expect(responseBody.data.itemsByCategory.opportunities).toHaveLength(1);
            expect(responseBody.data.itemsByCategory.threats).toHaveLength(1);
        });
    });

    describe('POST /swot/{businessPlanId}/items', () => {
        it('should create a SWOT item successfully', async () => {
            const createRequest: CreateSwotItemRequest = {
                businessPlanId: 'bp-1',
                category: 'opportunities',
                title: 'Market Growth',
                description: 'The market is growing rapidly',
                actionPlan: 'Expand our market presence',
                position: { x: 300, y: 200 },
            };

            mockBusinessPlansRepository.get.mockResolvedValue(mockBusinessPlan);
            mockSwotRepository.put.mockResolvedValue(undefined);

            const event = createMockEvent('POST', '/swot/bp-1/items', { businessPlanId: 'bp-1' }, null, JSON.stringify(createRequest));
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(201);
            const responseBody = JSON.parse(result.body);
            expect(responseBody.success).toBe(true);
            expect(responseBody.data.businessPlanId).toBe('bp-1');
            expect(responseBody.data.category).toBe('opportunities');
            expect(responseBody.data.title).toBe('Market Growth');
            expect(responseBody.data.createdBy).toBe('test-user-id');
            expect(completionCalculatorService.invalidateCompletionCache).toHaveBeenCalledWith('bp-1');
        });

        it('should validate required fields', async () => {
            const invalidRequest = {
                businessPlanId: 'bp-1',
                category: 'strengths',
                title: '', // Empty title - should fail
                description: 'Valid description',
                actionPlan: 'Valid action plan',
                position: { x: 100, y: 100 },
            };

            mockBusinessPlansRepository.get.mockResolvedValue(mockBusinessPlan);

            const event = createMockEvent('POST', '/swot/bp-1/items', { businessPlanId: 'bp-1' }, null, JSON.stringify(invalidRequest));
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(400);
            const responseBody = JSON.parse(result.body);
            expect(responseBody.success).toBe(false);
            expect(responseBody.error.code).toBe('VALIDATION_ERROR');
        });

        it('should validate SWOT category', async () => {
            const invalidRequest = {
                businessPlanId: 'bp-1',
                category: 'invalid-category',
                title: 'Valid Title',
                description: 'Valid description',
                actionPlan: 'Valid action plan',
                position: { x: 100, y: 100 },
            };

            mockBusinessPlansRepository.get.mockResolvedValue(mockBusinessPlan);

            const event = createMockEvent('POST', '/swot/bp-1/items', { businessPlanId: 'bp-1' }, null, JSON.stringify(invalidRequest));
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(400);
            const responseBody = JSON.parse(result.body);
            expect(responseBody.success).toBe(false);
            expect(responseBody.error.code).toBe('VALIDATION_ERROR');
        });

        it('should validate position object', async () => {
            const invalidRequest = {
                businessPlanId: 'bp-1',
                category: 'strengths',
                title: 'Valid Title',
                description: 'Valid description',
                actionPlan: 'Valid action plan',
                position: { x: 'invalid', y: 100 }, // Invalid x coordinate
            };

            mockBusinessPlansRepository.get.mockResolvedValue(mockBusinessPlan);

            const event = createMockEvent('POST', '/swot/bp-1/items', { businessPlanId: 'bp-1' }, null, JSON.stringify(invalidRequest));
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(400);
            const responseBody = JSON.parse(result.body);
            expect(responseBody.success).toBe(false);
        });

        it('should return error for non-existent business plan', async () => {
            const createRequest: CreateSwotItemRequest = {
                businessPlanId: 'non-existent',
                category: 'strengths',
                title: 'Test',
                description: 'Test description',
                actionPlan: 'Test action plan',
                position: { x: 100, y: 100 },
            };

            mockBusinessPlansRepository.get.mockResolvedValue(null);

            const event = createMockEvent('POST', '/swot/non-existent/items', { businessPlanId: 'non-existent' }, null, JSON.stringify(createRequest));
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(404);
            const responseBody = JSON.parse(result.body);
            expect(responseBody.success).toBe(false);
        });
    });

    describe('PUT /swot/items/{id}', () => {
        it('should update a SWOT item successfully', async () => {
            const updateRequest: UpdateSwotItemRequest = {
                id: 'swot-1',
                title: 'Updated Title',
                description: 'Updated description',
            };

            mockSwotRepository.get.mockResolvedValue(mockSwotItem);
            mockSwotRepository.put.mockResolvedValue(undefined);

            const event = createMockEvent('PUT', '/swot/items/swot-1', { id: 'swot-1' }, null, JSON.stringify(updateRequest));
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(200);
            const responseBody = JSON.parse(result.body);
            expect(responseBody.success).toBe(true);
            expect(responseBody.data.title).toBe('Updated Title');
            expect(responseBody.data.description).toBe('Updated description');
            expect(responseBody.data.updatedBy).toBe('test-user-id');
            expect(completionCalculatorService.invalidateCompletionCache).toHaveBeenCalledWith('bp-1');
        });

        it('should update category successfully', async () => {
            const updateRequest: UpdateSwotItemRequest = {
                id: 'swot-1',
                category: 'weaknesses',
            };

            mockSwotRepository.get.mockResolvedValue(mockSwotItem);
            mockSwotRepository.put.mockResolvedValue(undefined);

            const event = createMockEvent('PUT', '/swot/items/swot-1', { id: 'swot-1' }, null, JSON.stringify(updateRequest));
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(200);
            const responseBody = JSON.parse(result.body);
            expect(responseBody.data.category).toBe('weaknesses');
        });

        it('should validate updated category', async () => {
            const updateRequest = {
                id: 'swot-1',
                category: 'invalid-category',
            };

            mockSwotRepository.get.mockResolvedValue(mockSwotItem);

            const event = createMockEvent('PUT', '/swot/items/swot-1', { id: 'swot-1' }, null, JSON.stringify(updateRequest));
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(400);
            const responseBody = JSON.parse(result.body);
            expect(responseBody.success).toBe(false);
        });

        it('should return error for non-existent item', async () => {
            const updateRequest: UpdateSwotItemRequest = {
                id: 'non-existent',
                title: 'Updated Title',
            };

            mockSwotRepository.get.mockResolvedValue(null);

            const event = createMockEvent('PUT', '/swot/items/non-existent', { id: 'non-existent' }, null, JSON.stringify(updateRequest));
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(404);
            const responseBody = JSON.parse(result.body);
            expect(responseBody.success).toBe(false);
        });

        it('should not allow changing businessPlanId', async () => {
            const updateRequest = {
                id: 'swot-1',
                businessPlanId: 'different-bp',
                title: 'Updated Title',
            };

            mockSwotRepository.get.mockResolvedValue(mockSwotItem);
            mockSwotRepository.put.mockResolvedValue(undefined);

            const event = createMockEvent('PUT', '/swot/items/swot-1', { id: 'swot-1' }, null, JSON.stringify(updateRequest));
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(200);
            const responseBody = JSON.parse(result.body);
            // businessPlanId should remain unchanged
            expect(responseBody.data.businessPlanId).toBe('bp-1');
        });
    });

    describe('DELETE /swot/items/{id}', () => {
        it('should delete a SWOT item successfully', async () => {
            mockSwotRepository.get.mockResolvedValue(mockSwotItem);
            mockSwotRepository.delete.mockResolvedValue(undefined);

            const event = createMockEvent('DELETE', '/swot/items/swot-1', { id: 'swot-1' });
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(204);
            expect(mockSwotRepository.delete).toHaveBeenCalledWith('swot-1');
            expect(completionCalculatorService.invalidateCompletionCache).toHaveBeenCalledWith('bp-1');
        });

        it('should return error for non-existent item', async () => {
            mockSwotRepository.get.mockResolvedValue(null);

            const event = createMockEvent('DELETE', '/swot/items/non-existent', { id: 'non-existent' });
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(404);
            const responseBody = JSON.parse(result.body);
            expect(responseBody.success).toBe(false);
        });
    });

    describe('GET /swot/business-plan/{businessPlanId}/export/powerpoint', () => {
        it('should export SWOT to PowerPoint successfully', async () => {
            const mockSwotItems: SwotItem[] = [mockSwotItem];
            const mockPptxBuffer = Buffer.from('mock-pptx-content');

            mockBusinessPlansRepository.get.mockResolvedValue(mockBusinessPlan);
            mockSwotRepository.queryByIndex.mockResolvedValue(mockSwotItems);
            mockGeneratePptx.mockResolvedValue(mockPptxBuffer);

            const event = createMockEvent('GET', '/swot/business-plan/bp-1/export/powerpoint', { businessPlanId: 'bp-1' });
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(200);
            expect(result.headers?.['Content-Type']).toBe('application/vnd.openxmlformats-officedocument.presentationml.presentation');
            expect(result.headers?.['Content-Disposition']).toContain('attachment');
            expect(result.isBase64Encoded).toBe(true);
            expect(mockGeneratePptx).toHaveBeenCalledWith(
                mockBusinessPlan,
                mockSwotItems,
                { includeActionPlans: true }
            );
        });

        it('should return error for non-existent business plan', async () => {
            mockBusinessPlansRepository.get.mockResolvedValue(null);

            const event = createMockEvent('GET', '/swot/business-plan/non-existent/export/powerpoint', { businessPlanId: 'non-existent' });
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(404);
            const responseBody = JSON.parse(result.body);
            expect(responseBody.success).toBe(false);
        });

        it('should handle PPTX generation errors', async () => {
            const mockSwotItems: SwotItem[] = [mockSwotItem];

            mockBusinessPlansRepository.get.mockResolvedValue(mockBusinessPlan);
            mockSwotRepository.queryByIndex.mockResolvedValue(mockSwotItems);
            mockGeneratePptx.mockRejectedValue(new Error('PPTX generation failed'));

            const event = createMockEvent('GET', '/swot/business-plan/bp-1/export/powerpoint', { businessPlanId: 'bp-1' });
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(500);
            const responseBody = JSON.parse(result.body);
            expect(responseBody.success).toBe(false);
        });

        it('should generate correct filename', async () => {
            const mockSwotItems: SwotItem[] = [mockSwotItem];
            const mockPptxBuffer = Buffer.from('mock-pptx-content');

            mockBusinessPlansRepository.get.mockResolvedValue({
                ...mockBusinessPlan,
                title: 'My Test Plan 2024!',
            });
            mockSwotRepository.queryByIndex.mockResolvedValue(mockSwotItems);
            mockGeneratePptx.mockResolvedValue(mockPptxBuffer);

            const event = createMockEvent('GET', '/swot/business-plan/bp-1/export/powerpoint', { businessPlanId: 'bp-1' });
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(200);
            expect(result.headers?.['Content-Disposition']).toContain('SWOT_Analysis_My_Test_Plan_2024_');
            expect(result.headers?.['Content-Disposition']).toContain('.pptx');
        });
    });

    describe('CORS handling', () => {
        it('should handle OPTIONS requests', async () => {
            const event = createMockEvent('OPTIONS', '/swot/business-plan/bp-1');
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(200);
            expect(result.headers?.['Access-Control-Allow-Origin']).toBeDefined();
            expect(result.headers?.['Access-Control-Allow-Methods']).toContain('GET');
        });
    });

    describe('Route handling', () => {
        it('should return method not allowed for unsupported methods', async () => {
            const event = createMockEvent('PATCH', '/swot/business-plan/bp-1', { businessPlanId: 'bp-1' });
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(405);
            const responseBody = JSON.parse(result.body);
            expect(responseBody.success).toBe(false);
            expect(responseBody.error.code).toBe('METHOD_NOT_ALLOWED');
        });

        it('should return method not allowed for unknown routes', async () => {
            const event = createMockEvent('GET', '/swot/unknown/route');
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(405);
            const responseBody = JSON.parse(result.body);
            expect(responseBody.success).toBe(false);
        });
    });

    describe('Validation edge cases', () => {
        it('should validate title length (too long)', async () => {
            const createRequest = {
                businessPlanId: 'bp-1',
                category: 'strengths',
                title: 'A'.repeat(101), // Too long
                description: 'Valid description',
                actionPlan: 'Valid action plan',
                position: { x: 100, y: 100 },
            };

            mockBusinessPlansRepository.get.mockResolvedValue(mockBusinessPlan);

            const event = createMockEvent('POST', '/swot/bp-1/items', { businessPlanId: 'bp-1' }, null, JSON.stringify(createRequest));
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(400);
            const responseBody = JSON.parse(result.body);
            expect(responseBody.success).toBe(false);
        });

        it('should validate description length (too long)', async () => {
            const createRequest = {
                businessPlanId: 'bp-1',
                category: 'strengths',
                title: 'Valid Title',
                description: 'A'.repeat(1001), // Too long
                actionPlan: 'Valid action plan',
                position: { x: 100, y: 100 },
            };

            mockBusinessPlansRepository.get.mockResolvedValue(mockBusinessPlan);

            const event = createMockEvent('POST', '/swot/bp-1/items', { businessPlanId: 'bp-1' }, null, JSON.stringify(createRequest));
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(400);
            const responseBody = JSON.parse(result.body);
            expect(responseBody.success).toBe(false);
        });

        it('should validate actionPlan length (too long)', async () => {
            const createRequest = {
                businessPlanId: 'bp-1',
                category: 'strengths',
                title: 'Valid Title',
                description: 'Valid description',
                actionPlan: 'A'.repeat(1001), // Too long
                position: { x: 100, y: 100 },
            };

            mockBusinessPlansRepository.get.mockResolvedValue(mockBusinessPlan);

            const event = createMockEvent('POST', '/swot/bp-1/items', { businessPlanId: 'bp-1' }, null, JSON.stringify(createRequest));
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(400);
            const responseBody = JSON.parse(result.body);
            expect(responseBody.success).toBe(false);
        });

        it('should validate missing position', async () => {
            const createRequest = {
                businessPlanId: 'bp-1',
                category: 'strengths',
                title: 'Valid Title',
                description: 'Valid description',
                actionPlan: 'Valid action plan',
                // Missing position
            };

            mockBusinessPlansRepository.get.mockResolvedValue(mockBusinessPlan);

            const event = createMockEvent('POST', '/swot/bp-1/items', { businessPlanId: 'bp-1' }, null, JSON.stringify(createRequest));
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(400);
            const responseBody = JSON.parse(result.body);
            expect(responseBody.success).toBe(false);
        });
    });

  // Coverage Placeholders supprimés - voir COVERAGE-IMPROVEMENTS-2025-10-20.md
});
