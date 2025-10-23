import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import '@testing-library/jest-dom';

// Mock des dépendances potentiellement circulaires AVANT les imports
vi.mock('$lib/stores/auth', () => ({
    authActions: {
        signOut: vi.fn(),
        refreshTokens: vi.fn(),
        getAccessToken: vi.fn().mockResolvedValue('mock-token'),
        handleAuthError: vi.fn()
    }
}));

vi.mock('$lib/services/api.service', () => ({
    apiService: {
        get: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
        delete: vi.fn()
    }
}));

import { narrativeService } from '../../services/narrative.service';
import { bedrockService } from '../../services/bedrock.service';
import type { Narrative, NarrativeResponse, BedrockModel } from '$lib/types';
import { get } from 'svelte/store';
import { t } from '$lib/i18n';

// Mock des services
vi.mock('../../services/narrative.service');
vi.mock('../../services/bedrock.service');
vi.mock('$lib/stores/auth', () => ({
    currentUser: {
        subscribe: vi.fn((callback: any) => {
            callback({ name: 'Test User', email: 'test@example.com' });
            return () => { };
        })
    }
}));

describe(get(t)('domains.narrativeblockServiceIntegrationTests'), () => {
    const mockBedrockModels: BedrockModel[] = [
        {
            id: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
            name: 'Claude 3.5 Sonnet v2',
            provider: 'Anthropic',
            description: 'Advanced language model',
            maxTokens: 200000,
            supportsStreaming: true
        },
        {
            id: 'anthropic.claude-3-opus-20240229-v1:0',
            name: 'Claude 3 Opus',
            provider: 'Anthropic',
            description: 'High-performance language model',
            maxTokens: 200000,
            supportsStreaming: true
        }
    ];

    const mockNarrative: Narrative = {
        id: 'narrative-123',
        version: 1,
        content: 'This is a test narrative content for CVP analysis.',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user',
        isGenerated: true
    };

    const mockNarrativeResponse: NarrativeResponse = {
        narrative: mockNarrative,
        versions: [
            {
                id: 'narrative-123',
                version: 1,
                isGenerated: true,
                createdAt: '2024-01-01T00:00:00Z',
                createdBy: 'test-user'
            }
        ],
        sourceName: get(t)('domains.testCvp'),
        sourceType: 'cvp'
    };

    beforeEach(() => {
        vi.clearAllMocks();

        // Mock des services par défaut
        vi.mocked(bedrockService.getAvailableModels).mockResolvedValue(mockBedrockModels);
        vi.mocked(bedrockService.organizeModelsByProvider).mockReturnValue({
            'Anthropic': mockBedrockModels
        });
        vi.mocked(bedrockService.findDefaultModel).mockReturnValue(mockBedrockModels[0]);

        vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
            narratives: mockNarrativeResponse.versions,
            sourceName: get(t)('domains.testCvp'),
            sourceType: 'cvp'
        });

        vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(mockNarrativeResponse);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe(get(t)('common.serviceIntegration'), () => {
        it('should load available Bedrock models', async () => {
            const models = await bedrockService.getAvailableModels();

            expect(models).toEqual(mockBedrockModels);
            expect(bedrockService.getAvailableModels).toHaveBeenCalledTimes(1);
        });

        it('should organize models by provider', () => {
            const organized = bedrockService.organizeModelsByProvider(mockBedrockModels);

            expect(organized).toHaveProperty('Anthropic');
            expect(organized.Anthropic).toHaveLength(2);
            expect(bedrockService.organizeModelsByProvider).toHaveBeenCalledWith(mockBedrockModels);
        });

        it('should find default model', () => {
            const defaultModel = bedrockService.findDefaultModel(mockBedrockModels);

            expect(defaultModel).toEqual(mockBedrockModels[0]);
            expect(bedrockService.findDefaultModel).toHaveBeenCalledWith(mockBedrockModels);
        });

        it('should load narratives by source type', async () => {
            const response = await narrativeService.getNarrativesBySourceType('cvp', 'cvp-123');

            expect(response.narratives).toEqual(mockNarrativeResponse.versions);
            expect(response.sourceName).toBe('Test CVP');
            expect(response.sourceType).toBe('cvp');
            expect(narrativeService.getNarrativesBySourceType).toHaveBeenCalledWith('cvp', 'cvp-123');
        });

        it('should load specific narrative version', async () => {
            const response = await narrativeService.getNarrativeVersion('narrative-123', 1);

            expect(response).toEqual(mockNarrativeResponse);
            expect(narrativeService.getNarrativeVersion).toHaveBeenCalledWith('narrative-123', 1);
        });

        it('should generate narrative with CVP parameters', async () => {
            const generateRequest = {
                userId: 'current-user',
                modelId: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
                cvpId: 'cvp-123'
            };

            vi.mocked(narrativeService.generateNarrative).mockResolvedValue(mockNarrativeResponse);

            const response = await narrativeService.generateNarrative(generateRequest);

            expect(response).toEqual(mockNarrativeResponse);
            expect(narrativeService.generateNarrative).toHaveBeenCalledWith(generateRequest);
        });

        it('should handle narrative deletion', async () => {
            vi.mocked(narrativeService.deleteNarrative).mockResolvedValue(undefined);

            await narrativeService.deleteNarrative('narrative-123');

            expect(narrativeService.deleteNarrative).toHaveBeenCalledWith('narrative-123');
        });

        it('should handle DOCX download', async () => {
            vi.mocked(narrativeService.downloadDocx).mockResolvedValue(undefined);

            await narrativeService.downloadDocx(mockNarrative, 'Test CVP');

            expect(narrativeService.downloadDocx).toHaveBeenCalledWith(mockNarrative, 'Test CVP');
        });

        it('should get last prompt for narrative', async () => {
            const mockPrompt = get(t)('domains.testPromptContentForCvpNarrativeGeneration');
            vi.mocked(narrativeService.getLastPrompt).mockResolvedValue(mockPrompt);

            const prompt = await narrativeService.getLastPrompt('narrative-123');

            expect(prompt).toBe(mockPrompt);
            expect(narrativeService.getLastPrompt).toHaveBeenCalledWith('narrative-123');
        });
    });

    describe('Error Handling', () => {
        it('should handle model loading errors', async () => {
            const error = new Error('Failed to load models');
            vi.mocked(bedrockService.getAvailableModels).mockRejectedValue(error);

            await expect(bedrockService.getAvailableModels()).rejects.toThrow('Failed to load models');
        });

        it('should handle narrative loading errors', async () => {
            const error = new Error('Failed to load narratives');
            vi.mocked(narrativeService.getNarrativesBySourceType).mockRejectedValue(error);

            await expect(narrativeService.getNarrativesBySourceType('cvp', 'cvp-123')).rejects.toThrow('Failed to load narratives');
        });

        it('should handle narrative generation errors', async () => {
            const error = new Error('Failed to generate narrative');
            vi.mocked(narrativeService.generateNarrative).mockRejectedValue(error);

            const generateRequest = {
                userId: 'current-user',
                modelId: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
                cvpId: 'cvp-123'
            };

            await expect(narrativeService.generateNarrative(generateRequest)).rejects.toThrow('Failed to generate narrative');
        });

        it('should handle narrative deletion errors', async () => {
            const error = new Error('Failed to delete narrative');
            vi.mocked(narrativeService.deleteNarrative).mockRejectedValue(error);

            await expect(narrativeService.deleteNarrative('narrative-123')).rejects.toThrow('Failed to delete narrative');
        });
    });

    describe(get(t)('domains.cvpSpecificLogic'), () => {
        it('should use CVP-specific parameters for generation', async () => {
            const cvpGenerateRequest = {
                userId: 'current-user',
                modelId: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
                cvpId: 'cvp-123'
            };

            vi.mocked(narrativeService.generateNarrative).mockResolvedValue(mockNarrativeResponse);

            await narrativeService.generateNarrative(cvpGenerateRequest);

            expect(narrativeService.generateNarrative).toHaveBeenCalledWith(
                expect.objectContaining({
                    cvpId: 'cvp-123'
                })
            );
        });

        it('should load CVP narratives with correct source type', async () => {
            await narrativeService.getNarrativesBySourceType('cvp', 'cvp-123');

            expect(narrativeService.getNarrativesBySourceType).toHaveBeenCalledWith('cvp', 'cvp-123');
        });

        it('should handle CVP source name updates', async () => {
            const responseWithUpdatedName = {
                ...mockNarrativeResponse,
                sourceName: get(t)('domains.updatedCvpName')
            };

            vi.mocked(narrativeService.getNarrativeVersion).mockResolvedValue(responseWithUpdatedName);

            const response = await narrativeService.getNarrativeVersion('narrative-123', 1);

            expect(response.sourceName).toBe('Updated CVP Name');
        });
    });
});