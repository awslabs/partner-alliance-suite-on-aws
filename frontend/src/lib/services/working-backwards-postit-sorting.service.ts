import type { WorkingBackwardsPostIt } from '$lib/types/domains.types';

/**
 * Service centralisé pour le tri des post-its Working Backwards (Frontend)
 * 
 * Ce service garantit un ordre cohérent des post-its dans tous les contextes :
 * - Édition de l'analyse Working Backwards
 * - Lecture de l'analyse Working Backwards  
 * - Export PPTX de l'analyse
 * 
 * Règles de tri :
 * 1. Tri par date de création (du plus ancien au plus récent)
 * 2. Chaque colonne (question) est triée indépendamment
 * 3. L'ordre est préservé pour maintenir la cohérence visuelle
 * 
 * IMPORTANT: Ce service doit rester synchronisé avec son équivalent backend
 * (cdk/src/domains/cvp/services/working-backwards-postit-sorting.service.ts)
 */
export class WorkingBackwardsPostItSortingService {
  
  /**
   * Trie tous les post-its par date de création (du plus ancien au plus récent)
   * 
   * @param postIts - Liste des post-its à trier
   * @returns Liste triée des post-its
   */
  static sortPostItsByCreationDate(postIts: WorkingBackwardsPostIt[]): WorkingBackwardsPostIt[] {
    if (!postIts || postIts.length === 0) {
      return [];
    }

    // Créer une copie pour éviter de modifier l'original
    const sortedPostIts = [...postIts];

    // Trier par date de création (du plus ancien au plus récent)
    sortedPostIts.sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return dateA - dateB; // Ordre croissant (plus ancien en premier)
    });

    return sortedPostIts;
  }

  /**
   * Trie les post-its par question (colonne) en préservant l'ordre de création dans chaque colonne
   * 
   * @param postIts - Liste des post-its à trier
   * @returns Map avec les post-its triés par question
   */
  static sortPostItsByQuestion(postIts: WorkingBackwardsPostIt[]): Map<string, WorkingBackwardsPostIt[]> {
    const postItsByQuestion = new Map<string, WorkingBackwardsPostIt[]>();

    if (!postIts || postIts.length === 0) {
      return postItsByQuestion;
    }

    // D'abord trier tous les post-its par date de création
    const sortedPostIts = this.sortPostItsByCreationDate(postIts);

    // Grouper par question en préservant l'ordre de tri
    sortedPostIts.forEach(postIt => {
      if (!postItsByQuestion.has(postIt.question)) {
        postItsByQuestion.set(postIt.question, []);
      }
      postItsByQuestion.get(postIt.question)!.push(postIt);
    });

    return postItsByQuestion;
  }

  /**
   * Obtient les post-its d'une question spécifique, triés par date de création
   * 
   * @param postIts - Liste complète des post-its
   * @param question - Question (colonne) ciblée
   * @returns Post-its de la question triés par date de création
   */
  static getPostItsByQuestion(postIts: WorkingBackwardsPostIt[], question: string): WorkingBackwardsPostIt[] {
    if (!postIts || postIts.length === 0) {
      return [];
    }

    // Filtrer par question puis trier par date de création
    const questionPostIts = postIts.filter(postIt => postIt.question === question);
    return this.sortPostItsByCreationDate(questionPostIts);
  }

  /**
   * Valide et normalise les données de post-its avant tri
   * 
   * @param postIts - Post-its à valider
   * @returns Post-its validés avec propriétés normalisées
   */
  static validateAndNormalizePostIts(postIts: WorkingBackwardsPostIt[]): WorkingBackwardsPostIt[] {
    if (!postIts || !Array.isArray(postIts)) {
      return [];
    }

    return postIts
      .filter(postIt => {
        // Vérifier que le post-it a les propriétés essentielles
        return postIt && 
               typeof postIt.id === 'string' && 
               typeof postIt.content === 'string' && 
               typeof postIt.question === 'string' &&
               typeof postIt.createdAt === 'string';
      })
      .map(postIt => ({
        ...postIt,
        // Normaliser les propriétés optionnelles
        votes: typeof postIt.votes === 'number' ? postIt.votes : 0,
        stackChildren: Array.isArray(postIt.stackChildren) ? postIt.stackChildren : [],
        stackOrder: typeof postIt.stackOrder === 'number' ? postIt.stackOrder : 0,
        connectionsRight: Array.isArray(postIt.connectionsRight) ? postIt.connectionsRight : [],
        connectionsLeft: Array.isArray(postIt.connectionsLeft) ? postIt.connectionsLeft : [],
        connections: Array.isArray(postIt.connections) ? postIt.connections : []
      }));
  }

  /**
   * Fonction principale pour obtenir des post-its triés et normalisés
   * À utiliser dans tous les contextes (édition, lecture, export)
   * 
   * @param postIts - Post-its bruts de l'API
   * @returns Post-its triés par date de création (plus ancien en premier)
   */
  static getNormalizedSortedPostIts(postIts: WorkingBackwardsPostIt[]): WorkingBackwardsPostIt[] {
    // 1. Valider et normaliser
    const normalizedPostIts = this.validateAndNormalizePostIts(postIts);
    
    // 2. Trier par date de création
    const sortedPostIts = this.sortPostItsByCreationDate(normalizedPostIts);
    
    // 3. Debug logging pour traçabilité
    console.log('🔄 [Frontend] WorkingBackwardsPostItSortingService: Post-its normalisés et triés');
    console.log(`📊 Nombre total: ${sortedPostIts.length}`);
    
    // Afficher un échantillon pour debug
    if (sortedPostIts.length > 0) {
      const sample = sortedPostIts.slice(0, 3);
      console.log('📝 Échantillon (3 premiers):');
      sample.forEach((postIt, index) => {
        console.log(`  ${index + 1}. [${postIt.question}] "${postIt.content}" - créé: ${postIt.createdAt}`);
      });
    }
    
    return sortedPostIts;
  }

  /**
   * Fonction spécialisée pour l'affichage dans l'interface utilisateur
   * Trie les post-its par position Y dans chaque colonne pour correspondre à l'affichage visuel
   * 
   * @param postIts - Post-its à trier pour l'affichage
   * @returns Post-its triés par position visuelle
   */
  static getSortedPostItsForDisplay(postIts: WorkingBackwardsPostIt[]): WorkingBackwardsPostIt[] {
    // 1. Valider et normaliser
    const normalizedPostIts = this.validateAndNormalizePostIts(postIts);
    
    // 2. Grouper par question
    const postItsByQuestion = new Map<string, WorkingBackwardsPostIt[]>();
    normalizedPostIts.forEach(postIt => {
      if (!postItsByQuestion.has(postIt.question)) {
        postItsByQuestion.set(postIt.question, []);
      }
      postItsByQuestion.get(postIt.question)!.push(postIt);
    });

    // 3. Trier chaque groupe par position Y (ordre visuel) puis par date de création
    const sortedPostIts: WorkingBackwardsPostIt[] = [];
    
    postItsByQuestion.forEach((questionPostIts, question) => {
      const sortedQuestionPostIts = questionPostIts.sort((a, b) => {
        // Tri principal par position Y (du haut vers le bas)
        const posA = a.position?.y || 0;
        const posB = b.position?.y || 0;
        if (posA !== posB) {
          return posA - posB;
        }
        
        // Tri secondaire par date de création (plus ancien en premier)
        const dateA = new Date(a.createdAt).getTime();
        const dateB = new Date(b.createdAt).getTime();
        return dateA - dateB;
      });
      
      sortedPostIts.push(...sortedQuestionPostIts);
    });

    console.log('🖥️ [Frontend] WorkingBackwardsPostItSortingService: Post-its triés pour affichage');
    console.log(`📊 Nombre total: ${sortedPostIts.length}`);
    
    return sortedPostIts;
  }

  /**
   * Fonction utilitaire pour obtenir les post-its d'une colonne spécifique
   * triés selon l'ordre d'affichage (position Y puis date de création)
   * 
   * @param postIts - Liste complète des post-its
   * @param question - Question (colonne) ciblée
   * @returns Post-its de la colonne triés pour l'affichage
   */
  static getColumnPostItsForDisplay(postIts: WorkingBackwardsPostIt[], question: string): WorkingBackwardsPostIt[] {
    if (!postIts || postIts.length === 0) {
      return [];
    }

    // Filtrer par question
    const questionPostIts = postIts.filter(postIt => postIt.question === question);
    
    // Trier par position Y puis par date de création
    return questionPostIts.sort((a, b) => {
      // Tri principal par position Y (du haut vers le bas)
      const posA = a.position?.y || 0;
      const posB = b.position?.y || 0;
      if (posA !== posB) {
        return posA - posB;
      }
      
      // Tri secondaire par date de création (plus ancien en premier)
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return dateA - dateB;
    });
  }
}