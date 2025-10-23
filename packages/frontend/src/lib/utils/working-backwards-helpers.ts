import type { WorkingBackwardsPostIt } from '$lib/types/domains.types';
import { WorkingBackwardsPostItSortingService } from '$lib/services/working-backwards-postit-sorting.service';
import { t } from '$lib/i18n';
import { get } from 'svelte/store';

// Helper function to get translation
const getTranslation = (key: string) => get(t)(key);

/**
 * Utilitaires pour les composants Working Backwards
 * 
 * Ces fonctions fournissent des helpers pour l'affichage et la manipulation
 * des post-its dans l'interface utilisateur, en utilisant le service de tri centralisé.
 */

/**
 * Obtient les post-its d'une colonne spécifique, triés pour l'affichage
 * 
 * @param postIts - Liste complète des post-its
 * @param question - Question (colonne) ciblée
 * @returns Post-its de la colonne triés par position Y puis date de création
 */
export function getColumnPostIts(postIts: WorkingBackwardsPostIt[], question: string): WorkingBackwardsPostIt[] {
  return WorkingBackwardsPostItSortingService.getColumnPostItsForDisplay(postIts, question);
}

/**
 * Obtient tous les post-its triés pour l'affichage dans l'interface
 * 
 * @param postIts - Liste des post-its à trier
 * @returns Post-its triés par position visuelle
 */
export function getSortedPostItsForDisplay(postIts: WorkingBackwardsPostIt[]): WorkingBackwardsPostIt[] {
  return WorkingBackwardsPostItSortingService.getSortedPostItsForDisplay(postIts);
}

/**
 * Obtient les post-its groupés par question, triés pour l'affichage
 * 
 * @param postIts - Liste des post-its à grouper et trier
 * @returns Map avec les post-its triés par question
 */
export function getPostItsByQuestion(postIts: WorkingBackwardsPostIt[]): Map<string, WorkingBackwardsPostIt[]> {
  return WorkingBackwardsPostItSortingService.sortPostItsByQuestion(postIts);
}

/**
 * Valide si un post-it a toutes les propriétés requises pour l'affichage
 * 
 * @param postIt - Post-it à valider
 * @returns true si le post-it est valide
 */
export function isValidPostIt(postIt: any): postIt is WorkingBackwardsPostIt {
  return !!(postIt && 
         typeof postIt.id === 'string' && 
         typeof postIt.content === 'string' && 
         typeof postIt.question === 'string' &&
         typeof postIt.createdAt === 'string');
}

/**
 * Normalise un post-it avec des valeurs par défaut pour les propriétés optionnelles
 * 
 * @param postIt - Post-it à normaliser
 * @returns Post-it normalisé
 */
export function normalizePostIt(postIt: WorkingBackwardsPostIt): WorkingBackwardsPostIt {
  return {
    ...postIt,
    votes: typeof postIt.votes === 'number' ? postIt.votes : 0,
    stackChildren: Array.isArray(postIt.stackChildren) ? postIt.stackChildren : [],
    stackOrder: typeof postIt.stackOrder === 'number' ? postIt.stackOrder : 0,
    connectionsRight: Array.isArray(postIt.connectionsRight) ? postIt.connectionsRight : [],
    connectionsLeft: Array.isArray(postIt.connectionsLeft) ? postIt.connectionsLeft : [],
    connections: Array.isArray(postIt.connections) ? postIt.connections : []
  };
}

/**
 * Obtient la couleur d'un post-it basée sur le nombre de votes
 * (Synchronisé avec le service backend)
 * 
 * @param votes - Nombre de votes du post-it
 * @returns Classes CSS pour la couleur du post-it
 */
export function getPostItColorClasses(votes: number): string {
  if (votes >= 5) {
    // Post-it très populaire - Orange
    return 'bg-orange-200 border-orange-400 text-orange-800';
  } else if (votes >= 3) {
    // Post-it populaire - Jaune
    return 'bg-yellow-200 border-yellow-400 text-yellow-800';
  } else if (votes >= 1) {
    // Post-it avec quelques votes - Vert
    return 'bg-green-200 border-green-400 text-green-800';
  } else {
    // Post-it sans votes - Bleu clair
    return 'bg-blue-200 border-blue-400 text-blue-800';
  }
}

