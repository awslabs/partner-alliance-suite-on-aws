import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { handler } from '../../../src/domains/narratives/handler';

// Mock des services
jest.mock('../../../src/domains/narratives/services/narrative-storage.service', () => ({
    narrativeStorageService: {
        getNarrativesBySolutionMatrix: jest.fn(),
        getNarrativesByCvp: jest.fn(),
        getNarrative: jest.fn(),
        getNarrativeVersions: jest.fn(),
        updateNarrative: jest.fn(),
        deleteNarrative: jest.fn(),
        storeNarrative: jest.fn()
    }
}));

jest.mock('../../../src/domains/narratives/services/narrative-generation.service', () => ({
    narrativeGenerationService: { generateNarrative: jest.fn() }
}));

jest.mock('../../../src/domains/narratives/services/source-data.service', () => ({
    sourceDataService: { getSourceData: jest.fn() }
}));

jest.mock('../../../src/domains/narratives/services/validation.service', () => ({
    validationService: { validateSourceData: jest.fn() }
}));

jest.mock('../../../src/domains/narratives/services/bedrock.service', () => ({
    bedrockService: { generateText: jest.fn() }
}));

jest.mock('crypto', () => ({
    randomUUID: jest.fn(() => 'mock-uuid-123')
}));

describe('Narratives Handler - Comprehensive Tests', () => {
    // Get the mocked service
    const mockNarrativeStorageService = require('../../../src/domains/narratives/services/narrative-storage.service').narrativeStorageService;
    const createEvent = (
        httpMethod: string,
        path: string,
        pathParameters: Record<string, string> = {},
        body: string | null = null
    ): APIGatewayProxyEvent => ({
        httpMethod,
        path,
        pathParameters,
        body,
        headers: {},
        multiValueHeaders: {},
        queryStringParameters: null,
        multiValueQueryStringParameters: null,
        requestContext: {} as any,
        stageVariables: null,
        isBase64Encoded: false,
        resource: ''
    });

    const parseResponse = (response: APIGatewayProxyResult) => {
        return JSON.parse(response.body);
    };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('GET /narratives/solution-matrix/{solutionMatrixId}', () => {
        it('should return narratives for solution matrix successfully', async () => {
            const mockNarratives = [
                {
                    id: 'narrative-1',
                    version: 1,
                    createdAt: '2024-01-01T00:00:00Z',
                    createdBy: 'user-1',
                    isGenerated: true,
                    solutionMatrixId: 'matrix-123'
                }
            ];

            mockNarrativeStorageService.getNarrativesBySolutionMatrix.mockResolvedValue(mockNarratives);

            const event = createEvent('GET', '/narratives/solution-matrix/matrix-123', { solutionMatrixId: 'matrix-123' });
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            const body = parseResponse(response);
            expect(body.success).toBe(true);
            expect(body.data.narratives).toHaveLength(1);
            expect(body.data.sourceType).toBe('solution-matrix');
            expect(mockNarrativeStorageService.getNarrativesBySolutionMatrix).toHaveBeenCalledWith('matrix-123');
        });

        it('should return empty array when no narratives found', async () => {
            mockNarrativeStorageService.getNarrativesBySolutionMatrix.mockResolvedValue([]);

            const event = createEvent('GET', '/narratives/solution-matrix/matrix-123', { solutionMatrixId: 'matrix-123' });
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            const body = parseResponse(response);
            expect(body.success).toBe(true);
            expect(body.data.narratives).toHaveLength(0);
        });

        it('should handle table not found errors gracefully', async () => {
            const tableError = new Error('ResourceNotFoundException: Table does not exist');
            mockNarrativeStorageService.getNarrativesBySolutionMatrix.mockRejectedValue(tableError);

            const event = createEvent('GET', '/narratives/solution-matrix/matrix-123', { solutionMatrixId: 'matrix-123' });
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            const body = parseResponse(response);
            expect(body.success).toBe(true);
            expect(body.data.narratives).toHaveLength(0);
        });

        it('should handle other storage errors', async () => {
            mockNarrativeStorageService.getNarrativesBySolutionMatrix.mockRejectedValue(new Error('Network error'));

            const event = createEvent('GET', '/narratives/solution-matrix/matrix-123', { solutionMatrixId: 'matrix-123' });
            const response = await handler(event);

            expect(response.statusCode).toBe(500);
            const body = parseResponse(response);
            expect(body.success).toBe(false);
            expect(body.error).toBe('Erreur lors de la récupération des narratives');
        });
    });

    describe('GET /narratives/cvp/{cvpId}', () => {
        it('should return narratives for CVP successfully', async () => {
            const mockNarratives = [
                {
                    id: 'narrative-cvp-1',
                    version: 1,
                    createdAt: '2024-01-01T00:00:00Z',
                    createdBy: 'user-1',
                    isGenerated: true,
                    cvpId: 'cvp-456'
                }
            ];

            mockNarrativeStorageService.getNarrativesByCvp.mockResolvedValue(mockNarratives);

            const event = createEvent('GET', '/narratives/cvp/cvp-456', { cvpId: 'cvp-456' });
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            const body = parseResponse(response);
            expect(body.success).toBe(true);
            expect(body.data.narratives).toHaveLength(1);
            expect(body.data.sourceType).toBe('cvp');
            expect(mockNarrativeStorageService.getNarrativesByCvp).toHaveBeenCalledWith('cvp-456');
        });

        it('should handle CVP storage errors', async () => {
            mockNarrativeStorageService.getNarrativesByCvp.mockRejectedValue(new Error('Access denied'));

            const event = createEvent('GET', '/narratives/cvp/cvp-456', { cvpId: 'cvp-456' });
            const response = await handler(event);

            expect(response.statusCode).toBe(500);
            const body = parseResponse(response);
            expect(body.success).toBe(false);
            expect(body.error).toBe('Erreur lors de la récupération des narratives');
        });
    });

    describe('GET /narratives/{id}/latest', () => {
        it('should return latest version of narrative successfully', async () => {
            const mockNarrative = {
                id: 'narrative-123',
                version: 3,
                content: 'Latest narrative content',
                solutionMatrixId: 'matrix-456',
                createdAt: '2024-01-03T00:00:00Z',
                createdBy: 'user-1',
                isGenerated: true
            };

            const mockVersions = [
                { id: 'narrative-123', version: 3, createdAt: '2024-01-03T00:00:00Z', createdBy: 'user-1', isGenerated: true }
            ];

            mockNarrativeStorageService.getNarrative.mockResolvedValue(mockNarrative);
            mockNarrativeStorageService.getNarrativeVersions.mockResolvedValue(mockVersions);

            const event = createEvent('GET', '/narratives/narrative-123/latest', { id: 'narrative-123' });
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            const body = parseResponse(response);
            expect(body.success).toBe(true);
            expect(body.data.narrative).toEqual(mockNarrative);
            expect(body.data.sourceType).toBe('solution-matrix');
            expect(mockNarrativeStorageService.getNarrative).toHaveBeenCalledWith('narrative-123');
        });

        it('should return 404 when narrative not found', async () => {
            mockNarrativeStorageService.getNarrative.mockResolvedValue(null);

            const event = createEvent('GET', '/narratives/non-existent/latest', { id: 'non-existent' });
            const response = await handler(event);

            expect(response.statusCode).toBe(404);
            const body = parseResponse(response);
            expect(body.success).toBe(false);
            expect(body.error).toBe('Narrative non trouvé');
        });

        it('should determine sourceType correctly for CVP', async () => {
            const mockNarrative = {
                id: 'narrative-123',
                version: 1,
                content: 'CVP narrative content',
                cvpId: 'cvp-789',
                createdAt: '2024-01-01T00:00:00Z',
                createdBy: 'user-1',
                isGenerated: true
            };

            mockNarrativeStorageService.getNarrative.mockResolvedValue(mockNarrative);
            mockNarrativeStorageService.getNarrativeVersions.mockResolvedValue([mockNarrative]);

            const event = createEvent('GET', '/narratives/narrative-123/latest', { id: 'narrative-123' });
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            const body = parseResponse(response);
            expect(body.data.sourceType).toBe('cvp');
        });
    });

    describe('GET /narratives/{id}/{version}', () => {
        it('should return specific version of narrative', async () => {
            const mockNarrative = {
                id: 'narrative-123',
                version: 2,
                content: 'Version 2 content',
                solutionMatrixId: 'matrix-456',
                createdAt: '2024-01-02T00:00:00Z',
                createdBy: 'user-2',
                isGenerated: false
            };

            mockNarrativeStorageService.getNarrative.mockResolvedValue(mockNarrative);
            mockNarrativeStorageService.getNarrativeVersions.mockResolvedValue([mockNarrative]);

            const event = createEvent('GET', '/narratives/narrative-123/2', { id: 'narrative-123', version: '2' });
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            const body = parseResponse(response);
            expect(body.success).toBe(true);
            expect(body.data.narrative).toEqual(mockNarrative);
            expect(mockNarrativeStorageService.getNarrative).toHaveBeenCalledWith('narrative-123', 2);
        });

        it('should handle "latest" as version parameter', async () => {
            const mockNarrative = {
                id: 'narrative-123',
                version: 3,
                content: 'Latest content',
                solutionMatrixId: 'matrix-456',
                createdAt: '2024-01-03T00:00:00Z',
                createdBy: 'user-1',
                isGenerated: true
            };

            mockNarrativeStorageService.getNarrative.mockResolvedValue(mockNarrative);
            mockNarrativeStorageService.getNarrativeVersions.mockResolvedValue([mockNarrative]);

            const event = createEvent('GET', '/narratives/narrative-123/latest', { id: 'narrative-123', version: 'latest' });
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            expect(mockNarrativeStorageService.getNarrative).toHaveBeenCalledWith('narrative-123');
        });

        it('should return 404 when specific version not found', async () => {
            mockNarrativeStorageService.getNarrative.mockResolvedValue(null);
            mockNarrativeStorageService.getNarrativeVersions.mockResolvedValue([]);

            const event = createEvent('GET', '/narratives/narrative-123/999', { id: 'narrative-123', version: '999' });
            const response = await handler(event);

            expect(response.statusCode).toBe(404);
            const body = parseResponse(response);
            expect(body.success).toBe(false);
            expect(body.error).toBe('Narrative non trouvé');
        });
    });

    describe('OPTIONS requests', () => {
        it('should handle CORS preflight requests', async () => {
            const event = createEvent('OPTIONS', '/narratives/generate');
            const response = await handler(event);

            expect(response.statusCode).toBe(204);
            expect(response.headers).toEqual(expect.objectContaining({
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type, Authorization'
            }));
            expect(response.body).toBe('');
        });
    });

    describe('Path normalization', () => {
        it('should handle paths with /api prefix', async () => {
            mockNarrativeStorageService.getNarrativesBySolutionMatrix.mockResolvedValue([]);

            const event = createEvent('GET', '/api/narratives/solution-matrix/matrix-123', { solutionMatrixId: 'matrix-123' });
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            expect(mockNarrativeStorageService.getNarrativesBySolutionMatrix).toHaveBeenCalledWith('matrix-123');
        });
    });

    describe('Error handling and CORS', () => {
        it('should include CORS headers in all responses', async () => {
            mockNarrativeStorageService.getNarrativesBySolutionMatrix.mockResolvedValue([]);

            const event = createEvent('GET', '/narratives/solution-matrix/matrix-123', { solutionMatrixId: 'matrix-123' });
            const response = await handler(event);

            expect(response.headers).toEqual(expect.objectContaining({
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            }));
        });

        it('should include timestamp in responses', async () => {
            mockNarrativeStorageService.getNarrativesBySolutionMatrix.mockResolvedValue([]);

            const event = createEvent('GET', '/narratives/solution-matrix/matrix-123', { solutionMatrixId: 'matrix-123' });
            const response = await handler(event);

            const body = parseResponse(response);
            expect(body.timestamp).toBeDefined();
            expect(new Date(body.timestamp)).toBeInstanceOf(Date);
        });
    });

    describe('Test mode fallback behavior', () => {
        const originalEnv = process.env.NODE_ENV;

        beforeEach(() => {
            process.env.NODE_ENV = 'test';
        });

        afterEach(() => {
            process.env.NODE_ENV = originalEnv;
        });

        it('should use fallback in test mode for technical errors', async () => {
            mockNarrativeStorageService.getNarrative.mockRejectedValue(new Error('Technical error'));

            const event = createEvent('GET', '/narratives/test-id/1', { id: 'test-id', version: '1' });
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            const body = parseResponse(response);
            expect(body.success).toBe(true);
            expect(body.data.narrative.id).toBe('test-id');
            expect(body.data.narrative.content).toContain('Narrative Test');
        });

        it('should determine source type correctly in fallback', async () => {
            mockNarrativeStorageService.getNarrative.mockRejectedValue(new Error('Technical error'));

            const event = createEvent('GET', '/narratives/cvp-test-id/1', { id: 'cvp-test-id', version: '1' });
            const response = await handler(event);

            expect(response.statusCode).toBe(200);
            const body = parseResponse(response);
            expect(body.data.sourceType).toBe('cvp');
        });
    });

    describe('Production mode behavior', () => {
        const originalEnv = process.env.NODE_ENV;

        beforeEach(() => {
            process.env.NODE_ENV = 'production';
        });

        afterEach(() => {
            process.env.NODE_ENV = originalEnv;
        });

        it('should return 500 error in production mode for technical errors', async () => {
            mockNarrativeStorageService.getNarrative.mockRejectedValue(new Error('Technical error'));

            const event = createEvent('GET', '/narratives/test-id/1', { id: 'test-id', version: '1' });
            const response = await handler(event);

            expect(response.statusCode).toBe(500);
            const body = parseResponse(response);
            expect(body.success).toBe(false);
            expect(body.error).toBe('Erreur lors de la récupération du narrative');
        });
    });
});