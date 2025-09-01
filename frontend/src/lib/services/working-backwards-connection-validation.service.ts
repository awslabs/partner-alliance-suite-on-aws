import type { WorkingBackwardsPostIt } from '$lib/types/domains.types';

/**
 * Service centralisé pour la validation des connexions Working Backwards (Frontend)
 * 
 * Ce service garantit des règles de validation cohérentes des connexions dans tous les contextes :
 * - Frontend (création/validation des connexions)
 * - Export PPTX (génération des connexions visuelles)
 * - Backend (validation côté serveur)
 * 
 * Règles de connexion :
 * 1. Connexions autorisées uniquement vers la colonne suivante
 * 2. Pas de connexion vers soi-même
 * 3. Ordre des questions : customer → problem → big_idea → validation → experience
 * 
 * IMPORTANT: Ce service doit rester synchronisé avec son équivalent backend
 * (cdk/src/domains/cvp/services/working-backwards-connection-validation.service.ts)
 */
export class WorkingBackwardsConnectionValidationService {
  
  /**
   * Ordre des questions Working Backwards
   */
  private static readonly QUESTION_ORDER = [
    'customer', 
    'problem', 
    'big_idea', 
    'validation', 
    'experience'
  ];

  /**
   * Valide si une connexion entre deux questions est autorisée
   * 
   * Règles strictes : seulement customer → problem et problem → big_idea
   * 
   * @param sourceQuestion - Question source
   * @param targetQuestion - Question cible
   * @returns true si la connexion est autorisée
   */
  static isValidConnection(sourceQuestion: string, targetQuestion: string): boolean {
    const sourceIndex = this.QUESTION_ORDER.indexOf(sourceQuestion);
    const targetIndex = this.QUESTION_ORDER.indexOf(targetQuestion);

    // Vérifications de base
    if (sourceIndex === -1 || targetIndex === -1) {
      console.warn(`Question inconnue: source=${sourceQuestion}, target=${targetQuestion}`);
      return false;
    }

    // TEMPORAIRE: Autoriser toutes les connexions vers la colonne suivante pour debug
    // Règles strictes : seulement customer → problem et problem → big_idea
    // if (targetIndex !== sourceIndex + 1 || sourceIndex > 1) {
    //   return false;
    // }

    // Connexions autorisées uniquement vers la colonne suivante
    return targetIndex === sourceIndex + 1;
  }

  /**
   * Valide une connexion complète entre deux post-its
   * 
   * @param sourcePostIt - Post-it source
   * @param targetPostIt - Post-it cible
   * @returns Résultat de validation avec raison si invalide
   */
  static validateConnection(
    sourcePostIt: WorkingBackwardsPostIt,
    targetPostIt: WorkingBackwardsPostIt
  ): { valid: boolean; reason?: string } {
    
    // Vérifier que les post-its sont différents
    if (sourcePostIt.id === targetPostIt.id) {
      return { 
        valid: false, 
        reason: 'Un post-it ne peut pas se connecter à lui-même' 
      };
    }

    // Vérifier les règles métier de connexion
    if (!this.isValidConnection(sourcePostIt.question, targetPostIt.question)) {
      return {
        valid: false,
        reason: `Connexion non autorisée entre ${this.getQuestionLabel(sourcePostIt.question)} et ${this.getQuestionLabel(targetPostIt.question)}`
      };
    }

    return { valid: true };
  }

  /**
   * Valide si une connexion existe déjà
   * 
   * @param sourcePostIt - Post-it source
   * @param targetPostIt - Post-it cible
   * @param existingConnections - Connexions existantes (optionnel)
   * @returns true si la connexion existe déjà
   */
  static connectionExists(
    sourcePostIt: WorkingBackwardsPostIt,
    targetPostIt: WorkingBackwardsPostIt,
    existingConnections?: Array<{ sourceId: string; targetId: string }>
  ): boolean {
    
    // Vérifier dans connectionsRight du post-it source
    if (sourcePostIt.connectionsRight?.includes(targetPostIt.id)) {
      return true;
    }

    // Vérifier dans connectionsLeft du post-it cible
    if (targetPostIt.connectionsLeft?.includes(sourcePostIt.id)) {
      return true;
    }

    // Vérifier dans les connexions externes si fournies
    if (existingConnections) {
      return existingConnections.some(conn => 
        conn.sourceId === sourcePostIt.id && conn.targetId === targetPostIt.id
      );
    }

    return false;
  }

