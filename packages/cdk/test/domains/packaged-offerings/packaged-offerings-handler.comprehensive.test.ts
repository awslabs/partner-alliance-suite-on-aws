import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock des modules AWS
vi.mock('@aws-sdk/client-dynamodb');
vi.mock('@aws-sdk/lib-dynamodb');

// Utiliser vi.hoisted pour garantir que le mock est disponible avant l'import
const { mockRepository } = vi.hoisted(() => {
    return {
        mockRepository: {
            get: vi.fn(),
            put: vi.fn(),
            delete: vi.fn(),
            scan: vi.fn(),
            queryByIndex: vi.fn()
        }
    };
});

// Mock du module dynamodb-client
vi.mock('../../../src/shared/infrastructure/dynamodb-client', () => ({
    createRepository: vi.fn(() => mockRepository),
    dynamoDbClient: {
        send: vi.fn()
    }
}));

// Import du handler après les mocks
import { handler } from '../../../src/domains/packaged-offerings/handler';

// Helper pour créer un événement API Gateway de test
function createAPIGatewayEvent(
    httpMethod: string,
    path: string,
    body?: string,
    pathParameters?: { [key: string]: string },
    queryStringParameters?: { [key: string]: string }
): APIGatewayProxyEvent {
    return {
        httpMethod,
        path,
        body: body || null,
        pathParameters: pathParameters || null,
        queryStringParameters: queryStringParameters || null,
        multiValueQueryStringParameters: null,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer test-token',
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
            authorizer: {
                claims: {
                    sub: 'test-user-id',
                    email: 'test@example.com',
                    'cognito:username': 'testuser',
                },
            } as any,
        },
    } as APIGatewayProxyEvent;
}

// Context de test
const mockContext: Context = {
    callbackWaitsForEmptyEventLoop: false,
    functionName: 'test-function',
    functionVersion: '1',
    invokedFunctionArn: 'arn:aws:lambda:us-east-1:123456789012:function:test-function',
    memoryLimitInMB: '256',
    awsRequestId: 'test-request-id',
    logGroupName: '/aws/lambda/test-function',
    logStreamName: '2024/01/01/[$LATEST]test-stream',
    getRemainingTimeInMillis: () => 30000,
    done: vi.fn(),
    fail: vi.fn(),
    succeed: vi.fn(),
};

