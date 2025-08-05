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
  success: true,
  narratives: [mockNarrativeMetadata]
};

export const mockNarrativeResponse: NarrativeResponse = {
  success: true,
  narrative: mockNarrative,
  versions: [mockNarrativeMetadata]
};

export const mockNarrativeWithMultipleVersions: NarrativeMetadata[] = [
  {
    id: 'narrative-123',
    version: 3,
    createdAt: '2024-01-03T00:00:00.000Z',
    isGenerated: false
  },
  {
    id: 'narrative-123',
    version: 2,
    createdAt: '2024-01-02T00:00:00.000Z',
    isGenerated: true
  },
  {
    id: 'narrative-123',
    version: 1,
    createdAt: '2024-01-01T00:00:00.000Z',
    isGenerated: true
  }
];