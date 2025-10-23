import {
  RoadmapConfig,
  RoadmapWorkstream,
  RoadmapActivity,
  RoadmapMilestone,
  CreateRoadmapRequest,
  UpdateRoadmapRequest,
  CreateWorkstreamRequest,
  CreateActivityRequest,
  CreateMilestoneRequest,
  DEFAULT_WORKSTREAM_COLORS
} from '../../../shared/types';
import { generateId, generateTimestamp } from '../../../shared/utils/error.utils';

/**
 * Service de gestion des roadmaps
 * Gère la logique métier des roadmaps et leurs éléments
 */
export class RoadmapService {
  
  /**
   * Crée une nouvelle roadmap vide
   */
  createRoadmap(data: CreateRoadmapRequest, userId: string): RoadmapConfig {
    const now = generateTimestamp();
    
    return {
      startQuarter: data.startQuarter,
      endQuarter: data.endQuarter,
      workstreams: [], // Pas de chantiers par défaut
      createdAt: now,
      updatedAt: now,
      createdBy: userId,
      updatedBy: userId
    };
  }

  /**
   * Met à jour une roadmap existante
   */
  updateRoadmap(existing: RoadmapConfig, data: UpdateRoadmapRequest, userId: string): RoadmapConfig {
    const now = generateTimestamp();
    
    return {
      ...existing,
      ...data,
      updatedAt: now,
      updatedBy: userId
    };
  }

  /**
   * Crée un nouveau chantier (workstream)
   */
  createWorkstream(data: CreateWorkstreamRequest, existingWorkstreamsCount: number): RoadmapWorkstream {
    return {
      id: generateId(),
      name: data.name,
      color: data.color || DEFAULT_WORKSTREAM_COLORS[existingWorkstreamsCount % DEFAULT_WORKSTREAM_COLORS.length],
      activities: [],
      milestones: [],
      order: existingWorkstreamsCount
    };
  }

  /**
   * Crée une nouvelle activité
   */
  createActivity(data: CreateActivityRequest, userId: string): RoadmapActivity {
    return {
      id: generateId(),
      name: data.name,
      startDate: data.startDate,
      endDate: data.endDate,
      startQuarter: this.convertDateToQuarter(data.startDate),
      endQuarter: this.convertDateToQuarter(data.endDate),
      status: 'planned' as const,
      createdAt: generateTimestamp(),
      createdBy: userId
    };
  }

  /**
   * Crée un nouveau milestone
   */
  createMilestone(data: CreateMilestoneRequest, userId: string): RoadmapMilestone {
    return {
      id: generateId(),
      name: data.name,
      date: data.date,
      quarter: this.convertDateToQuarter(data.date),
      metric: data.metric,
      status: 'planned' as const,
      createdAt: generateTimestamp(),
      createdBy: userId
    };
  }

  /**
   * Trouve un chantier par son ID
   */
  findWorkstream(roadmap: RoadmapConfig, workstreamId: string): RoadmapWorkstream | undefined {
    return roadmap.workstreams.find(ws => ws.id === workstreamId);
  }

  /**
   * Convertit une date au format YYYY-MM-DD en trimestre au format "Q1 2026"
   */
  private convertDateToQuarter(dateString: string): string {
    if (!dateString) return 'Q1 2024';

    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const quarter = Math.ceil(month / 3);

    return `Q${quarter} ${year}`;
  }
}

// Instance singleton
export const roadmapService = new RoadmapService();
