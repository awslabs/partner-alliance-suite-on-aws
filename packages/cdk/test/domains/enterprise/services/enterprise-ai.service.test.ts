// ============================================================================
// ENTERPRISE AI SERVICE TESTS
// ============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { EnterpriseAIService } from '../../../../src/domains/enterprise/services/enterprise-ai.service';
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { AIServiceError } from '../../../../src/domains/enterprise/types/enterprise.types';
import type { AIPopulateResponse } from '../../../../src/shared/types/index';

// ============================================================================
// MOCKS
// ============================================================================

// Store the last command for inspection in tests
let lastInvokeModelCommand: any = null;

vi.mock('@aws-sdk/client-bedrock-runtime', () => ({
  BedrockRuntimeClient: vi.fn(),
  InvokeModelCommand: vi.fn(function(input) {
    lastInvokeModelCommand = input;
    return { input };
  })
}));

// ============================================================================
// TEST HELPERS
// ============================================================================

function createMockBedrockResponse(content: string) {
  const encoder = new TextEncoder();
  return {
    body: encoder.encode(JSON.stringify({
      content: [{ text: content }]
    }))
  };
}

// ============================================================================
// TESTS
// ============================================================================

describe('EnterpriseAIService', () => {
  let service: EnterpriseAIService;
  let mockSend: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockSend = vi.fn();
    vi.mocked(BedrockRuntimeClient).mockImplementation(function() { return {
      send: mockSend
    } as any; });

    service = new EnterpriseAIService();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // ==========================================================================
  // CONFIGURATION
  // ==========================================================================

  describe('Configuration', () => {
    it('should be properly configured', () => {
      expect(service.isConfigured()).toBe(true);
    });

    it('should return configuration details', () => {
      const config = service.getConfiguration();
      
      expect(config).toHaveProperty('modelId');
      expect(config).toHaveProperty('maxTokens');
      expect(config).toHaveProperty('temperature');
      expect(config).toHaveProperty('topP');
      expect(config).toHaveProperty('region');
      expect(config.temperature).toBeLessThanOrEqual(1);
      expect(config.topP).toBeLessThanOrEqual(1);
    });
  });

  // ==========================================================================
  // SUCCESSFUL POPULATION
  // ==========================================================================

  describe('Successful Population', () => {
    it('should populate enterprise data successfully', async () => {
      const mockAIResponse = JSON.stringify({
        sector: 'Technology',
        size: '251-5000',
        description: 'A leading tech company',
        website: 'https://example.com',
        headquarters: 'Paris, France',
        strategy: 'Innovation and growth',
        estimatedRevenue: 5000000,
        estimatedEmployees: 500
      });

      mockSend.mockResolvedValue(createMockBedrockResponse(mockAIResponse));

      const result = await service.populateEnterpriseData('Test Company');

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.sector).toBe('Technology');
      expect(result.data?.size).toBe('251-5000');
      expect(result.fieldsPopulated).toHaveLength(8);
    });

    it('should handle partial data from AI', async () => {
      const mockAIResponse = JSON.stringify({
        sector: 'Finance',
        size: '11-250'
      });

      mockSend.mockResolvedValue(createMockBedrockResponse(mockAIResponse));

      const result = await service.populateEnterpriseData('Finance Corp');

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.sector).toBe('Finance');
      expect(result.data?.size).toBe('11-250');
      expect(result.fieldsPopulated).toHaveLength(2);
    });

    it('should handle AI response with markdown code blocks', async () => {
      const mockAIResponse = '```json\n' + JSON.stringify({
        sector: 'Healthcare',
        size: '5000+'
      }) + '\n```';

      mockSend.mockResolvedValue(createMockBedrockResponse(mockAIResponse));

      const result = await service.populateEnterpriseData('Health Inc');

      expect(result.success).toBe(true);
      expect(result.data?.sector).toBe('Healthcare');
    });
  });

  // ==========================================================================
  // VALIDATION
  // ==========================================================================

  describe('Data Validation', () => {
    it('should reject invalid company name', async () => {
      const result = await service.populateEnterpriseData('');

      expect(result.success).toBe(false);
      expect(result.error).toContain('invalide');
    });

    it('should sanitize company name', async () => {
      const mockAIResponse = JSON.stringify({ sector: 'Tech' });
      mockSend.mockResolvedValue(createMockBedrockResponse(mockAIResponse));

      await service.populateEnterpriseData('  <script>Test</script>  ');

      expect(mockSend).toHaveBeenCalled();
      expect(lastInvokeModelCommand).toBeDefined();
      const body = JSON.parse(lastInvokeModelCommand.body);
      expect(body.messages[0].content).not.toContain('<script>');
    });

    it('should validate enterprise size enum', async () => {
      const mockAIResponse = JSON.stringify({
        sector: 'Tech',
        size: 'INVALID_SIZE'
      });

      mockSend.mockResolvedValue(createMockBedrockResponse(mockAIResponse));

      const result = await service.populateEnterpriseData('Test');

      expect(result.success).toBe(true);
      expect(result.data?.size).toBeUndefined(); // Invalid size should be filtered out
    });

    it('should validate website URL format', async () => {
      const mockAIResponse = JSON.stringify({
        website: 'not-a-url'
      });

      mockSend.mockResolvedValue(createMockBedrockResponse(mockAIResponse));

      const result = await service.populateEnterpriseData('Test');

      // When all data is invalid, service returns success: false
      expect(result.success).toBe(false);
      expect(result.error).toContain('Aucune information trouvée');
    });

    it('should validate numeric fields', async () => {
      const mockAIResponse = JSON.stringify({
        estimatedRevenue: -1000,
        estimatedEmployees: 0
      });

      mockSend.mockResolvedValue(createMockBedrockResponse(mockAIResponse));

      const result = await service.populateEnterpriseData('Test');

      // When all data is invalid, service returns success: false
      expect(result.success).toBe(false);
      expect(result.error).toContain('Aucune information trouvée');
    });

    it('should validate string field lengths', async () => {
      const mockAIResponse = JSON.stringify({
        sector: 'A'.repeat(150), // Too long
        description: 'B'.repeat(1500), // Too long
        headquarters: 'C'.repeat(600) // Too long
      });

      mockSend.mockResolvedValue(createMockBedrockResponse(mockAIResponse));

      const result = await service.populateEnterpriseData('Test');

      // When all data is invalid, service returns success: false
      expect(result.success).toBe(false);
      expect(result.error).toContain('Aucune information trouvée');
    });
  });

  // ==========================================================================
  // ERROR HANDLING
  // ==========================================================================

  describe('Error Handling', () => {
    it('should handle no data found', async () => {
      const mockAIResponse = JSON.stringify({});
      mockSend.mockResolvedValue(createMockBedrockResponse(mockAIResponse));

      const result = await service.populateEnterpriseData('Unknown Company');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Aucune information');
    });

    it('should handle invalid JSON response', async () => {
      mockSend.mockResolvedValue(createMockBedrockResponse('Invalid JSON'));

      const result = await service.populateEnterpriseData('Test');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Aucune information');
    });

    it('should handle Bedrock access denied error', async () => {
      mockSend.mockRejectedValue(new Error('AccessDenied'));

      const result = await service.populateEnterpriseData('Test');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Permissions insuffisantes');
    });

    it('should handle Bedrock throttling error', async () => {
      mockSend.mockRejectedValue(new Error('ThrottlingException'));

      const result = await service.populateEnterpriseData('Test');

      expect(result.success).toBe(false);
      expect(result.error).toContain('temporairement surchargé');
    });

    it('should handle Bedrock validation error', async () => {
      mockSend.mockRejectedValue(new Error('ValidationException'));

      const result = await service.populateEnterpriseData('Test');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Requête invalide');
    });

    it('should handle generic Bedrock errors', async () => {
      mockSend.mockRejectedValue(new Error('Unknown error'));

      const result = await service.populateEnterpriseData('Test');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Échec de l\'appel au service IA');
    });

    it('should handle unexpected response format', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({ unexpected: 'format' }))
      });

      const result = await service.populateEnterpriseData('Test');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  // ==========================================================================
  // BEDROCK INTEGRATION
  // ==========================================================================

  describe('Bedrock Integration', () => {
    it('should call Bedrock with correct parameters', async () => {
      const mockAIResponse = JSON.stringify({ sector: 'Tech' });
      mockSend.mockResolvedValue(createMockBedrockResponse(mockAIResponse));

      await service.populateEnterpriseData('Test Company');

      expect(mockSend).toHaveBeenCalledTimes(1);
      const callArgs = mockSend.mock.calls[0][0];
      
      expect(callArgs.input).toBeDefined();
      expect(lastInvokeModelCommand).toBeDefined();
      expect(lastInvokeModelCommand.modelId).toBeDefined();
      expect(lastInvokeModelCommand.contentType).toBe('application/json');
      expect(lastInvokeModelCommand.accept).toBe('application/json');
      
      const body = JSON.parse(lastInvokeModelCommand.body);
      expect(body.anthropic_version).toBe('bedrock-2023-05-31');
      expect(body.messages).toHaveLength(1);
      expect(body.messages[0].role).toBe('user');
      expect(body.messages[0].content).toContain('Test Company');
    });

    it('should use configured model parameters', async () => {
      const mockAIResponse = JSON.stringify({ sector: 'Tech' });
      mockSend.mockResolvedValue(createMockBedrockResponse(mockAIResponse));

      await service.populateEnterpriseData('Test');

      expect(lastInvokeModelCommand).toBeDefined();
      const body = JSON.parse(lastInvokeModelCommand.body);
      
      expect(body.max_tokens).toBeGreaterThan(0);
      expect(body.temperature).toBeGreaterThanOrEqual(0);
      expect(body.temperature).toBeLessThanOrEqual(1);
      expect(body.top_p).toBeGreaterThanOrEqual(0);
      expect(body.top_p).toBeLessThanOrEqual(1);
    });
  });

  // ==========================================================================
  // EDGE CASES
  // ==========================================================================

  describe('Edge Cases', () => {
    it('should handle very long company names', async () => {
      const longName = 'A'.repeat(300);
      const mockAIResponse = JSON.stringify({ sector: 'Tech' });
      mockSend.mockResolvedValue(createMockBedrockResponse(mockAIResponse));

      const result = await service.populateEnterpriseData(longName);

      expect(result.success).toBe(true);
      // Verify the request was made
      expect(lastInvokeModelCommand).toBeDefined();
      const body = JSON.parse(lastInvokeModelCommand.body);
      expect(body.messages[0].content).toBeDefined();
    });

    it('should handle special characters in company name', async () => {
      const mockAIResponse = JSON.stringify({ sector: 'Tech' });
      mockSend.mockResolvedValue(createMockBedrockResponse(mockAIResponse));

      await service.populateEnterpriseData('Société & Cie <test>');

      expect(mockSend).toHaveBeenCalled();
      expect(lastInvokeModelCommand).toBeDefined();
      const body = JSON.parse(lastInvokeModelCommand.body);
      expect(body.messages[0].content).not.toContain('<test>');
    });

    it('should handle whitespace-only company name', async () => {
      const result = await service.populateEnterpriseData('   ');

      expect(result.success).toBe(false);
      expect(result.error).toContain('invalide');
    });

    it('should handle null response from Bedrock', async () => {
      mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({ content: [] }))
      });

      const result = await service.populateEnterpriseData('Test');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  // Coverage Placeholders supprimés - voir COVERAGE-IMPROVEMENTS-2025-10-20.md
});
