import type { 
  Narrative, 
  NarrativeMetadata, 
  NarrativeListResponse, 
  NarrativeResponse 
} from '../../shared-types';

export const mockNarrative: Narrative = {
  id: 'narrative-123',
  version: 1,
  solutionMatrixId: 'matrix-456',
  content: '# Test Narrative\n\nThis is a test narrative with **bold** text and [a link](https://example.com).',
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
  createdBy: 'user-789',
  isGenerated: true
};

export const mockNarrativeMetadata: NarrativeMetadata = {
  id: 'narrative-123',
  version: 1,
  createdAt: '2024-01-01T00:00:00.000Z',
  createdBy: 'test-user',
  isGenerated: true
};

export const mockNarrativeListResponse: NarrativeListResponse = {
  narratives: [mockNarrativeMetadata],
  sourceType: 'solution-matrix',
  sourceName: 'Test Solution Matrix'
};

export const mockNarrativeResponse: NarrativeResponse = {
  narrative: mockNarrative,
  sourceType: 'solution-matrix',
  sourceName: 'Test Solution Matrix',
  versions: [mockNarrativeMetadata]
};

export const mockNarrativeWithMultipleVersions: NarrativeMetadata[] = [
  {
    id: 'narrative-123',
    version: 3,
    createdAt: '2024-01-03T00:00:00.000Z',
    createdBy: 'test-user',
    isGenerated: false
  },
  {
    id: 'narrative-123',
    version: 2,
    createdAt: '2024-01-02T00:00:00.000Z',
    createdBy: 'test-user',
    isGenerated: true
  },
  {
    id: 'narrative-123',
    version: 1,
    createdAt: '2024-01-01T00:00:00.000Z',
    createdBy: 'test-user',
    isGenerated: true
  }
];