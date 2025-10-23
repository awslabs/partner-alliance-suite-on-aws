// Types pour le système d'export
export type ExportType = 'pptx' | 'pdf' | 'csv' | 'json';

export interface ExportTypeConfig {
  id: string;
  label: string;
  icon: string;
  format: ExportType;
  enabled: boolean;
  includeMatrix?: boolean;
  includeRoadmap?: boolean;
  description: string;
}

export interface ExportOptions {
  format?: ExportType;
  includeMetadata?: boolean;
  customTitle?: string;
  template?: string;
  includeMatrix?: boolean;
  includeRoadmap?: boolean;
}

export interface ExportState {
  isExporting?: boolean;
  status?: 'idle' | 'preparing' | 'generating' | 'success' | 'error';
  progress?: number;
  error?: string;
  success?: boolean;
  fileName?: string;
}

export interface ExportManagerProps {
  exportType: ExportType;
  data: any;
  options?: Partial<ExportOptions>;
  onExportStart?: () => void;
  onExportComplete?: (result: any) => void;
  onExportError?: (error: string) => void;
}

export interface ExportEvents {
  start: void;
  progress: { progress: number };
  complete: { result: any };
  error: { error: string };
  'export-start': { format: string; options: ExportOptions };
  'export-progress': { progress: number };
  'export-success': { fileName: string; format: string };
  'export-error': { error: string; format: string };
}

export interface ExportResult {
  success: boolean;
  data?: Blob;
  filename?: string;
  error?: string;
}

export interface ExportRequest {
  type?: ExportType;
  data?: any;
  options?: ExportOptions;
  matrixData?: MatrixExportData;
  roadmapData?: RoadmapExportData;
}

export interface MatrixExportData {
  matrix?: any;
  cells?: CellExportData[][];
  metadata?: any;
  name?: string;
  description?: string;
  verticals?: string[];
  horizontals?: string[];
  voting?: any;
  status?: any;
  createdAt?: string;
  updatedAt?: string;
}

export interface RoadmapExportData {
  roadmap?: any;
  workstreams?: any[];
  activities?: any[];
  milestones?: any[];
  startQuarter?: string;
  endQuarter?: string;
  quarters?: any[];
}

export interface CellExportData {
  verticalIndex?: number;
  horizontalIndex?: number;
  content?: any;
  customTexts?: any[];
  linkedReferences?: any[];
  linkedOfferings?: any[];
  customNote?: any;
  isEmpty?: boolean;
}

export interface WorkstreamExportData {
  id?: string;
  name?: string;
  description?: string;
  color?: string;
  activities?: ActivityExportData[];
  milestones?: MilestoneExportData[];
  order?: number;
}

export interface ActivityExportData {
  id?: string;
  name?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  startQuarter?: string;
  endQuarter?: string;
  status?: string;
}

export interface MilestoneExportData {
  id?: string;
  name?: string;
  description?: string;
  date?: string;
  quarter?: string;
  metric?: string;
  status?: string;
}