  /**
   * Extrait toutes les connexions des post-its sous forme de paires source-target
   * 
   * @param postIts - Liste des post-its
   * @returns Liste des connexions extraites
   */
  static extractConnectionsFromPostIts(postIts: WorkingBackwardsPostIt[]): Array<{
    sourceId: string;
    targetId: string;
    sourceQuestion: string;
    targetQuestion: string;
    valid: boolean;
  }> {
    const connections: Array<{
      sourceId: string;
      targetId: string;
      sourceQuestion: string;
      targetQuestion: string;
      valid: boolean;
    }> = [];

    postIts.forEach(sourcePostIt => {
      const connectionsRight = sourcePostIt.connectionsRight || [];
      
      connectionsRight.forEach(targetId => {
        const targetPostIt = postIts.find(p => p.id === targetId);
        
        if (targetPostIt) {
          const validation = this.validateConnection(sourcePostIt, targetPostIt);
          
          connections.push({
            sourceId: sourcePostIt.id,
            targetId: targetId,
            sourceQuestion: sourcePostIt.question,
            targetQuestion: targetPostIt.question,
            valid: validation.valid
          });
        } else {
          console.warn(`Post-it cible non trouvé: ${targetId}`);
        }
      });
    });

    return connections;
  }

  /**
   * Filtre les connexions valides selon les règles métier
   * 
   * @param postIts - Liste des post-its avec leurs connexions
   * @returns Post-its avec seulement les connexions valides
   */
  static filterValidConnections(postIts: WorkingBackwardsPostIt[]): WorkingBackwardsPostIt[] {
    return postIts.map(postIt => {
      const validConnectionsRight: string[] = [];
      const validConnectionsLeft: string[] = [];

      // Filtrer connectionsRight
      postIt.connectionsRight?.forEach(targetId => {
        const targetPostIt = postIts.find(p => p.id === targetId);
        if (targetPostIt && this.validateConnection(postIt, targetPostIt).valid) {
          validConnectionsRight.push(targetId);
        }
      });

      // Filtrer connectionsLeft
      postIt.connectionsLeft?.forEach(sourceId => {
        const sourcePostIt = postIts.find(p => p.id === sourceId);
        if (sourcePostIt && this.validateConnection(sourcePostIt, postIt).valid) {
          validConnectionsLeft.push(sourceId);
        }
      });

      return {
        ...postIt,
        connectionsRight: validConnectionsRight,
        connectionsLeft: validConnectionsLeft
      };
    });
  }

  /**
   * Convertit les connexions des post-its en format PostItConnection
   * 
   * @param postIts - Liste des post-its
   * @param analysisId - ID de l'analyse
   * @returns Liste des connexions au format PostItConnection
   */
  static convertToPostItConnections(postIts: WorkingBackwardsPostIt[], analysisId: string): Array<{
    id: string;
    analysisId: string;
    sourceId: string;
    targetId: string;
    createdAt: string;
    updatedAt: string;
  }> {
    const connections: Array<{
      id: string;
      analysisId: string;
      sourceId: string;
      targetId: string;
      createdAt: string;
      updatedAt: string;
    }> = [];

    postIts.forEach(sourcePostIt => {
      const connectionsRight = sourcePostIt.connectionsRight || [];
      
      connectionsRight.forEach(targetId => {
        const targetPostIt = postIts.find(p => p.id === targetId);
        
        if (targetPostIt && this.validateConnection(sourcePostIt, targetPostIt).valid) {
          connections.push({
            id: `${sourcePostIt.id}-${targetId}`,
            analysisId: analysisId,
            sourceId: sourcePostIt.id,
            targetId: targetId,
            createdAt: sourcePostIt.createdAt,
            updatedAt: sourcePostIt.updatedAt
          });
        }
      });
    });

    return connections;
  }

