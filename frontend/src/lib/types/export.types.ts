// Types pour l'export PPTX/PDF - Frontend
// Synchronisés avec cdk/src/domains/solution-matrix/types/export.types.ts

export type ExportFormat = 'pptx' | 'pdf';

export interface ExportOptions {
  includeMatrix: boolean;
  includeRoadmap: boolean;
  customTitle?: string;
}

// Données préparées côté frontend pour l'export
export interface MatrixExportData {
  name: string;
  description?: string;
  verticals: string[];
  horizontals: string[];
  cells: CellExportData[][];
  voting?: {
    verticalVotes: number[];
    horizontalVotes: number[];
  };
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface CellExportData {
  customTexts: string[];
  customNote?: string;
  linkedReferences: string[];
  linkedOfferings: string[];
  isEmpty: boolean;
}

export interface RoadmapExportData {
  startQuarter: string;
  endQuarter: string;
  workstreams: WorkstreamExportData[];
  quarters: string[];
}

export interface WorkstreamExportData {
  name: string;
  color?: string;
  activities: ActivityExportData[];
  milestones: MilestoneExportData[];
}

export interface ActivityExportData {
  name: string;
  description?: string;
  startQuarter: string;
  endQuarter: string;
  status: string;
}

export interface MilestoneExportData {
  name: string;
  description?: string;
  quarter: string;
  status: string;
}

// Requête d'export envoyée à l'API
export interface ExportRequest {
  matrixData: MatrixExportData;
  roadmapData?: RoadmapExportData;
  options: ExportOptions;
}

// Réponse de l'API d'export
export interface ExportResponse {
  success: boolean;
  fileName?: string;
  error?: string;
  fileSize?: number;
}

// Erreurs spécifiques à l'export
export class ExportError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: any
  ) {
    super(message);
    this.name = 'ExportError';
  }
}

export const ExportErrorCodes = {
  INVALID_DATA: 'INVALID_DATA',
  GENERATION_FAILED: 'GENERATION_FAILED',
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  UNSUPPORTED_FORMAT: 'UNSUPPORTED_FORMAT',
  MISSING_DEPENDENCIES: 'MISSING_DEPENDENCIES'
} as const;