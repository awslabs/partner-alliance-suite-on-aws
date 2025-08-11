import type {
  Narrative,
  NarrativeResponse,
  NarrativeListResponse,
  GenerateNarrativeRequest,
  UpdateNarrativeRequest
} from '../types';

// Service de génération de narratives

export interface NarrativeRequest {
  businessPlanId: string;
  context?: any;
}

export class NarrativeService {
  static async generateNarrative(request: NarrativeRequest): Promise<NarrativeResponse> {
    // Mock implementation pour les tests
    const narrative: Narrative = {
      id: `narrative-${Date.now()}`,
      version: 1,
      content: 'Generated narrative content based on SWOT Analysis',
      businessPlanId: request.businessPlanId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: 'current-user',
      isGenerated: true
    };

    return {
      narrative,
      sourceType: 'solution-matrix',
      sourceName: 'Test Matrix',
      versions: [{
        id: narrative.id,
        version: narrative.version,
        createdAt: narrative.createdAt,
        createdBy: narrative.createdBy,
        isGenerated: narrative.isGenerated
      }]
    };
  }

  async getNarrativesForSolutionMatrix(matrixId: string): Promise<NarrativeListResponse> {
    return {
      narratives: [],
      sourceType: 'solution-matrix',
      sourceName: 'Test Matrix'
    };
  }

  async getNarrativesForCVP(cvpId: string): Promise<NarrativeListResponse> {
    return {
      narratives: [],
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    };
  }

  async getNarrativeVersion(id: string, version: number): Promise<NarrativeResponse> {
    const narrative: Narrative = {
      id,
      version,
      content: 'Test narrative content',
      businessPlanId: 'test-bp',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: 'current-user',
      isGenerated: true
    };

    return {
      narrative,
      sourceType: 'solution-matrix',
      sourceName: 'Test Matrix',
      versions: [{
        id: narrative.id,
        version: narrative.version,
        createdAt: narrative.createdAt,
        createdBy: narrative.createdBy,
        isGenerated: narrative.isGenerated
      }]
    };
  }

  async generateNarrative(request: GenerateNarrativeRequest): Promise<NarrativeResponse> {
    const narrative: Narrative = {
      id: `narrative-${Date.now()}`,
      version: 1,
      content: 'Generated narrative content',
      businessPlanId: 'test-bp',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: request.userId,
      isGenerated: true
    };

    return {
      narrative,
      sourceType: 'solution-matrix',
      sourceName: 'Test Matrix',
      versions: [{
        id: narrative.id,
        version: narrative.version,
        createdAt: narrative.createdAt,
        createdBy: narrative.createdBy,
        isGenerated: narrative.isGenerated
      }]
    };
  }

  async updateNarrative(request: UpdateNarrativeRequest): Promise<NarrativeResponse> {
    const narrative: Narrative = {
      id: request.id,
      version: 1,
      content: request.content,
      businessPlanId: 'test-bp',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: request.userId,
      isGenerated: false
    };

    return {
      narrative,
      sourceType: 'solution-matrix',
      sourceName: 'Test Matrix',
      versions: [{
        id: narrative.id,
        version: narrative.version,
        createdAt: narrative.createdAt,
        createdBy: narrative.createdBy,
        isGenerated: narrative.isGenerated
      }]
    };
  }

  async deleteNarrative(id: string): Promise<void> {
    // Mock implementation
  }

  async getNarrativesBySourceType(sourceType: string, sourceId: string): Promise<NarrativeListResponse> {
    return {
      narratives: [],
      sourceType: sourceType as any,
      sourceName: 'Test Source'
    };
  }

  async exportToDocx(narrative: Narrative, sourceName: string): Promise<Blob> {
    return new Blob(['Mock DOCX content'], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  async downloadDocx(narrative: Narrative, sourceName: string): Promise<void> {
    const blob = await this.exportToDocx(narrative, sourceName);
    // Mock download logic
  }

  estimateFileSize(narrative: Narrative): number {
    return narrative.content.length * 2; // Estimation simple
  }

  async getLastPrompt(narrativeId: string): Promise<string> {
    return 'Mock prompt content';
  }
}

// Export d'instance pour compatibilité
export const narrativeService = new NarrativeService();