import { MatrixCell, CellContent } from '../../../shared/types';
import { generateTimestamp } from '../../../shared/utils/error.utils';

/**
 * Service de gestion des cellules de matrice
 * Gère la logique métier des cellules
 */
export class CellManagementService {
  
  /**
   * Initialise les cellules vides d'une matrice
   */
  initializeEmptyCells(verticals: string[], horizontals: string[], userId: string): MatrixCell[][] {
    const now = generateTimestamp();
    const cells: MatrixCell[][] = [];
    
    for (let v = 0; v < verticals.length; v++) {
      cells[v] = [];
      for (let h = 0; h < horizontals.length; h++) {
        cells[v][h] = {
          verticalIndex: v,
          horizontalIndex: h,
          content: {
            linkedReferences: [],
            linkedOfferings: [],
            lastUpdated: now,
            updatedBy: userId
          }
        };
      }
    }
    
    return cells;
  }

  /**
   * Met à jour le contenu d'une cellule
   */
  updateCellContent(
    existingContent: CellContent,
    newContent: Partial<CellContent>,
    userId: string
  ): CellContent {
    const now = generateTimestamp();
    
    return {
      ...existingContent,
      ...newContent,
      lastUpdated: now,
      updatedBy: userId
    };
  }

  /**
   * Ajuste les cellules lors d'un changement de dimensions
   * Préserve les données existantes autant que possible
   */
  adjustCellsForDimensionChange(
    existingCells: MatrixCell[][],
    newVerticals: string[],
    newHorizontals: string[],
    userId: string
  ): MatrixCell[][] {
    const newCells = this.initializeEmptyCells(newVerticals, newHorizontals, userId);
    
    // Copier les cellules existantes qui correspondent aux nouvelles dimensions
    for (let v = 0; v < Math.min(existingCells.length, newVerticals.length); v++) {
      for (let h = 0; h < Math.min(existingCells[v].length, newHorizontals.length); h++) {
        if (existingCells[v] && existingCells[v][h]) {
          newCells[v][h] = {
            ...existingCells[v][h],
            verticalIndex: v,
            horizontalIndex: h
          };
        }
      }
    }
    
    return newCells;
  }
}

// Instance singleton
export const cellManagementService = new CellManagementService();
