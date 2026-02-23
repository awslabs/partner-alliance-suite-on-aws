import { describe, it, expect, vi, beforeEach } from 'vitest';
import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { SolutionMatrix, Roadmap, Workstream, Activity, Milestone } from '../../../../src/shared/types';

// Mock des services AVANT les imports
vi.mock('../../../../src/domains/solution-matrix/services/matrix-storage.service');
vi.mock('../../../../src/domains/solution-matrix/services/matrix-validation.service');
vi.mock('../../../../src/domains/solution-matrix/services/roadmap.service');
vi.mock('../../../../src/shared/services/completion-calculator.service');

// Imports APRÈS les mocks
import {
    createRoadmap,
    getRoadmap,
    updateRoadmap,
    deleteRoadmap,
    createWorkstream,
    createActivity,
    createMilestone
} from '../../../../src/domains/solution-matrix/handlers/roadmap-handler';
import { matrixStorageService } from '../../../../src/domains/solution-matrix/services/matrix-storage.service';
import { matrixValidationService } from '../../../../src/domains/solution-matrix/services/matrix-validation.service';
import { roadmapService } from '../../../../src/domains/solution-matrix/services/roadmap.service';
import { completionCalculatorService } from '../../../../src/shared/services/completion-calculator.service';

describe('Roadmap Handler', () => {
    const mockContext = {
        awsRequestId: 'test-request-id',
        functionName: 'test-function',
        functionVersion: '1',
        invokedFunctionArn: 'arn:aws:lambda:us-east-1:123456789012:function:test',
        memoryLimitInMB: '128',
        logGroupName: '/aws/lambda/test',
        logStreamName: '2024/01/01/[$LATEST]test',
        getRemainingTimeInMillis: () => 30000,
        done: vi.fn(),
        fail: vi.fn(),
        succeed: vi.fn(),
        callbackWaitsForEmptyEventLoop: true
    } as Context;

    const mockUser = {
        userId: 'user-123',
        email: 'test@example.com',
        name: 'Test User'
    };

    const mockMatrix: SolutionMatrix = {
        id: 'matrix-123',
        name: 'Test Matrix',
        description: 'Test Description',
        businessPlanId: 'bp-123',
        rows: [],
        columns: [],
        cells: [],
        createdAt: '2024-01-01T00:00:00Z',
        createdBy: 'user-123',
        updatedAt: '2024-01-01T00:00:00Z',
        updatedBy: 'user-123'
    };

    const mockRoadmap: Roadmap = {
        id: 'roadmap-123',
        title: 'Test Roadmap',
        description: 'Test Description',
        startDate: '2024-01-01',
        endDate: '2024-12-31',
        workstreams: [],
        createdAt: '2024-01-01T00:00:00Z',
        createdBy: 'user-123',
        updatedAt: '2024-01-01T00:00:00Z',
        updatedBy: 'user-123'
    };

    const mockWorkstream: Workstream = {
        id: 'workstream-123',
        name: 'Test Workstream',
        description: 'Test Description',
        order: 0,
        activities: [],
        milestones: []
    };

    const mockActivity: Activity = {
        id: 'activity-123',
        name: 'Test Activity',
        description: 'Test Description',
        startDate: '2024-01-01',
        endDate: '2024-01-31',
        status: 'not-started',
        createdAt: '2024-01-01T00:00:00Z',
        createdBy: 'user-123'
    };

    const mockMilestone: Milestone = {
        id: 'milestone-123',
        name: 'Test Milestone',
        description: 'Test Description',
        date: '2024-06-30',
        status: 'pending',
        createdAt: '2024-01-01T00:00:00Z',
        createdBy: 'user-123'
    };

    beforeEach(() => {
        vi.clearAllMocks();
    });

    const createMockEvent = (
        pathParameters: Record<string, string> = {},
        body: any = null
    ): APIGatewayProxyEvent => ({
        body: body ? JSON.stringify(body) : null,
        headers: {},
        multiValueHeaders: {},
        httpMethod: 'POST',
        isBase64Encoded: false,
        path: '/solution-matrix/matrix-123/roadmap',
        pathParameters,
        queryStringParameters: null,
        multiValueQueryStringParameters: null,
        stageVariables: null,
        requestContext: {
            accountId: '123456789012',
            apiId: 'test-api',
            authorizer: {
                claims: {
                    sub: mockUser.userId,
                    email: mockUser.email,
                    name: mockUser.name
                }
            },
            protocol: 'HTTP/1.1',
            httpMethod: 'POST',
            identity: {
                accessKey: null,
                accountId: null,
                apiKey: null,
                apiKeyId: null,
                caller: null,
                clientCert: null,
                cognitoAuthenticationProvider: null,
                cognitoAuthenticationType: null,
                cognitoIdentityId: null,
                cognitoIdentityPoolId: null,
                principalOrgId: null,
                sourceIp: '127.0.0.1',
                user: null,
                userAgent: 'test-agent',
                userArn: null
            },
            path: '/solution-matrix/matrix-123/roadmap',
            stage: 'test',
            requestId: 'test-request-id',
            requestTimeEpoch: Date.now(),
            resourceId: 'test-resource',
            resourcePath: '/solution-matrix/{id}/roadmap'
        },
        resource: '/solution-matrix/{id}/roadmap'
    });

    describe('createRoadmap', () => {
        it('should create roadmap successfully', async () => {
            const event = createMockEvent(
                { id: 'matrix-123' },
                {
                    title: 'Test Roadmap',
                    description: 'Test Description',
                    startDate: '2024-01-01',
                    endDate: '2024-12-31'
                }
            );

            vi.mocked(matrixStorageService.getMatrix).mockResolvedValue(mockMatrix);
            vi.mocked(roadmapService.createRoadmap).mockReturnValue(mockRoadmap);
            vi.mocked(matrixStorageService.saveMatrix).mockResolvedValue(undefined);

            const result = await createRoadmap(event, mockContext);

            expect(result.statusCode).toBe(201);
            expect(matrixValidationService.validateRoadmapConfig).toHaveBeenCalled();
            expect(roadmapService.createRoadmap).toHaveBeenCalled();
            expect(matrixStorageService.saveMatrix).toHaveBeenCalled();
            expect(completionCalculatorService.invalidateCompletionCache).toHaveBeenCalledWith('bp-123');
        });

        it('should throw error if matrix not found', async () => {
            const event = createMockEvent(
                { id: 'matrix-123' },
                { title: 'Test Roadmap' }
            );

            vi.mocked(matrixStorageService.getMatrix).mockResolvedValue(null);

            await expect(createRoadmap(event, mockContext)).rejects.toThrow('Solution matrix with id matrix-123 not found');
        });

        it('should throw error if roadmap already exists', async () => {
            const event = createMockEvent(
                { id: 'matrix-123' },
                { title: 'Test Roadmap' }
            );

            const matrixWithRoadmap = { ...mockMatrix, roadmap: mockRoadmap };
            vi.mocked(matrixStorageService.getMatrix).mockResolvedValue(matrixWithRoadmap);

            await expect(createRoadmap(event, mockContext)).rejects.toThrow('Roadmap already exists for this matrix');
        });
    });

    describe('getRoadmap', () => {
        it('should get roadmap successfully', async () => {
            const event = createMockEvent({ id: 'matrix-123' });
            const matrixWithRoadmap = { ...mockMatrix, roadmap: mockRoadmap };

            vi.mocked(matrixStorageService.getMatrix).mockResolvedValue(matrixWithRoadmap);

            const result = await getRoadmap(event, mockContext);

            expect(result.statusCode).toBe(200);
            const body = JSON.parse(result.body);
            expect(body.data).toEqual(mockRoadmap);
        });

        it('should throw error if matrix not found', async () => {
            const event = createMockEvent({ id: 'matrix-123' });

            vi.mocked(matrixStorageService.getMatrix).mockResolvedValue(null);

            await expect(getRoadmap(event, mockContext)).rejects.toThrow('Solution matrix with id matrix-123 not found');
        });

        it('should throw error if roadmap not found', async () => {
            const event = createMockEvent({ id: 'matrix-123' });
            // Créer une copie fraîche sans roadmap
            const matrixWithoutRoadmap = { ...mockMatrix };
            delete (matrixWithoutRoadmap as any).roadmap;

            vi.mocked(matrixStorageService.getMatrix).mockResolvedValue(matrixWithoutRoadmap);

            await expect(getRoadmap(event, mockContext)).rejects.toThrow('No roadmap found for this matrix');
        });
    });

    describe('updateRoadmap', () => {
        it('should update roadmap successfully', async () => {
            const event = createMockEvent(
                { id: 'matrix-123' },
                {
                    title: 'Updated Roadmap',
                    description: 'Updated Description'
                }
            );

            const matrixWithRoadmap = { ...mockMatrix, roadmap: mockRoadmap };
            const updatedRoadmap = { ...mockRoadmap, title: 'Updated Roadmap' };

            vi.mocked(matrixStorageService.getMatrix).mockResolvedValue(matrixWithRoadmap);
            vi.mocked(roadmapService.updateRoadmap).mockReturnValue(updatedRoadmap);
            vi.mocked(matrixStorageService.saveMatrix).mockResolvedValue(undefined);

            const result = await updateRoadmap(event, mockContext);

            expect(result.statusCode).toBe(200);
            expect(matrixValidationService.validateRoadmapUpdate).toHaveBeenCalled();
            expect(roadmapService.updateRoadmap).toHaveBeenCalled();
            expect(matrixStorageService.saveMatrix).toHaveBeenCalled();
            expect(completionCalculatorService.invalidateCompletionCache).toHaveBeenCalledWith('bp-123');
        });

        it('should throw error if matrix not found', async () => {
            const event = createMockEvent(
                { id: 'matrix-123' },
                { title: 'Updated Roadmap' }
            );

            vi.mocked(matrixStorageService.getMatrix).mockResolvedValue(null);

            await expect(updateRoadmap(event, mockContext)).rejects.toThrow('Solution matrix with id matrix-123 not found');
        });

        it('should throw error if roadmap not found', async () => {
            const event = createMockEvent(
                { id: 'matrix-123' },
                { title: 'Updated Roadmap' }
            );
            // Créer une copie fraîche sans roadmap
            const matrixWithoutRoadmap = { ...mockMatrix };
            delete (matrixWithoutRoadmap as any).roadmap;

            vi.mocked(matrixStorageService.getMatrix).mockResolvedValue(matrixWithoutRoadmap);

            await expect(updateRoadmap(event, mockContext)).rejects.toThrow('No roadmap found for this matrix');
        });
    });

    describe('deleteRoadmap', () => {
        it('should delete roadmap successfully', async () => {
            const event = createMockEvent({ id: 'matrix-123' });
            const matrixWithRoadmap = { ...mockMatrix, roadmap: mockRoadmap };

            vi.mocked(matrixStorageService.getMatrix).mockResolvedValue(matrixWithRoadmap);
            vi.mocked(matrixStorageService.saveMatrix).mockResolvedValue(undefined);

            const result = await deleteRoadmap(event, mockContext);

            expect(result.statusCode).toBe(204);
            expect(matrixStorageService.saveMatrix).toHaveBeenCalled();
            expect(completionCalculatorService.invalidateCompletionCache).toHaveBeenCalledWith('bp-123');
        });

        it('should throw error if matrix not found', async () => {
            const event = createMockEvent({ id: 'matrix-123' });

            vi.mocked(matrixStorageService.getMatrix).mockResolvedValue(null);

            await expect(deleteRoadmap(event, mockContext)).rejects.toThrow('Solution matrix with id matrix-123 not found');
        });

        it('should throw error if roadmap not found', async () => {
            const event = createMockEvent({ id: 'matrix-123' });
            // Créer une copie fraîche sans roadmap
            const matrixWithoutRoadmap = { ...mockMatrix };
            delete (matrixWithoutRoadmap as any).roadmap;

            vi.mocked(matrixStorageService.getMatrix).mockResolvedValue(matrixWithoutRoadmap);

            await expect(deleteRoadmap(event, mockContext)).rejects.toThrow('No roadmap found for this matrix');
        });
    });

    describe('createWorkstream', () => {
        it('should create workstream successfully', async () => {
            const event = createMockEvent(
                { id: 'matrix-123' },
                {
                    name: 'Test Workstream',
                    description: 'Test Description'
                }
            );

            const matrixWithRoadmap = { ...mockMatrix, roadmap: mockRoadmap };

            vi.mocked(matrixStorageService.getMatrix).mockResolvedValue(matrixWithRoadmap);
            vi.mocked(roadmapService.createWorkstream).mockReturnValue(mockWorkstream);
            vi.mocked(matrixStorageService.saveMatrix).mockResolvedValue(undefined);

            const result = await createWorkstream(event, mockContext);

            expect(result.statusCode).toBe(201);
            expect(matrixValidationService.validateWorkstream).toHaveBeenCalled();
            expect(roadmapService.createWorkstream).toHaveBeenCalled();
            expect(matrixStorageService.saveMatrix).toHaveBeenCalled();
        });

        it('should throw error if matrix or roadmap not found', async () => {
            const event = createMockEvent(
                { id: 'matrix-123' },
                { name: 'Test Workstream' }
            );

            vi.mocked(matrixStorageService.getMatrix).mockResolvedValue(null);

            await expect(createWorkstream(event, mockContext)).rejects.toThrow('Matrix or roadmap not found');
        });
    });

    describe('createActivity', () => {
        it('should create activity successfully', async () => {
            const event = createMockEvent(
                { id: 'matrix-123', workstreamId: 'workstream-123' },
                {
                    name: 'Test Activity',
                    description: 'Test Description',
                    startDate: '2024-01-01',
                    endDate: '2024-01-31'
                }
            );

            const matrixWithRoadmap = {
                ...mockMatrix,
                roadmap: { ...mockRoadmap, workstreams: [mockWorkstream] }
            };

            vi.mocked(matrixStorageService.getMatrix).mockResolvedValue(matrixWithRoadmap);
            vi.mocked(roadmapService.findWorkstream).mockReturnValue(mockWorkstream);
            vi.mocked(roadmapService.createActivity).mockReturnValue(mockActivity);
            vi.mocked(matrixStorageService.saveMatrix).mockResolvedValue(undefined);

            const result = await createActivity(event, mockContext);

            expect(result.statusCode).toBe(201);
            expect(matrixValidationService.validateActivity).toHaveBeenCalled();
            expect(roadmapService.createActivity).toHaveBeenCalled();
            expect(matrixStorageService.saveMatrix).toHaveBeenCalled();
        });

        it('should throw error if matrix or roadmap not found', async () => {
            const event = createMockEvent(
                { id: 'matrix-123', workstreamId: 'workstream-123' },
                { name: 'Test Activity' }
            );

            vi.mocked(matrixStorageService.getMatrix).mockResolvedValue(null);

            await expect(createActivity(event, mockContext)).rejects.toThrow('Matrix or roadmap not found');
        });

        it('should throw error if workstream not found', async () => {
            const event = createMockEvent(
                { id: 'matrix-123', workstreamId: 'workstream-123' },
                { name: 'Test Activity' }
            );

            const matrixWithRoadmap = { ...mockMatrix, roadmap: mockRoadmap };

            vi.mocked(matrixStorageService.getMatrix).mockResolvedValue(matrixWithRoadmap);
            vi.mocked(roadmapService.findWorkstream).mockReturnValue(null);

            await expect(createActivity(event, mockContext)).rejects.toThrow('Workstream not found');
        });
    });

    describe('createMilestone', () => {
        it('should create milestone successfully', async () => {
            const event = createMockEvent(
                { id: 'matrix-123', workstreamId: 'workstream-123' },
                {
                    name: 'Test Milestone',
                    description: 'Test Description',
                    date: '2024-06-30'
                }
            );

            const matrixWithRoadmap = {
                ...mockMatrix,
                roadmap: { ...mockRoadmap, workstreams: [mockWorkstream] }
            };

            vi.mocked(matrixStorageService.getMatrix).mockResolvedValue(matrixWithRoadmap);
            vi.mocked(roadmapService.findWorkstream).mockReturnValue(mockWorkstream);
            vi.mocked(roadmapService.createMilestone).mockReturnValue(mockMilestone);
            vi.mocked(matrixStorageService.saveMatrix).mockResolvedValue(undefined);

            const result = await createMilestone(event, mockContext);

            expect(result.statusCode).toBe(201);
            expect(matrixValidationService.validateMilestone).toHaveBeenCalled();
            expect(roadmapService.createMilestone).toHaveBeenCalled();
            expect(matrixStorageService.saveMatrix).toHaveBeenCalled();
        });

        it('should throw error if matrix or roadmap not found', async () => {
            const event = createMockEvent(
                { id: 'matrix-123', workstreamId: 'workstream-123' },
                { name: 'Test Milestone' }
            );

            vi.mocked(matrixStorageService.getMatrix).mockResolvedValue(null);

            await expect(createMilestone(event, mockContext)).rejects.toThrow('Matrix or roadmap not found');
        });

        it('should throw error if workstream not found', async () => {
            const event = createMockEvent(
                { id: 'matrix-123', workstreamId: 'workstream-123' },
                { name: 'Test Milestone' }
            );

            const matrixWithRoadmap = { ...mockMatrix, roadmap: mockRoadmap };

            vi.mocked(matrixStorageService.getMatrix).mockResolvedValue(matrixWithRoadmap);
            vi.mocked(roadmapService.findWorkstream).mockReturnValue(null);

            await expect(createMilestone(event, mockContext)).rejects.toThrow('Workstream not found');
        });
    });
});