  /**
   * Obtient le libellé d'une question
   * 
   * @param question - Code de la question
   * @returns Libellé de la question
   */
  static getQuestionLabel(question: string): string {
    const questionLabels: Record<string, string> = {
      'customer': 'Qui est le client?',
      'problem': 'Quel est le problème / l\'opportunité ?',
      'big_idea': 'Quelle est la grande idée ?',
      'validation': 'Comment est-ce que l\'on sait ce que veut le client ?',
      'experience': 'A quoi ressemble l\'expérience client ?'
    };
    
    return questionLabels[question] || question;
  }

  /**
   * Obtient l'index d'une question dans l'ordre Working Backwards
   * 
   * @param question - Code de la question
   * @returns Index de la question (0-4) ou -1 si inconnue
   */
  static getQuestionIndex(question: string): number {
    return this.QUESTION_ORDER.indexOf(question);
  }

  /**
   * Obtient la question suivante dans l'ordre Working Backwards
   * 
   * @param question - Question actuelle
   * @returns Question suivante ou null si c'est la dernière
   */
  static getNextQuestion(question: string): string | null {
    const currentIndex = this.getQuestionIndex(question);
    if (currentIndex === -1 || currentIndex >= this.QUESTION_ORDER.length - 1) {
      return null;
    }
    return this.QUESTION_ORDER[currentIndex + 1];
  }

  /**
   * Obtient la question précédente dans l'ordre Working Backwards
   * 
   * @param question - Question actuelle
   * @returns Question précédente ou null si c'est la première
   */
  static getPreviousQuestion(question: string): string | null {
    const currentIndex = this.getQuestionIndex(question);
    if (currentIndex <= 0) {
      return null;
    }
    return this.QUESTION_ORDER[currentIndex - 1];
  }

  /**
   * Obtient les questions cibles valides pour une question source
   * 
   * TEMPORAIRE: Autorise toutes les connexions vers la colonne suivante pour debug
   * 
   * @param sourcePostIt - Post-it source
   * @returns Liste des questions cibles valides
   */
  static getValidTargets(sourcePostIt: WorkingBackwardsPostIt): string[] {
    const nextQuestion = this.getNextQuestion(sourcePostIt.question);
    return nextQuestion ? [nextQuestion] : [];
    
    // ANCIEN CODE STRICT:
    // const sourceIndex = this.getQuestionIndex(sourcePostIt.question);
    // if (sourceIndex === 0) { // customer
    //   return ['problem'];
    // } else if (sourceIndex === 1) { // problem
    //   return ['big_idea'];
    // }
    // return [];
  }

  /**
   * Génère des statistiques sur les connexions
   * 
   * @param postIts - Liste des post-its
   * @returns Statistiques des connexions
   */
  static getConnectionStats(postIts: WorkingBackwardsPostIt[]): {
    totalConnections: number;
    validConnections: number;
    invalidConnections: number;
    connectionsByQuestion: Record<string, number>;
    validationRate: number;
  } {
    const connections = this.extractConnectionsFromPostIts(postIts);
    const validConnections = connections.filter(c => c.valid);
    const invalidConnections = connections.filter(c => !c.valid);

    const connectionsByQuestion: Record<string, number> = {};
    connections.forEach(conn => {
      const key = `${conn.sourceQuestion} → ${conn.targetQuestion}`;
      connectionsByQuestion[key] = (connectionsByQuestion[key] || 0) + 1;
    });

    return {
      totalConnections: connections.length,
      validConnections: validConnections.length,
      invalidConnections: invalidConnections.length,
      connectionsByQuestion,
      validationRate: connections.length > 0 ? (validConnections.length / connections.length) * 100 : 0
    };
  }
}