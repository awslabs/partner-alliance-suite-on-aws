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

  async getNarrativesForSwot(swotId: string): Promise<NarrativeListResponse> {
    return {
      narratives: [],
      sourceType: 'swot',
      sourceName: 'Analyse SWOT'
    };
  }

  async getNarrativesForBusinessPlan(businessPlanId: string): Promise<NarrativeListResponse> {
    return {
      narratives: [],
      sourceType: 'business-plan',
      sourceName: 'Business Plan'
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
      content: this.generateMockContent(request),
      businessPlanId: request.businessPlanId || 'test-bp',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: request.userId,
      isGenerated: true,
      ...(request.solutionMatrixId && { solutionMatrixId: request.solutionMatrixId }),
      ...(request.cvpId && { cvpId: request.cvpId }),
      ...(request.swotId && { swotId: request.swotId })
    };

    const sourceType = request.businessPlanId ? 'business-plan' : 
                      request.swotId ? 'swot' : 
                      request.cvpId ? 'cvp' : 'solution-matrix';
    
    const sourceName = request.businessPlanId ? 'Business Plan' :
                      request.swotId ? 'Analyse SWOT' : 
                      request.cvpId ? 'CVP' : 'Matrice de Solutions';

    return {
      narrative,
      sourceType,
      sourceName,
      versions: [{
        id: narrative.id,
        version: narrative.version,
        createdAt: narrative.createdAt,
        createdBy: narrative.createdBy,
        isGenerated: narrative.isGenerated
      }]
    };
  }

  private generateMockContent(request: GenerateNarrativeRequest): string {
    if (request.businessPlanId) {
      return `# Business Plan - Narrative Stratégique

## Synthèse Exécutive

Ce business plan présente une stratégie complète basée sur une analyse approfondie de notre environnement concurrentiel et de nos capacités internes.

## Analyse Stratégique

### Analyse SWOT
Notre analyse SWOT révèle des opportunités significatives de croissance tout en identifiant les défis à relever pour assurer notre succès.

### Matrice des Solutions
La matrice des solutions démontre l'alignement entre nos offres et les besoins spécifiques de nos segments clients cibles.

### Roadmap d'Exécution
Notre roadmap détaille les étapes clés et les jalons critiques pour la mise en œuvre de cette stratégie.

## Recommandations

Basé sur cette analyse complète, nous recommandons une approche phased qui maximise nos avantages concurrentiels tout en minimisant les risques identifiés.

## Prochaines Étapes

L'exécution de ce plan nécessite un engagement coordonné de toutes les parties prenantes et un suivi rigoureux des indicateurs de performance clés.`;
    } else if (request.swotId) {
      return `# Narrative basé sur l'Analyse SWOT

## Synthèse Stratégique

Cette analyse SWOT révèle les éléments clés de notre positionnement stratégique et guide nos décisions futures.

### Forces Identifiées
Nos principales forces constituent les fondations sur lesquelles nous pouvons construire notre stratégie de croissance.

### Faiblesses à Adresser
Les faiblesses identifiées nécessitent une attention particulière et des plans d'action ciblés.

### Opportunités à Saisir
Le marché présente des opportunités que nous devons évaluer et exploiter de manière stratégique.

### Menaces à Anticiper
Les menaces identifiées requièrent une surveillance continue et des mesures préventives.

## Recommandations Stratégiques

Basé sur cette analyse, nous recommandons une approche équilibrée qui capitalise sur nos forces, adresse nos faiblesses, saisit les opportunités et atténue les menaces.`;
    } else if (request.cvpId) {
      return 'Narrative généré basé sur la Customer Value Proposition...';
    } else {
      return 'Narrative généré basé sur la Matrice de Solutions...';
    }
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
    if (sourceType === 'swot') {
      return this.getNarrativesForSwot(sourceId);
    } else if (sourceType === 'cvp') {
      return this.getNarrativesForCVP(sourceId);
    } else if (sourceType === 'business-plan') {
      return this.getNarrativesForBusinessPlan(sourceId);
    } else {
      return this.getNarrativesForSolutionMatrix(sourceId);
    }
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