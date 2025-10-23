// Types pour l'export PPTX/PDF - Backend
// Synchronisés avec frontend/src/lib/types/export.types.ts

export type ExportFormat = 'pptx' | 'pdf' | 'csv' | 'json';

// Enum pour les formats d'export (pour compatibilité avec les tests)
export const ExportFormat = {
  PPTX: 'pptx' as const,
  PDF: 'pdf' as const,
  CSV: 'csv' as const,
  JSON: 'json' as const
} as const;

export interface ExportOptions {
  includeMatrix?: boolean;
  includeRoadmap?: boolean;
  customTitle?: string;
  format?: ExportFormat;
  includeVoting?: boolean;
  includeMetadata?: boolean;
  templateId?: string;
}

// Données reçues du frontend pour l'export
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

// Requête d'export reçue par l'API
export interface ExportRequest {
  matrixData: MatrixExportData;
  roadmapData?: RoadmapExportData;
  options: ExportOptions;
}

// Configuration pour la génération PPTX
export interface PptxSlideConfig {
  matrix?: {
    title: string;
    headers: {
      verticals: string[];
      horizontals: string[];
    };
    cells: {
      text: string;
      isEmpty: boolean;
      row: number;
      col: number;
    }[];
  };
  roadmap?: {
    title: string;
    timeline: {
      startQuarter: string;
      endQuarter: string;
      quarters: string[];
    };
    workstreams: {
      name: string;
      color?: string;
      activities: {
        name: string;
        startQuarter: string;
        endQuarter: string;
        status: string;
        startPos: number;
        width: number;
      }[];
      milestones: {
        name: string;
        quarter: string;
        status: string;
        position: number;
      }[];
    }[];
  };
}

// Réponse de l'API d'export
export interface ExportResponse {
  success: boolean;
  fileName?: string;
  error?: string;
  fileSize?: number;
}

// Types additionnels pour les tests
export interface ExportResult {
  success: boolean;
  data?: any;
  filename?: string;
  mimeType?: string;
  size?: number;
  error?: ExportError;
}

export enum ExportStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  FAILED = 'failed'
}

export interface SolutionMatrixExportData extends MatrixExportData {
  // Alias pour compatibilité
  id?: string;
  solutions?: any[];
  metadata?: any;
}

export interface ExportMetadata {
  exportedAt: string;
  exportedBy: string;
  version: string;
  format: ExportFormat;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
  tags?: string[];
  businessPlanId?: string;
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