/**
 * Formate la date de création d'un post-it pour l'affichage
 * 
 * @param createdAt - Date de création ISO string
 * @returns Date formatée pour l'affichage
 */
export function formatPostItDate(createdAt: string): string {
  try {
    const date = new Date(createdAt);
    
    // Vérifier si la date est valide
    if (isNaN(date.getTime())) {
      console.warn('Date invalide pour post-it:', createdAt);
      return createdAt;
    }
    
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (error) {
    console.warn('Erreur formatage date post-it:', error);
    return createdAt;
  }
}

/**
 * Calcule les statistiques des post-its par question
 * 
 * @param postIts - Liste des post-its
 * @returns Statistiques par question
 */
export function getPostItStatsByQuestion(postIts: WorkingBackwardsPostIt[]): Map<string, {
  count: number;
  totalVotes: number;
  averageVotes: number;
  mostVoted: WorkingBackwardsPostIt | null;
}> {
  const stats = new Map();
  const postItsByQuestion = getPostItsByQuestion(postIts);
  
  postItsByQuestion.forEach((questionPostIts, question) => {
    const count = questionPostIts.length;
    const totalVotes = questionPostIts.reduce((sum, postIt) => sum + (postIt.votes || 0), 0);
    const averageVotes = count > 0 ? totalVotes / count : 0;
    const mostVoted = questionPostIts.reduce((max, postIt) => 
      (postIt.votes || 0) > (max?.votes || 0) ? postIt : max, 
      null as WorkingBackwardsPostIt | null
    );
    
    stats.set(question, {
      count,
      totalVotes,
      averageVotes: Math.round(averageVotes * 100) / 100,
      mostVoted
    });
  });
  
  return stats;
}

/**
 * Vérifie si deux post-its peuvent être connectés selon les règles métier
 * 
 * @param sourcePostIt - Post-it source
 * @param targetPostIt - Post-it cible
 * @returns true si la connexion est autorisée
 */
export function canConnectPostIts(sourcePostIt: WorkingBackwardsPostIt, targetPostIt: WorkingBackwardsPostIt): boolean {
  // Règles de connexion strictes : seules les connexions vers la colonne suivante
  const questionOrder = ['customer', 'problem', 'big_idea', 'experience', 'validation'];
  const sourceIndex = questionOrder.indexOf(sourcePostIt.question);
  const targetIndex = questionOrder.indexOf(targetPostIt.question);

  // Vérifications de base
  if (sourceIndex === -1 || targetIndex === -1) {
    return false;
  }

  if (sourcePostIt.id === targetPostIt.id) {
    return false; // Pas de connexion vers soi-même
  }

  // Seules les connexions vers la colonne suivante sont autorisées
  return targetIndex === sourceIndex + 1;
}

/**
 * Obtient le libellé d'une question Working Backwards
 * 
 * @param question - Code de la question
 * @returns Libellé de la question
 */
export function getQuestionLabel(question: string): string {
  const questionLabels: Record<string, string> = {
    'customer': getTranslation('workingBackwards.customer'),
    'problem': getTranslation('workingBackwards.problem'),
    'big_idea': getTranslation('workingBackwards.bigIdea'),
    'experience': getTranslation('workingBackwards.experience'),
    'validation': getTranslation('workingBackwards.validation')
  };
  
  return questionLabels[question] || question;
}

/**
 * Obtient l'ordre d'une question dans le processus Working Backwards
 * 
 * @param question - Code de la question
 * @returns Numéro d'ordre (1-5)
 */
export function getQuestionOrder(question: string): number {
  const questionOrder = ['customer', 'problem', 'big_idea', 'validation', 'experience'];
  return questionOrder.indexOf(question) + 1;
}