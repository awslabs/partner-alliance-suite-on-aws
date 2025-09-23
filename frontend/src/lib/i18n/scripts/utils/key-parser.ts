import type { TranslationFile, TranslationKey } from '../../types/translation-types';

/**
 * Utilitaire pour la manipulation des clés de traduction
 * Gère le parsing, la validation et la conversion des clés
 */
export class TranslationKeyParser {
  
  /**
   * Parse une clé de traduction en ses composants
   */
  parseKeyPath(keyPath: string): TranslationKey {
    const parts = keyPath.split('.');
    
    // La première partie doit être "domains"
    if (parts[0] !== 'domains') {
      throw new Error(`Les clés doivent commencer par "domains": ${keyPath}`);
    }

    if (parts.length < 3) {
      throw new Error(`Clé trop courte, format attendu: domains.domain.section[.subsection...]: ${keyPath}`);
    }

    if (!this.validateKeyFormat(keyPath)) {
      throw new Error(`Format de clé invalide: ${keyPath}`);
    }

    const domain = parts[1];
    const section = parts.slice(2);

    return {
      path: keyPath,
      domain,
      section,
      fullPath: parts
    };
  }

  /**
   * Construit une clé de traduction à partir du domaine et des sections
   */
  buildKeyPath(domain: string, sections: string[]): string {
    if (!domain || sections.length === 0) {
      throw new Error('Domaine et sections requis pour construire une clé');
    }

    const keyPath = `domains.${domain}.${sections.join('.')}`;
    
    if (!this.validateKeyFormat(keyPath)) {
      throw new Error(`Clé générée invalide: ${keyPath}`);
    }

    return keyPath;
  }

  /**
   * Extrait le domaine d'une clé de traduction
   */
  extractDomainFromKey(keyPath: string): string {
    const parsed = this.parseKeyPath(keyPath);
    return parsed.domain;
  }

