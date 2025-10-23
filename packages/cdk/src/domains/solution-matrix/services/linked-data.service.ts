import {
  SolutionMatrix,
  CustomerReference,
  PackagedOffering,
  LinkedEntity,
  LinkedDataResponse,
  ValidateLinksResponse
} from '../../../shared/types';
import { matrixStorageService } from './matrix-storage.service';

/**
 * Service de gestion des données liées
 * Gère les références clients et offres packagées liées aux cellules
 */
export class LinkedDataService {
  
  /**
   * Récupère toutes les données liées d'une matrice
   */
  async getLinkedData(matrix: SolutionMatrix): Promise<LinkedDataResponse> {
    // Collecter tous les IDs liés
    const customerReferenceIds = new Set<string>();
    const packagedOfferingIds = new Set<string>();
    
    matrix.cells.forEach(row => {
      row.forEach(cell => {
        cell.content.linkedReferences.forEach(ref => customerReferenceIds.add(ref.id));
        cell.content.linkedOfferings.forEach(offer => packagedOfferingIds.add(offer.id));
      });
    });
    
    // Récupérer les données
    const customerReferences: CustomerReference[] = [];
    const packagedOfferings: PackagedOffering[] = [];
    
    // Récupérer les références clients
    if (customerReferenceIds.size > 0) {
      const allCustomerRefs = await matrixStorageService.getCustomerReferences();
      customerReferences.push(...allCustomerRefs.filter(ref => customerReferenceIds.has(ref.id)));
    }
    
    // Récupérer les offres packagées
    if (packagedOfferingIds.size > 0) {
      const allOfferings = await matrixStorageService.getPackagedOfferings();
      packagedOfferings.push(...allOfferings.filter(offer => packagedOfferingIds.has(offer.id)));
    }
    
    return {
      customerReferences,
      packagedOfferings
    };
  }

  /**
   * Valide une liste de liens
   */
  async validateLinks(links: LinkedEntity[]): Promise<ValidateLinksResponse> {
    const validLinks: LinkedEntity[] = [];
    const invalidLinks: string[] = [];
    
    // Récupérer toutes les données une seule fois
    const allCustomerRefs = await matrixStorageService.getCustomerReferences();
    const allOfferings = await matrixStorageService.getPackagedOfferings();
    
    // Valider chaque lien
    for (const link of links) {
      try {
        if (link.type === 'customer-reference') {
          const exists = allCustomerRefs.some(ref => ref.id === link.id);
          if (exists) {
            validLinks.push(link);
          } else {
            invalidLinks.push(`Customer reference ${link.id} not found`);
          }
        } else if (link.type === 'packaged-offering') {
          const exists = allOfferings.some(offer => offer.id === link.id);
          if (exists) {
            validLinks.push(link);
          } else {
            invalidLinks.push(`Packaged offering ${link.id} not found`);
          }
        } else {
          invalidLinks.push(`Invalid link type: ${link.type}`);
        }
      } catch (error) {
        invalidLinks.push(`Error validating ${link.type} ${link.id}: ${error}`);
      }
    }
    
    return {
      validLinks,
      invalidLinks
    };
  }

  /**
   * Compte le nombre de liens dans une matrice
   */
  countLinks(matrix: SolutionMatrix): { customerReferences: number; packagedOfferings: number } {
    const customerReferenceIds = new Set<string>();
    const packagedOfferingIds = new Set<string>();
    
    matrix.cells.forEach(row => {
      row.forEach(cell => {
        cell.content.linkedReferences.forEach(ref => customerReferenceIds.add(ref.id));
        cell.content.linkedOfferings.forEach(offer => packagedOfferingIds.add(offer.id));
      });
    });
    
    return {
      customerReferences: customerReferenceIds.size,
      packagedOfferings: packagedOfferingIds.size
    };
  }
}

// Instance singleton
export const linkedDataService = new LinkedDataService();
