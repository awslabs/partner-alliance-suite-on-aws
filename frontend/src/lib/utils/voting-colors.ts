import type { VotingData } from '$lib/types/solution-matrix';
  import { t } from '$lib/utils/temp-i18n';

/**
 * Calcule les couleurs pour les lignes et colonnes en fonction des votes
 */
export function calculateVotingColors(voting: any): any {
  if (!voting) {
    return {
      verticalColors: [],
      horizontalColors: [],
      getVerticalColor: () => '',
      getHorizontalColor: () => '',
      getCellColor: () => ''
    };
  }

  // Trouver les seuils pour déterminer les couleurs
  const maxVerticalVotes = Math.max(...voting.verticalVotes, 0);
  const maxHorizontalVotes = Math.max(...voting.horizontalVotes, 0);
  
  // Seuil pour être considéré comme "populaire" (au moins 1 vote)
  const verticalThreshold = Math.max(Math.ceil(maxVerticalVotes * 0.3), 1);
  const horizontalThreshold = Math.max(Math.ceil(maxHorizontalVotes * 0.3), 1);

  // Calculer les couleurs pour chaque colonne (vertical)
  const verticalColors = voting.verticalVotes.map((votes: number) => {
    if (votes >= verticalThreshold) {
      return 'bg-yellow-100 border-yellow-300'; // Populaire
    }
    return ''; // Normal
  });

  // Calculer les couleurs pour chaque ligne (horizontal)
  const horizontalColors = voting.horizontalVotes.map((votes: number) => {
    if (votes >= horizontalThreshold) {
      return 'bg-yellow-100 border-yellow-300'; // Populaire
    }
    return ''; // Normal
  });

  // Fonctions utilitaires
  const getVerticalColor = (index: number) => verticalColors[index] || '';
  const getHorizontalColor = (index: number) => horizontalColors[index] || '';
  
  // Couleur pour les cellules (intersection)
  const getCellColor = (verticalIndex: number, horizontalIndex: number) => {
    const isVerticalPopular = voting.verticalVotes[verticalIndex] >= verticalThreshold;
    const isHorizontalPopular = voting.horizontalVotes[horizontalIndex] >= horizontalThreshold;
    
    if (isVerticalPopular && isHorizontalPopular) {
      return 'bg-orange-100 border-orange-300'; // Hot spot
    } else if (isVerticalPopular || isHorizontalPopular) {
      return 'bg-yellow-50 border-yellow-200'; // Partiellement populaire
    }
    return ''; // Normal
  };

  return {
    verticalColors,
    horizontalColors,
    getVerticalColor,
    getHorizontalColor,
    getCellColor
  };
}

/**
 * Détermine si une ligne ou colonne est populaire
 */
export function isPopular(votes: number, allVotes: number[]): boolean {
  const maxVotes = Math.max(...allVotes, 0);
  const threshold = Math.max(Math.ceil(maxVotes * 0.3), 1);
  return votes >= threshold;
}

/**
 * Détermine si une cellule est un hot spot
 */
export function isHotSpot(
  verticalIndex: number, 
  horizontalIndex: number, 
  voting?: VotingData
): boolean {
  if (!voting) return false;
  
  const verticalVotes = voting.verticalVotes[verticalIndex] || 0;
  const horizontalVotes = voting.horizontalVotes[horizontalIndex] || 0;
  
  return isPopular(verticalVotes, voting.verticalVotes) && 
         isPopular(horizontalVotes, voting.horizontalVotes);
}