  /**
   * Valide le format d'une clé de traduction
   */
  validateKeyFormat(keyPath: string): boolean {
    if (!keyPath || typeof keyPath !== 'string') {
      return false;
    }

    // Vérifier le format général: domains.domain.section[.subsection...]
    const keyRegex = /^domains\.[a-zA-Z][a-zA-Z0-9]*(\.[a-zA-Z][a-zA-Z0-9]*)+$/;
    
    if (!keyRegex.test(keyPath)) {
      return false;
    }

    // Vérifier qu'il n'y a pas de caractères interdits
    const forbiddenChars = /[\/\\<>:"|?*\s]/;
    if (forbiddenChars.test(keyPath)) {
      return false;
    }

    return true;
  }

  /**
   * Convertit une clé française en anglais (mapping basique)
   */
  convertFrenchKeyToEnglish(frenchKey: string): string {
    const frenchToEnglishMapping: Record<string, string> = {
      // Domaines
      'referencesClients': 'customerReferences',
      'plansAffaires': 'businessPlans',
      'offresPaquets': 'packagedOfferings',
      'designationsApn': 'apnDesignations',
      'travailArebours': 'workingBackwards',
      
      // Sections communes
      'carte': 'card',
      'liste': 'list',
      'formulaire': 'form',
      'messages': 'messages',
      'actions': 'actions',
      'navigation': 'navigation',
      
      // Champs
      'titre': 'title',
      'description': 'description',
      'nom': 'name',
      'client': 'client',
      'projet': 'project',
      'resultats': 'results',
      'temoignage': 'testimonial',
      'visibilite': 'visibility',
      'public': 'public',
      'prive': 'private',
      'creeA': 'createdAt',
      'misAJourA': 'updatedAt',
      'voirDetails': 'viewDetails',
      'modifier': 'edit',
      'supprimer': 'delete',
      'creer': 'create',
      'sauvegarder': 'save',
      'annuler': 'cancel',
      'retour': 'back'
    };

    let englishKey = frenchKey;

    // Remplacer chaque terme français par son équivalent anglais
    Object.entries(frenchToEnglishMapping).forEach(([french, english]) => {
      const regex = new RegExp(`\\b${french}\\b`, 'g');
      englishKey = englishKey.replace(regex, english);
    });

    return englishKey;
  }

  /**
   * Trouve une valeur dans un objet de traduction en suivant le chemin des sections
   */
  findKeyInObject(obj: TranslationFile, sections: string[]): any {
    let current: any = obj;
    
    for (const section of sections) {
      if (current && typeof current === 'object' && section in current) {
        current = current[section];
      } else {
        return undefined;
      }
    }
    
    return current;
  }

  /**
   * Définit une valeur dans un objet de traduction en suivant le chemin des sections
   */
  setKeyInObject(obj: TranslationFile, sections: string[], value: string): void {
    let current: any = obj;
    
    // Naviguer jusqu'à l'avant-dernière section
    for (let i = 0; i < sections.length - 1; i++) {
      const section = sections[i];
      
      if (!(section in current) || typeof current[section] !== 'object') {
        current[section] = {};
      }
      
      current = current[section];
    }
    
    // Définir la valeur finale
    const lastSection = sections[sections.length - 1];
    current[lastSection] = value;
  }

  /**
   * Supprime une clé d'un objet de traduction
   */
  removeKeyFromObject(obj: TranslationFile, sections: string[]): boolean {
    if (sections.length === 0) {
      return false;
    }

    let current: any = obj;
    
    // Naviguer jusqu'à l'avant-dernière section
    for (let i = 0; i < sections.length - 1; i++) {
      const section = sections[i];
      
      if (!(section in current) || typeof current[section] !== 'object') {
        return false; // Chemin n'existe pas
      }
      
      current = current[section];
    }
    
    // Supprimer la clé finale
    const lastSection = sections[sections.length - 1];
    if (lastSection in current) {
      delete current[lastSection];
      return true;
    }
    
    return false;
  }

  /**
   * Récupère toutes les clés d'un objet de traduction de manière récursive
   */
  getAllKeysFromObject(obj: TranslationFile, prefix: string = ''): string[] {
    const keys: string[] = [];
    
    Object.entries(obj).forEach(([key, value]) => {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      
      if (typeof value === 'string') {
        keys.push(fullKey);
      } else if (typeof value === 'object' && value !== null) {
        keys.push(...this.getAllKeysFromObject(value, fullKey));
      }
    });
    
    return keys;
  }

  /**
   * Valide la structure d'un objet de traduction
   */
  validateTranslationStructure(obj: TranslationFile): boolean {
    try {
      this.validateObjectRecursive(obj);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Détecte les clés avec des termes français à convertir
   */
  findFrenchKeysInObject(obj: TranslationFile, prefix: string = ''): string[] {
    const frenchKeys: string[] = [];
    const frenchTerms = [
      'referencesClients', 'plansAffaires', 'offresPaquets', 'designationsApn',
      'carte', 'liste', 'formulaire', 'titre', 'nom',
      'client', 'projet', 'resultats', 'temoignage', 'visibilite',
      'public', 'prive', 'creeA', 'misAJourA', 'voirDetails',
      'modifier', 'supprimer', 'creer', 'sauvegarder', 'annuler', 'retour'
    ];
    
    Object.entries(obj).forEach(([key, value]) => {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      
      // Vérifier si la clé est exactement un terme français (pas juste qu'elle le contient)
      const isFrenchKey = frenchTerms.includes(key);
      if (isFrenchKey) {
        frenchKeys.push(fullKey);
      }
      
      if (typeof value === 'object' && value !== null) {
        frenchKeys.push(...this.findFrenchKeysInObject(value, fullKey));
      }
    });
    
    return frenchKeys;
  }

  // Méthodes privées

  private validateObjectRecursive(obj: any, depth: number = 0): void {
    if (depth > 10) {
      throw new Error('Structure trop profonde (max 10 niveaux)');
    }

    if (typeof obj !== 'object' || obj === null) {
      return;
    }

    Object.entries(obj).forEach(([key, value]) => {
      // Valider le nom de la clé
      if (!/^[a-zA-Z][a-zA-Z0-9]*$/.test(key)) {
        throw new Error(`Nom de clé invalide: ${key}`);
      }

      if (typeof value === 'string') {
        // Valider que la chaîne n'est pas vide
        if (value.trim().length === 0) {
          throw new Error(`Valeur vide pour la clé: ${key}`);
        }
      } else if (typeof value === 'object' && value !== null) {
        this.validateObjectRecursive(value, depth + 1);
      } else {
        throw new Error(`Type de valeur invalide pour la clé ${key}: ${typeof value}`);
      }
    });
  }
}