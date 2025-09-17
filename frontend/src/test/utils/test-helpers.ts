// Utilitaires pour les tests
import type { WorkingBackwardsPostIt, WorkingBackwardsQuestion } from '$lib/types/domains.types';
  import { t } from '$lib/utils/temp-i18n';

/**
 * Crée un mock complet de WorkingBackwardsPostIt avec toutes les propriétés requises
 */
export function createMockWorkingBackwardsPostIt(
  overrides: Partial<WorkingBackwardsPostIt> = {}
): WorkingBackwardsPostIt {
  return {
    id: 'postit-1',
    analysisId: 'test-analysis-001',
    question: 'customer' as WorkingBackwardsQuestion,
    content: 'Test content',
    votes: 5,
    position: { x: 100, y: 200 },
    connections: [],
    stackChildren: [],
    stackOrder: 0,
    connectionsRight: [],
    connectionsLeft: [],
    createdAt: '2024-01-15T10:30:00Z',
    updatedAt: '2024-01-15T10:30:00Z',
    createdBy: 'test-user@example.com',
    ...overrides
  };
}

/**
 * Crée un tableau de mocks WorkingBackwardsPostIt
 */
export function createMockWorkingBackwardsPostIts(count: number = 3): WorkingBackwardsPostIt[] {
  const questions: WorkingBackwardsQuestion[] = ['customer', 'problem', 'big_idea', 'validation', 'experience'];
  
  return Array.from({ length: count }, (_, index) => 
    createMockWorkingBackwardsPostIt({
      id: `postit-${index + 1}`,
      question: questions[index % questions.length],
      content: `Test content ${index + 1}`,
      position: { x: 100 + (index * 200), y: 200 },
      votes: 5 + index
    })
  );
}

/**
 * Crée un mock NarrativeResponse correct
 */
export function createMockNarrativeResponse(
  sourceType: string,
  content: string = 'Test narrative content'
): any {
  return {
    narrative: {
      id: 'narrative-123',
      content,
      sourceType,
      sourceId: 'test-id',
      version: 1,
      createdAt: '2024-01-15T10:00:00Z',
      updatedAt: '2024-01-15T10:00:00Z',
      createdBy: 'test-user@example.com',
      isGenerated: true
    },
    sourceType,
    sourceName: 'Test Source',
    versions: []
  };
}