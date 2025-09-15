// Types pour la Solution Matrix côté frontend
// Synchronisés avec cdk/src/shared/types/index.ts

export type SolutionMatrixStatus = 'draft' | 'published' | 'archived';

export interface LinkedEntity {
  type: 'customer-reference' | 'packaged-offering';
  id: string;
  displayName?: string;
  addedAt: string;
  addedBy: string;
}

export interface CustomTextItem {
  id: string;
  text: string;
  createdAt: string;
  createdBy: string;
}

export interface CellContent {
  // Contenu personnalisé - maintenant une liste
  customTexts: CustomTextItem[];
  customNote?: string;
  
  // Liens vers entités existantes
  linkedReferences: LinkedEntity[];
  linkedOfferings: LinkedEntity[];
  
  // Métadonnées
  lastUpdated: string;
  updatedBy: string;
}

export interface MatrixCell {
  verticalIndex: number;
  horizontalIndex: number;
  content: CellContent;
}

export interface VotingData {
  verticalVotes: number[]; // Votes pour chaque colonne (industrie/vertical)
  horizontalVotes: number[]; // Votes pour chaque ligne (gamme de services/horizontal)
}

export interface SolutionMatrix {
  id: string;
  version: number;
  name: string;
  title?: string; // Alias pour name pour compatibilité
  description?: string;
  verticals: string[]; // Groupes de clients (affichés en colonnes)
  horizontals: string[]; // Gammes de services (affichées en lignes)
  cells: MatrixCell[][];
  voting?: VotingData; // Données de vote
  roadmap?: RoadmapConfig; // Configuration de la roadmap
  status: SolutionMatrixStatus;
  businessPlanId?: string; // Association avec un Business Plan
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

export interface CreateSolutionMatrixRequest {
  name: string;
  description?: string;
  verticals: string[]; // Groupes de clients (affichés en colonnes)
  horizontals: string[]; // Gammes de services (affichées en lignes)
  status?: SolutionMatrixStatus;
  businessPlanId?: string; // Association avec un Business Plan
  title?: string; // Alias pour name
  enterpriseContext?: {
    name: string;
    sector?: string;
    size?: string;
  };
}

export interface UpdateSolutionMatrixRequest extends Partial<CreateSolutionMatrixRequest> {
  cells?: MatrixCell[][];
  voting?: VotingData;
}

export interface UpdateCellContentRequest {
  customTexts?: CustomTextItem[];
  customNote?: string;
  linkedReferences?: LinkedEntity[];
  linkedOfferings?: LinkedEntity[];
}

export interface LinkedDataResponse {
  customerReferences: any[]; // TODO: Importer les types depuis customer-references
  packagedOfferings: any[];  // TODO: Importer les types depuis packaged-offerings
}

export interface ValidateLinksRequest {
  links: LinkedEntity[];
}

export interface ValidateLinksResponse {
  validLinks: LinkedEntity[];
  invalidLinks: string[];
}

// Types pour la roadmap
export type ActivityStatus = 'planned' | 'in-progress' | 'completed' | 'blocked';
export type MilestoneStatus = 'planned' | 'in-progress' | 'completed' | 'blocked';

export interface RoadmapActivity {
  id: string;
  name: string;
  description?: string;
  startDate: string; // Format YYYY-MM-DD
  endDate: string;   // Format YYYY-MM-DD
  startQuarter: string; // Format "Q1 2026"
  endQuarter: string;   // Format "Q4 2027"
  status: ActivityStatus;
  createdAt: string;
  createdBy: string;
}

export interface RoadmapMilestone {
  id: string;
  name: string;
  description?: string;
  date: string; // Format YYYY-MM-DD
  quarter: string; // Format "Q1 2026"
  metric?: string;
  status: MilestoneStatus;
  createdAt: string;
  createdBy: string;
}

export interface RoadmapWorkstream {
  id: string;
  name: string;
  description?: string;
  color: string; // Couleur hexadécimale
  activities: RoadmapActivity[];
  milestones: RoadmapMilestone[];
  order: number;
}

// Types étendus pour l'édition
export interface ActivityConfig {
  id: string;
  name: string;
  description?: string;
  startQuarter: string;
  endQuarter: string;
  status: ActivityStatus;
  startDate?: string; // Optionnel pour compatibilité
  endDate?: string;   // Optionnel pour compatibilité
  createdAt?: string; // Optionnel pour compatibilité
  createdBy?: string; // Optionnel pour compatibilité
}

export interface MilestoneConfig {
  id: string;
  name: string;
  description?: string;
  quarter: string;
  status: MilestoneStatus;
  date?: string;      // Optionnel pour compatibilité
  metric?: string;    // Optionnel pour compatibilité
  createdAt?: string; // Optionnel pour compatibilité
  createdBy?: string; // Optionnel pour compatibilité
}

export interface WorkstreamConfig {
  id: string;
  name: string;
  description?: string;
  activities: ActivityConfig[];
  milestones: MilestoneConfig[];
  color: string;      // Requis pour compatibilité avec RoadmapWorkstream
  order: number;      // Requis pour compatibilité avec RoadmapWorkstream
}

export interface RoadmapConfig {
  startQuarter: string; // Format "Q1 2026"
  endQuarter: string;   // Format "Q4 2027"
  workstreams: WorkstreamConfig[];
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

export interface CreateRoadmapRequest {
  startQuarter: string;
  endQuarter: string;
}

export interface UpdateRoadmapRequest {
  startQuarter?: string;
  endQuarter?: string;
  workstreams?: RoadmapWorkstream[];
}

export interface CreateWorkstreamRequest {
  name: string;
  color?: string;
}

export interface UpdateWorkstreamRequest {
  name?: string;
  color?: string;
  order?: number;
}

export interface CreateActivityRequest {
  name: string;
  startDate: string;
  endDate: string;
}

export interface UpdateActivityRequest {
  name?: string;
  startDate?: string;
  endDate?: string;
}

export interface CreateMilestoneRequest {
  name: string;
  date: string;
  metric?: string;
}

export interface UpdateMilestoneRequest {
  name?: string;
  date?: string;
  metric?: string;
}