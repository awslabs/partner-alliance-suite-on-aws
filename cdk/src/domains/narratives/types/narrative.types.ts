/**
 * Types et interfaces pour le domaine des narratives
 */

export interface Narrative {
  id: string;
  version: number;
  solutionMatrixId?: string;
  cvpId?: string;
  content: string;
  prompt?: string;  // Prompt utilisé pour générer le narrative
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  isGenerated: boolean;
}

export interface GenerateNarrativeRequest {
  solutionMatrixId?: string;
  cvpId?: string;
  userId: string;
}

export interface UpdateNarrativeRequest {
  id: string;
  content: string;
  userId: string;
}

export interface NarrativeResponse {
  success: boolean;
  data?: Narrative | Narrative[];
  error?: string;
  message?: string;
}

export interface SourceData {
  id: string;
  name: string;
  description: string;
  data?: any; // Données spécifiques à la source (matrice ou CVP)
  roadmap?: RoadmapData;
}

export interface RoadmapData {
  workstreams: Workstream[];
  milestones: Milestone[];
}

export interface Workstream {
  id: string;
  name: string;
  description: string;
  activities: Activity[];
}

export interface Activity {
  id: string;
  name: string;
  description: string;
  startDate?: string;
  endDate?: string;
}

export interface Milestone {
  id: string;
  name: string;
  description: string;
  targetDate: string;
  workstreamId: string;
}

export enum SourceType {
  SOLUTION_MATRIX = 'solution-matrix',
  CVP = 'cvp'
}

export interface GenerationContext {
  sourceType: SourceType;
  sourceData: SourceData;
  config: any; // Configuration des règles de narration
}