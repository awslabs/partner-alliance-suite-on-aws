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

export interface SolutionMatrix {
  id: string;
  version: number;
  name: string;
  description?: string;
  verticals: string[]; // Groupes de clients (affichés en colonnes)
  horizontals: string[]; // Gammes de services (affichées en lignes)
  cells: MatrixCell[][];
  status: SolutionMatrixStatus;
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
}

export interface UpdateSolutionMatrixRequest extends Partial<CreateSolutionMatrixRequest> {
  cells?: MatrixCell[][];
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