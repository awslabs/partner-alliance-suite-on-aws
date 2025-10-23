export interface SwotItem {
  text: string;
  actionPlan?: string;
}

export interface SwotData {
  strengths: SwotItem[];
  weaknesses: SwotItem[];
  opportunities: SwotItem[];
  threats: SwotItem[];
}

export type SwotCategory = 'strengths' | 'weaknesses' | 'opportunities' | 'threats';