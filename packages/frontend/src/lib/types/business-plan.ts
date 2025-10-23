import type { SwotData } from './swot.types';

export interface BusinessPlan {
  id: string;
  title: string;
  name: string; // Alias pour title pour compatibilité
  description?: string;
  date: string;
  status?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy?: string;
  swotData?: SwotData;
}

export interface CreateBusinessPlanRequest {
  title: string;
  date: string;
  description?: string;
  enterpriseContext?: {
    name: string;
    sector?: string;
    size?: string;
  };
}

export interface UpdateBusinessPlanRequest {
  title?: string;
  date?: string;
  swotData?: SwotData;
}

export interface BusinessPlanWithRelations extends BusinessPlan {
  hasSwot?: boolean;
  hasMatrix?: boolean;
  hasRoadmap?: boolean;
  hasNarrative?: boolean;
}