describe('Packaged Offerings Handler - Comprehensive Tests', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        process.env.PACKAGED_OFFERINGS_TABLE_NAME = 'test-packaged-offerings-table';
        process.env.NODE_ENV = 'test';
    });

    const mockOffering = {
        id: '1',
        name: 'Test Offering',
        description: 'Test offering description for comprehensive testing',
        category: 'Cloud Migration',
        subcategory: 'AWS Migration',
        services: ['EC2', 'S3', 'RDS'],
        features: ['Feature 1', 'Feature 2'],
        benefits: ['Cost Reduction', 'Scalability'],
        targetAudience: ['Enterprise', 'SMB'],
        prerequisites: ['AWS Account', 'Technical Team'],
        deliverables: ['Migration Plan', 'Implementation'],
        duration: { min: 3, max: 6, unit: 'months' },
        pricing: {
            model: 'fixed',
            amount: 50000,
            currency: 'USD'
        },
        status: 'active',
        tags: ['migration', 'cloud', 'aws'],
        documentationUrl: 'https://example.com/docs',
        salesSheetUrl: 'https://example.com/sales',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        createdBy: 'test-user-id',
        updatedBy: 'test-user-id'
    };

    describe('GET /packaged-offerings/stats', () => {
        it('should return packaged offerings statistics', async () => {
            const mockOfferings = [
                { ...mockOffering, status: 'active', category: 'Cloud Migration' },
                { ...mockOffering, id: '2', status: 'inactive', category: 'Data Analytics' },
                { ...mockOffering, id: '3', status: 'active', category: 'Cloud Migration' }
            ];

            mockRepository.scan.mockResolvedValue({ items: mockOfferings });

            const event = createAPIGatewayEvent('GET', '/packaged-offerings/stats');
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(200);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(true);
            expect(body.data.total).toBe(3);
            expect(body.data.active).toBe(2);
            expect(body.data.byCategory['Cloud Migration']).toBe(2);
            expect(body.data.byCategory['Data Analytics']).toBe(1);
            expect(body.data.byStatus.active).toBe(2);
            expect(body.data.byStatus.inactive).toBe(1);
            expect(body.data.byDeliveryMethod.fixed).toBe(3);
            expect(body.data.recentlyAdded).toBeDefined();
        });

        it('should handle empty database for stats', async () => {
            mockRepository.scan.mockResolvedValue({ items: [] });

            const event = createAPIGatewayEvent('GET', '/packaged-offerings/stats');
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(200);
            const body = JSON.parse(result.body);
            expect(body.data.total).toBe(0);
            expect(body.data.active).toBe(0);
            expect(body.data.recentlyAdded).toBe(0);
        });
    });

    describe('POST /packaged-offerings/batch', () => {
        it('should get offerings by IDs', async () => {
            const mockOfferings = [
                { ...mockOffering, id: '1' },
                { ...mockOffering, id: '2', name: 'Second Offering' },
                { ...mockOffering, id: '3', name: 'Third Offering' }
            ];

            mockRepository.scan.mockResolvedValue({ items: mockOfferings });

            const event = createAPIGatewayEvent(
                'POST',
                '/packaged-offerings/batch',
                JSON.stringify({ ids: ['1', '2'] })
            );
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(200);
            const body = JSON.parse(result.body);
            expect(body.data).toHaveLength(2);
            expect(body.data.map((item: any) => item.id)).toEqual(['1', '2']);
        });

        it('should require IDs array', async () => {
            const event = createAPIGatewayEvent(
                'POST',
                '/packaged-offerings/batch',
                JSON.stringify({})
            );
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(500);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(false);
            expect(body.error.message).toBe('An unexpected error occurred');
        });

        it('should limit batch size to 100', async () => {
            const largeIdArray = Array.from({ length: 101 }, (_, i) => `id-${i}`);

            const event = createAPIGatewayEvent(
                'POST',
                '/packaged-offerings/batch',
                JSON.stringify({ ids: largeIdArray })
            );
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(500);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(false);
            expect(body.error.message).toBe('An unexpected error occurred');
        });
    });

    describe('GET /packaged-offerings with filters', () => {
        it('should filter by category', async () => {
            const mockOfferings = [
                { ...mockOffering, category: 'Cloud Migration' },
                { ...mockOffering, id: '2', category: 'Data Analytics' }
            ];

            mockRepository.scan.mockResolvedValue({ items: mockOfferings });

            const event = createAPIGatewayEvent(
                'GET',
                '/packaged-offerings',
                undefined,
                undefined,
                { category: 'Cloud Migration' }
            );
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(200);
            const body = JSON.parse(result.body);
            expect(body.data).toHaveLength(1);
            expect(body.data[0].category).toBe('Cloud Migration');
        });

        it('should filter by status', async () => {
            const mockOfferings = [
                { ...mockOffering, status: 'active' },
                { ...mockOffering, id: '2', status: 'inactive' }
            ];

            mockRepository.scan.mockResolvedValue({ items: mockOfferings });

            const event = createAPIGatewayEvent(
                'GET',
                '/packaged-offerings',
                undefined,
                undefined,
                { status: 'active' }
            );
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(200);
            const body = JSON.parse(result.body);
            expect(body.data).toHaveLength(1);
            expect(body.data[0].status).toBe('active');
        });

        it('should sort by creation date (newest first)', async () => {
            const mockOfferings = [
                { ...mockOffering, name: 'Old Offering', createdAt: '2024-01-01T00:00:00.000Z' },
                { ...mockOffering, id: '2', name: 'New Offering', createdAt: '2024-01-03T00:00:00.000Z' },
                { ...mockOffering, id: '3', name: 'Middle Offering', createdAt: '2024-01-02T00:00:00.000Z' }
            ];

            mockRepository.scan.mockResolvedValue({ items: mockOfferings });

            const event = createAPIGatewayEvent('GET', '/packaged-offerings');
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(200);
            const body = JSON.parse(result.body);
            expect(body.data[0].name).toBe('New Offering');
            expect(body.data[1].name).toBe('Middle Offering');
            expect(body.data[2].name).toBe('Old Offering');
        });

        it('should handle pagination', async () => {
            const mockOfferings = Array.from({ length: 25 }, (_, i) => ({
                ...mockOffering,
                id: `${i + 1}`,
                name: `Offering ${i + 1}`,
                createdAt: `2024-01-${String(i + 1).padStart(2, '0')}T00:00:00.000Z`
            }));

            mockRepository.scan.mockResolvedValue({ items: mockOfferings });

            const event = createAPIGatewayEvent(
                'GET',
                '/packaged-offerings',
                undefined,
                undefined,
                { page: '2', limit: '10' }
            );
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(200);
            const body = JSON.parse(result.body);
            expect(body.data).toHaveLength(10);
            expect(body.pagination.page).toBe(2);
            expect(body.pagination.limit).toBe(10);
            expect(body.pagination.total).toBe(25);
            expect(body.pagination.totalPages).toBe(3);
            expect(body.pagination.hasNext).toBe(true);
            expect(body.pagination.hasPrevious).toBe(true);
        });
    });

    describe('GET /packaged-offerings/{id}', () => {
        it('should get offering by ID', async () => {
            mockRepository.get.mockResolvedValue(mockOffering);

            const event = createAPIGatewayEvent(
                'GET',
                '/packaged-offerings/1',
                undefined,
                { id: '1' }
            );
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(200);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(true);
            expect(body.data.id).toBe('1');
            expect(mockRepository.get).toHaveBeenCalledWith('1');
        });

        it('should return 500 for non-existent offering', async () => {
            mockRepository.get.mockResolvedValue(null);

            const event = createAPIGatewayEvent(
                'GET',
                '/packaged-offerings/999',
                undefined,
                { id: '999' }
            );
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(500);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(false);
            expect(body.error.message).toBe('An unexpected error occurred');
        });
    });

    describe('POST /packaged-offerings validation', () => {
        it('should validate required fields', async () => {
            const invalidOffering = {
                // Missing required fields
                name: 'Test Offering'
            };

            const event = createAPIGatewayEvent(
                'POST',
                '/packaged-offerings',
                JSON.stringify(invalidOffering)
            );
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(400);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(false);
        });

        it('should create valid offering', async () => {
            const validOffering = {
                name: 'Test Offering',
                description: 'Test description for comprehensive testing',
                category: 'Cloud Migration',
                services: ['EC2', 'S3'],
                features: ['Feature 1', 'Feature 2'],
                benefits: ['Benefit 1', 'Benefit 2'],
                targetAudience: ['Enterprise'],
                prerequisites: ['AWS Account'],
                deliverables: ['Plan', 'Implementation'],
                duration: { min: 3, max: 6, unit: 'months' },
                pricing: { model: 'fixed', amount: 1000, currency: 'USD' },
                status: 'active',
                tags: ['test', 'migration']
            };

            mockRepository.put.mockResolvedValue(undefined);

            const event = createAPIGatewayEvent(
                'POST',
                '/packaged-offerings',
                JSON.stringify(validOffering)
            );
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(201);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(true);
            expect(body.data.name).toBe('Test Offering');
            expect(mockRepository.put).toHaveBeenCalled();
        });

        it('should validate arrays are not empty', async () => {
            const invalidOffering = {
                name: 'Test Offering',
                description: 'Test description',
                category: 'Cloud Migration',
                services: [], // Empty array
                features: ['Feature 1'],
                benefits: ['Benefit 1'],
                targetAudience: ['Enterprise'],
                prerequisites: [],
                deliverables: ['Plan'],
                duration: { min: 3, max: 6, unit: 'months' },
                pricing: { model: 'fixed', amount: 1000, currency: 'USD' },
                status: 'active',
                tags: []
            };

            const event = createAPIGatewayEvent(
                'POST',
                '/packaged-offerings',
                JSON.stringify(invalidOffering)
            );
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(500);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(false);
            expect(body.error.message).toBe('An unexpected error occurred');
        });
    });

    describe('PUT /packaged-offerings/{id}', () => {
        it('should update existing offering', async () => {
            mockRepository.get.mockResolvedValue(mockOffering);
            mockRepository.put.mockResolvedValue(undefined);

            const updateData = {
                name: 'Updated Offering Name',
                description: 'Updated description'
            };

            const event = createAPIGatewayEvent(
                'PUT',
                '/packaged-offerings/1',
                JSON.stringify(updateData),
                { id: '1' }
            );
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(200);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(true);
            expect(body.data.name).toBe('Updated Offering Name');
            expect(mockRepository.put).toHaveBeenCalled();
        });

        it('should return 500 for non-existent offering', async () => {
            mockRepository.get.mockResolvedValue(null);

            const updateData = { name: 'Updated Name' };

            const event = createAPIGatewayEvent(
                'PUT',
                '/packaged-offerings/999',
                JSON.stringify(updateData),
                { id: '999' }
            );
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(500);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(false);
            expect(body.error.message).toBe('An unexpected error occurred');
        });
    });

    describe('DELETE /packaged-offerings/{id}', () => {
        it('should delete existing offering', async () => {
            mockRepository.get.mockResolvedValue(mockOffering);
            mockRepository.delete.mockResolvedValue(undefined);

            const event = createAPIGatewayEvent(
                'DELETE',
                '/packaged-offerings/1',
                undefined,
                { id: '1' }
            );
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(204);
            expect(mockRepository.delete).toHaveBeenCalledWith('1');
        });

        it('should return 500 for non-existent offering', async () => {
            mockRepository.get.mockResolvedValue(null);

            const event = createAPIGatewayEvent(
                'DELETE',
                '/packaged-offerings/999',
                undefined,
                { id: '999' }
            );
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(500);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(false);
            expect(body.error.message).toBe('An unexpected error occurred');
        });
    });

    describe('Direct Lambda test events', () => {
        it('should handle direct test events without httpMethod', async () => {
            const testEvent = { test: true } as any;
            const result = await handler(testEvent, mockContext);

            expect(result.statusCode).toBe(200);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(true);
            expect(body.data.message).toContain('Packaged Offerings Lambda function is working correctly');
            expect(body.data.functionName).toBe('packaged-offerings');
        });
    });

    describe('Error handling', () => {
        it('should handle malformed JSON', async () => {
            const event = createAPIGatewayEvent(
                'POST',
                '/packaged-offerings',
                'invalid json'
            );
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(400);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(false);
        });

        it('should handle repository errors', async () => {
            mockRepository.scan.mockRejectedValue(new Error('Database error'));

            const event = createAPIGatewayEvent('GET', '/packaged-offerings/stats');
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(500);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(false);
        });

        it('should handle get errors', async () => {
            mockRepository.get.mockRejectedValue(new Error('Get error'));

            const event = createAPIGatewayEvent(
                'GET',
                '/packaged-offerings/1',
                undefined,
                { id: '1' }
            );
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(500);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(false);
        });
    });

    describe('Route matching edge cases', () => {
        it('should handle PUT without ID parameter', async () => {
            const event = createAPIGatewayEvent('PUT', '/packaged-offerings');
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(405);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(false);
        });

        it('should handle DELETE without ID parameter', async () => {
            const event = createAPIGatewayEvent('DELETE', '/packaged-offerings');
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(405);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(false);
        });

        it('should handle unsupported routes', async () => {
            const event = createAPIGatewayEvent('PATCH', '/packaged-offerings');
            const result = await handler(event, mockContext);

            expect(result.statusCode).toBe(405);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(false);
        });
    });
});