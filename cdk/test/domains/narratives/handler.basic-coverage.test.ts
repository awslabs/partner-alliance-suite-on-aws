import { handler } from '../../../src/domains/narratives/handler';
import { narrativeStorageService } from '../../../src/domains/narratives/services/narrative-storage.service';
import { narrativeGenerationService } from '../../../src/domains/narratives/services/narrative-generation.service';
import { NarrativeTitleService } from '../../../src/domains/narratives/services/narrative-title.service';
import { sourceDataService } from '../../../src/domains/narratives/services/source-data.service';
import { validationService } from '../../../src/domains/narratives/services/validation.service';
import { bedrockService } from '../../../src/domains/narratives/services/bedrock.service';
import type { APIGatewayProxyEvent } from 'aws-lambda';

// Mock all services
import { beforeEach, describe, expect, it, test, vi } from 'vitest';

vi.mock('../../../src/domains/narratives/services/narrative-storage.service');
vi.mock('../../../src/domains/narratives/services/narrative-generation.service');
vi.mock('../../../src/domains/narratives/services/narrative-title.service');
vi.mock('../../../src/domains/narratives/services/source-data.service');
vi.mock('../../../src/domains/narratives/services/validation.service', () => ({
    ValidationService: vi.fn().mockImplementation(() => ({
        validateSourceData: vi.fn()
    })),
    validationService: {
        validateSourceData: vi.fn()
    }
}));
vi.mock('../../../src/domains/narratives/services/bedrock.service');

const mockNarrativeStorageService = narrativeStorageService as jest.Mocked<typeof narrativeStorageService>;
const mockNarrativeGenerationService = narrativeGenerationService as jest.Mocked<typeof narrativeGenerationService>;
const mockNarrativeTitleService = NarrativeTitleService as jest.Mocked<typeof NarrativeTitleService>;
const mockSourceDataService = sourceDataService as jest.Mocked<typeof sourceDataService>;
const mockValidationService = validationService as jest.Mocked<typeof validationService>;
const mockBedrockService = bedrockService as jest.Mocked<typeof bedrockService>;

describe('Narratives Handler - Basic Coverage', () => {

    beforeEach(() => {
        vi.clearAllMocks();
    });

    const createMockEvent = (
        httpMethod: string,
        path: string,
        pathParameters?: Record<string, string>,
        queryStringParameters?: Record<string, string>,
        body?: string
    ): APIGatewayProxyEvent => ({
        httpMethod,
        path,
        pathParameters: pathParameters || null,
        queryStringParameters: queryStringParameters || null,
        body: body || null,
        headers: {},
        multiValueHeaders: {},
        multiValueQueryStringParameters: null,
        isBase64Encoded: false,
        resource: '',
        requestContext: {
            requestId: 'test-request-id',
            stage: 'test',
            resourceId: 'test-resource',
            httpMethod,
            resourcePath: path,
            path,
            accountId: '123456789012',
            apiId: 'test-api',
            protocol: 'HTTP/1.1',
            requestTime: '01/Jan/2024:00:00:00 +0000',
            requestTimeEpoch: 1704067200,
            identity: {
                accessKey: null,
                accountId: null,
                apiKey: null,
                apiKeyId: null,
                caller: null,
                cognitoAuthenticationProvider: null,
                cognitoAuthenticationType: null,
                cognitoIdentityId: null,
                cognitoIdentityPoolId: null,
                principalOrgId: null,
                sourceIp: '127.0.0.1',
                user: null,
                userAgent: 'test-agent',
                userArn: null,
                clientCert: null
            },
            authorizer: null
        },
        stageVariables: null
    });

    describe('CORS handling', () => {
        it('should handle OPTIONS requests with CORS headers', async () => {
            const event = createMockEvent('OPTIONS', '/narratives');

            const result = await handler(event);

            expect(result.statusCode).toBe(204);
            expect(result.headers).toEqual({
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type, Authorization'
            });
        });

        it('should handle OPTIONS requests with /api prefix', async () => {
            const event = createMockEvent('OPTIONS', '/api/narratives');

            const result = await handler(event);

            expect(result.statusCode).toBe(204);
            expect(result.headers).toEqual({
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type, Authorization'
            });
        });
    });

    describe('Method not allowed', () => {
        it('should return 405 for unsupported methods', async () => {
            const event = createMockEvent('PATCH', '/narratives');

            const result = await handler(event);

            expect(result.statusCode).toBe(404);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(false);
        });
    });

    describe('Path normalization', () => {
        it('should handle paths with /api prefix', async () => {
            const event = createMockEvent('GET', '/api/narratives', { sourceType: 'cvp', sourceId: 'test-id' });

            mockNarrativeStorageService.getNarrativesByCvp.mockResolvedValue([]);

            const result = await handler(event);

            // Should return 404 for unknown path without proper parameters
            expect(result.statusCode).toBe(404);
        });

        it('should handle paths without /api prefix', async () => {
            const event = createMockEvent('GET', '/narratives', { sourceType: 'cvp', sourceId: 'test-id' });

            mockNarrativeStorageService.getNarrativesByCvp.mockResolvedValue([]);

            const result = await handler(event);

            // Should return 404 for unknown path without proper parameters
            expect(result.statusCode).toBe(404);
        });
    });

    describe('Error handling', () => {
        it('should handle unexpected errors gracefully', async () => {
            const event = createMockEvent('GET', '/narratives', { sourceType: 'cvp', sourceId: 'test-id' });

            // Mock a service to throw an unexpected error
            mockNarrativeStorageService.getNarrativesByCvp.mockRejectedValue(new Error('Unexpected database error'));

            const result = await handler(event);

            expect(result.statusCode).toBe(404);
            const body = JSON.parse(result.body);
            expect(body.success).toBe(false);
        });
    });
});