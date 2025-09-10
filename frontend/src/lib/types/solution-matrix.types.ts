// Re-export des types solution-matrix pour compatibilité
export * from './solution-matrix';

// Types additionnels spécifiques
export interface CreateSolutionMatrixRequest {
  name: string;
  description?: string;
  verticals: string[];
  horizontals: string[];
  title?: string; // Alias pour name
  enterpriseContext?: {
    name: string;
    sector?: string;
    size?: string;
  };
}