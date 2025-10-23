import type { WorkingBackwardsAnalysis, WorkingBackwardsPostIt } from '../../../shared/types/index';

/**
 * Requête d'export Working Backwards
 */
export interface WorkingBackwardsExportRequest {
  analysisData: WorkingBackwardsAnalysis;
  postItsData: WorkingBackwardsPostIt[];
  options: WorkingBackwardsExportOptions;
}

/**
 * Options d'export Working Backwards
 */
export interface WorkingBackwardsExportOptions {
  customTitle?: string;
  includeConnections?: boolean;
  includeVotes?: boolean;
}

/**
 * Réponse d'export Working Backwards
 */
export interface WorkingBackwardsExportResponse {
  success: boolean;
  fileName?: string;
  error?: string;
}

/**
 * Données formatées pour l'export
 */
export interface WorkingBackwardsExportData {
  title: string;
  description?: string;
  questions: WorkingBackwardsQuestionData[];
  connections: WorkingBackwardsConnectionData[];
  createdAt: string;
  updatedAt: string;
}

/**
 * Données d'une question Working Backwards
 */
export interface WorkingBackwardsQuestionData {
  id: string;
  label: string;
  description: string;
  postIts: WorkingBackwardsPostItData[];
}

/**
 * Données d'un post-it pour l'export
 */
export interface WorkingBackwardsPostItData {
  id: string;
  content: string;
  votes: number;
  position: { x: number; y: number };
  stackChildren?: string[];
  stackOrder?: number;
  connectionsRight?: string[];
  connectionsLeft?: string[];
  connections?: string[];
}

/**
 * Données d'une connexion pour l'export
 */
export interface WorkingBackwardsConnectionData {
  sourceId: string;
  targetId: string;
  sourceQuestion: string;
  targetQuestion: string;
}