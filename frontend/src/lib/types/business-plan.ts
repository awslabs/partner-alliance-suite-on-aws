import type { SwotData } from './swot.types';

export interface BusinessPlan {
  id: string;
  title: string;
  date: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  swotData?: SwotData;
}

export interface CreateBusinessPlanRequest {
  title: string;
  date: string;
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