// Types pour la fonction d'export PPTX/PDF
// Synchronisés avec le backend

export type ExportFormat = 'pptx' | 'pdf';
export type ExportStatus = 'idle' | 'preparing' | 'generating' | 'downloading' | 'success' | 'error';

export interface ExportOptions {
  includeMatrix: boolean;
  includeRoadmap: boolean;
  customTitle?: string;
}

export interface ExportType {
  id: string;
  label: string;
  icon: string;
  format: ExportFormat;
  enabled: boolean;
  includeMatrix: boolean;
  includeRoadmap: boolean;
  description?: string;
}

// Données formatées pour l'export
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

// Requête d'export vers l'API
export interface ExportRequest {
  matrixData: MatrixExportData;
  roadmapData?: RoadmapExportData;
  options: ExportOptions;
}

// État de l'export dans le composant
export interface ExportState {
  status: ExportStatus;
  progress?: number;
  error?: string;
  fileName?: string;
}

// Configuration du composant ExportManager
export interface ExportManagerProps {
  matrixId: string;
  availableExports?: ExportType[];
  className?: string;
}

// Événements émis par le composant
export interface ExportEvents {
  'export-start': { format: ExportFormat; options: ExportOptions };
  'export-progress': { progress: number };
  'export-success': { fileName: string; format: ExportFormat };
  'export-error': { error: string; format: ExportFormat };
}