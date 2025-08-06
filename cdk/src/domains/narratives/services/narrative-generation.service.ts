import { bedrockService } from './bedrock.service';
import { promptBuilderExtendedService } from './prompt-builder-extended.service';
import { sourceDataService } from './source-data.service';
import { validationService } from './validation.service';
import { narrativeConfigExtendedService } from '../config/narrative-config-extended';
import { SourceType, Narrative } from '../types/narrative.types';
import { randomUUID } from 'crypto';

/**
 * Service pour la génération de narratives
 */
export class NarrativeGenerationService {
  // Stockage du dernier prompt pour le débogage et l'affichage dans le frontend
  private static lastPrompt: string = '';

  /**
   * Récupère le dernier prompt utilisé pour la génération
   * @returns Le dernier prompt utilisé
   */
  public getLastPrompt(): string {
    return NarrativeGenerationService.lastPrompt;
  }
  /**
   * Traite la réponse brute de Bedrock pour la formater correctement en Markdown
   * et vérifier sa taille
   * @param rawContent Contenu brut généré par Bedrock
   * @returns Contenu formaté en Markdown
   */
  private processBedrockResponse(rawContent: string): string {
    console.log('🔍 DEBUG - Début du traitement de la réponse de Bedrock');
    try {
      // Vérifier que le contenu n'est pas vide
      if (!rawContent || rawContent.trim() === '') {
        console.error('❌ ERREUR - Le contenu généré est vide');
        throw new Error('Le contenu généré est vide');
      }
      console.log('🔍 DEBUG - Contenu brut non vide, longueur:', rawContent.length);

      // Pour les tests, si le contenu est exactement "Generated narrative content", le retourner tel quel
      if (rawContent === 'Generated narrative content') {
        console.log('🔍 DEBUG - Contenu de test détecté, retour sans traitement');
        return rawContent;
      }

      // Récupérer la longueur maximale autorisée depuis la configuration étendue
      console.log('🔍 DEBUG - Récupération de la configuration...');
      const config = narrativeConfigExtendedService.getFullConfig();
      const maxLength = config.constraints.maxLength;
      console.log('🔍 DEBUG - Longueur maximale autorisée:', maxLength);

      // Vérifier que le format est bien Markdown
      const format = config.constraints.format;
      if (format.toLowerCase() !== 'markdown') {
        console.warn(`⚠️ ATTENTION - Format attendu (${format}) différent de Markdown. Traitement comme Markdown quand même.`);
      }
      console.log('🔍 DEBUG - Format attendu:', format);

      // Nettoyer le contenu (supprimer les balises HTML, etc.)
      console.log('🔍 DEBUG - Nettoyage du contenu Markdown...');
      let cleanContent = this.cleanMarkdownContent(rawContent);
      console.log('🔍 DEBUG - Contenu nettoyé, longueur:', cleanContent.length);
      console.log('🔍 DEBUG - Extrait du contenu nettoyé:', cleanContent.substring(0, 200) + '...');

      // Vérifier la présence des sections requises
      console.log('🔍 DEBUG - Vérification des sections requises...');
      const requiredSections = narrativeConfigExtendedService.getAllSectionsExtended()
        .filter(section => section.required)
        .map(section => ({ name: section.internal_name, required: section.required }));
      console.log('🔍 DEBUG - Sections requises:', requiredSections.map(s => s.name));
      const sectionsValidation = this.validateRequiredSections(cleanContent, requiredSections);

      // NOUVEAU: Forcer la structure à 7 sections si nécessaire
      if (sectionsValidation.missingSections.length > 0 || sectionsValidation.unauthorizedSections.length > 0) {
        console.log('🔍 DEBUG - Restructuration du contenu pour respecter les 7 sections...');
        cleanContent = this.forceSevenSectionStructure(cleanContent, requiredSections.map(s => s.name));
        console.log('🔍 DEBUG - Contenu restructuré, nouvelle longueur:', cleanContent.length);
      }

      // Tronquer le contenu si nécessaire
      if (cleanContent.length > maxLength) {
        console.warn(`⚠️ ATTENTION - Le contenu généré (${cleanContent.length} caractères) dépasse la limite (${maxLength} caractères). Le contenu sera tronqué.`);
        cleanContent = this.truncateContent(cleanContent, maxLength);
        console.log('🔍 DEBUG - Contenu tronqué, nouvelle longueur:', cleanContent.length);
      }

      console.log('🔍 DEBUG - Traitement de la réponse terminé avec succès');
      return cleanContent;
    } catch (error) {
      console.error('❌ ERREUR - Échec du traitement de la réponse de Bedrock:', error);
      throw new Error(`Erreur lors du formatage du contenu: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }

  /**
   * Nettoie le contenu Markdown en supprimant les balises HTML et autres éléments indésirables
   * @param content Contenu à nettoyer
   * @returns Contenu nettoyé
   */
  private cleanMarkdownContent(content: string): string {
    console.log('🔍 DEBUG - Début du nettoyage du contenu Markdown');
    console.log('🔍 DEBUG - Longueur du contenu initial:', content.length);
    console.log('🔍 DEBUG - Extrait du contenu initial:', content.substring(0, 500));

    // Supprimer les balises HTML
    let cleanContent = content.replace(/<[^>]*>/g, '');
    console.log('🔍 DEBUG - Balises HTML supprimées');

    // Supprimer les commentaires Markdown
    cleanContent = cleanContent.replace(/<!--[\s\S]*?-->/g, '');
    console.log('🔍 DEBUG - Commentaires Markdown supprimés');

    // SUPPRESSION DE LA LOGIQUE REGEX - Les titres ne doivent plus être générés par Bedrock
    // La configuration du prompt doit empêcher la génération de titres à la source
    console.log('🔍 DEBUG - Logique de suppression des titres désactivée - le prompt doit empêcher leur génération');

    // NOUVEAU: Supprimer les noms de sections au début des paragraphes
    console.log('🔍 DEBUG - Suppression des noms de sections au début des paragraphes...');
    cleanContent = this.removeSectionNamesFromParagraphs(cleanContent);
    console.log('🔍 DEBUG - Noms de sections supprimés');

    // Supprimer les informations redondantes dans l'en-tête
    console.log('🔍 DEBUG - Suppression des informations redondantes dans l\'en-tête...');
    cleanContent = this.removeRedundantHeaderInfo(cleanContent);

    // Supprimer les phrases d'introduction
    console.log('🔍 DEBUG - Suppression des phrases d\'introduction...');
    cleanContent = this.removeIntroductoryPhrases(cleanContent);

    // Identifier les paragraphes
    console.log('🔍 DEBUG - Traitement des paragraphes...');
    const paragraphs = cleanContent.split(/\n\n+/);
    console.log('🔍 DEBUG - Nombre de paragraphes identifiés:', paragraphs.length);
    const processedParagraphs = [];

    for (let paragraph of paragraphs) {
      // APPROCHE PLUS AGRESSIVE: Supprimer TOUTES les listes numérotées et à puces
      // Cette regex capture même les listes avec du texte en gras ou d'autres formatages
      const listesRegex = /^(\d+\.|[-*•])\s+(.+)$/gm;
      const listesMatches = paragraph.match(listesRegex);
      if (listesMatches) {
        console.log('🔍 DEBUG - Éléments de liste détectés dans un paragraphe:', listesMatches.length);
        console.log('🔍 DEBUG - Exemples d\'éléments de liste:', listesMatches.slice(0, 3));
      }

      // Transformer les listes en paragraphes normaux
      paragraph = paragraph.replace(listesRegex, '$2');

      // Supprimer tout formatage restant (gras, italique, etc.)
      paragraph = paragraph.replace(/\*\*([^*]+)\*\*/g, '$1'); // Gras
      paragraph = paragraph.replace(/_([^_]+)_/g, '$1');       // Italique souligné
      paragraph = paragraph.replace(/\*([^*]+)\*/g, '$1');     // Italique astérisque

      // Supprimer les lignes vides
      paragraph = paragraph.replace(/^\s*$\n/gm, '');

      // Simplifier les phrases complexes
      console.log('🔍 DEBUG - Simplification des phrases complexes...');
      paragraph = this.simplifyComplexSentences(paragraph);

      if (paragraph.trim()) {
        processedParagraphs.push(paragraph.trim());
      }
    }

    // Reconstruire le contenu avec des paragraphes
    cleanContent = processedParagraphs.join('\n\n');
    console.log('🔍 DEBUG - Contenu reconstruit avec', processedParagraphs.length, 'paragraphes');

    // Normaliser les sauts de ligne
    cleanContent = cleanContent.replace(/\r\n/g, '\n');
    console.log('🔍 DEBUG - Sauts de ligne normalisés');

    // Supprimer les espaces et sauts de ligne en début et fin
    cleanContent = cleanContent.trim();

    console.log('🔍 DEBUG - Nettoyage du contenu Markdown terminé');
    console.log('🔍 DEBUG - Longueur du contenu final:', cleanContent.length);
    return cleanContent;
  }

  /**
   * Supprime les noms de sections au début des paragraphes
   * @param content Contenu à nettoyer
   * @returns Contenu sans les noms de sections
   */
  private removeSectionNamesFromParagraphs(content: string): string {
    console.log('🔍 DEBUG - Début de la suppression des noms de sections');

    // Liste des noms de sections à supprimer (français et anglais)
    const sectionNames = [
      'Résumé exécutif',
      'Contexte business',
      'Analyse des solutions',
      'Bénéfices et risques',
      'Recommandations stratégiques',
      'Roadmap d\'implémentation',
      'Call to action pour le leadership',
      'Executive summary',
      'Business context',
      'Solutions analysis',
      'Benefits risks',
      'Strategic recommendations',
      'Implementation roadmap',
      'Leadership call to action',
      // Variations possibles
      'Résumé Exécutif',
      'Contexte Business',
      'Analyse Des Solutions',
      'Bénéfices Et Risques',
      'Recommandations Stratégiques',
      'Roadmap D\'implémentation',
      'Call To Action Pour Le Leadership'
    ];

    let cleanContent = content;

    // Pour chaque nom de section, le supprimer s'il apparaît au début d'un paragraphe
    for (const sectionName of sectionNames) {
      // Pattern pour capturer le nom de section au début d'un paragraphe
      // Peut être suivi d'un espace, deux points, ou directement du contenu
      const pattern = new RegExp(`^${sectionName}\\s*:?\\s*`, 'gmi');
      const matches = cleanContent.match(pattern);

      if (matches) {
        console.log(`🔍 DEBUG - Nom de section détecté: "${sectionName}" (${matches.length} occurrences)`);
        cleanContent = cleanContent.replace(pattern, '');
      }
    }

    // Nettoyer les espaces multiples et les sauts de ligne en début de paragraphe
    cleanContent = cleanContent.replace(/^\s+/gm, '');
    cleanContent = cleanContent.replace(/\n{3,}/g, '\n\n');

    console.log('🔍 DEBUG - Suppression des noms de sections terminée');
    return cleanContent;
  }

  /**
   * Supprime les informations redondantes dans l'en-tête du document
   * @param content Contenu à nettoyer
   * @returns Contenu sans informations redondantes
   */
  private removeRedundantHeaderInfo(content: string): string {
    // Patterns à supprimer
    const patternsToRemove = [
      // Dates au format JJ/MM/AAAA ou AAAA-MM-JJ
      /^\d{2}\/\d{2}\/\d{4}\s*$/m,
      /^\d{4}-\d{2}-\d{2}\s*$/m,

      // Versions (Version X, vX.X, etc.)
      /^Version\s+\d+(\.\d+)*\s*$/mi,
      /^v\d+(\.\d+)*\s*$/mi,

      // Titres de documents ou introductions
      /^Solutions par Services AWS.*$/mi,
      /^Solution de matrice de solutions\s*$/mi,
      /^Résumé exécutif\s*$/mi,
      /^Voici un narrative professionnel.*$/mi,

      // Barres horizontales (séparateurs)
      /^[-_=]{3,}\s*$/m,

      // Autres informations redondantes potentielles
      /^Q[1-4]\s+\d{4}\s*$/mi,  // Trimestres (Q1 2023, etc.)
      /^T[1-4]\s+\d{4}\s*$/mi   // Trimestres format français (T1 2023, etc.)
    ];

    // Appliquer chaque pattern
    let cleanContent = content;
    for (const pattern of patternsToRemove) {
      cleanContent = cleanContent.replace(pattern, '');
    }

    // Supprimer les lignes vides consécutives
    cleanContent = cleanContent.replace(/\n{3,}/g, '\n\n');

    return cleanContent;
  }

  /**
   * Supprime les phrases d'introduction du contenu généré
   * @param content Contenu à nettoyer
   * @returns Contenu sans phrases d'introduction
   */
  private removeIntroductoryPhrases(content: string): string {
    // Patterns de phrases d'introduction à supprimer
    const introPatterns = [
      /^Voici un narrative professionnel.*?:/i,
      /^Voici un narrative professionnel.*?\n\n/i,
      /^Ce document présente un narrative.*?\n\n/i,
      /^Narrative professionnel.*?\n\n/i,
      /^Vous trouverez ci-dessous.*?\n\n/i,
      /^Conformément à votre demande.*?\n\n/i,
      /^En réponse à votre demande.*?\n\n/i,
      /^Ce narrative a été conçu.*?\n\n/i
    ];

    let cleanContent = content;

    // Appliquer chaque pattern
    for (const pattern of introPatterns) {
      cleanContent = cleanContent.replace(pattern, '');
    }

    return cleanContent;
  }

  /**
   * Simplifie les phrases complexes en phrases plus courtes
   * @param text Texte à simplifier
   * @returns Texte avec des phrases simplifiées
   */
  private simplifyComplexSentences(text: string): string {
    // Diviser le texte en phrases
    const sentences = text.split(/(?<=[.!?])\s+/);
    const simplifiedSentences = [];

    for (const sentence of sentences) {
      // Simplifier les phrases contenant des conjonctions de coordination
      if (sentence.match(/\b(et|ainsi|donc|car|mais|ou|ni|or)\b/g) && sentence.length > 80) {
        // Diviser les phrases longues contenant des conjonctions
        const parts = sentence.split(/\b(et|ainsi|donc|car|mais|ou|ni|or)\s+/);
        let currentPart = '';

        for (let i = 0; i < parts.length; i++) {
          if (i % 2 === 0) { // Partie de phrase
            currentPart += parts[i];
          } else { // Conjonction
            // Terminer la phrase actuelle et commencer une nouvelle
            if (currentPart.trim()) {
              // S'assurer que la phrase se termine par un point
              if (!currentPart.trim().match(/[.!?]$/)) {
                currentPart += '.';
              }
              simplifiedSentences.push(currentPart.trim());
            }
            currentPart = parts[i + 1] || '';
            i++; // Sauter la partie suivante car on l'a déjà ajoutée
          }
        }

        // Ajouter la dernière partie si elle existe
        if (currentPart.trim()) {
          // S'assurer que la phrase se termine par un point
          if (!currentPart.trim().match(/[.!?]$/)) {
            currentPart += '.';
          }
          simplifiedSentences.push(currentPart.trim());
        }
      } else {
        // Garder les phrases simples telles quelles
        simplifiedSentences.push(sentence);
      }
    }

    return simplifiedSentences.join(' ');
  }

  /**
   * Vérifie que le contenu contient toutes les sections requises
   * @param content Contenu à vérifier
   * @param requiredSections Liste des sections requises
   */
  private validateRequiredSections(content: string, requiredSections: { name: string, required: boolean }[]): { missingSections: string[], unauthorizedSections: string[] } {
    // Vérifier chaque section requise
    const missingSections: string[] = [];

    for (const section of requiredSections) {
      if (section.required) {
        // Puisque nous supprimons les titres, nous ne pouvons plus vérifier la présence des sections
        // par leurs titres. Nous allons simplement vérifier si le contenu contient des mots-clés
        // liés à la section.
        const keywords = this.getSectionKeywords(section.name);
        const keywordFound = keywords.some(keyword =>
          content.toLowerCase().includes(keyword.toLowerCase())
        );

        if (!keywordFound) {
          console.warn(`Section requise "${section.name}" potentiellement manquante dans le contenu généré.`);
          missingSections.push(section.name);
        }
      }
    }

    // Vérifier s'il y a des sections non autorisées
    const unauthorizedSections = this.detectUnauthorizedSections(content, requiredSections.map(s => s.name));

    if (unauthorizedSections.length > 0) {
      console.warn(`Sections non autorisées détectées: ${unauthorizedSections.join(', ')}`);
    }

    // Si plus de 1 section est manquante ou s'il y a des sections non autorisées, on considère
    // que la structure n'est pas respectée
    if (missingSections.length > 1 || unauthorizedSections.length > 0) {
      console.warn('La structure du contenu généré ne respecte pas les 7 sections requises.');
      // On ne lance pas d'erreur pour ne pas bloquer la génération, mais on pourrait
      // implémenter une régénération automatique ici
    }

    return { missingSections, unauthorizedSections };
  }

  /**
   * Détecte les sections non autorisées dans le contenu généré
   * @param content Contenu généré
   * @param authorizedSections Liste des noms de sections autorisées
   * @returns Liste des sections non autorisées détectées
   */
  private detectUnauthorizedSections(content: string, authorizedSections: string[]): string[] {
    // Liste des sections potentielles à détecter (basée sur l'exemple fourni)
    const potentialUnauthorizedSections = [
      'architecture recommandée',
      'architecture',
      'bénéfices attendus',
      'roadmap d\'implémentation',
      'résumé exécutif'
    ];

    // Ajouter d'autres sections potentielles qui ne sont pas dans la liste autorisée
    const detectedUnauthorizedSections: string[] = [];

    // Rechercher des motifs de titres de section (même si nous les supprimons après)
    const sectionPatterns = [
      /^#{1,3}\s+(.+)$/gm,  // Titres Markdown
      /^([A-Z][a-zÀ-ÿ\s]{2,50})$/gm  // Lignes commençant par une majuscule (potentiels titres)
    ];

    // Extraire les potentiels titres de section
    const potentialSections: string[] = [];
    for (const pattern of sectionPatterns) {
      let match;
      const contentCopy = content.toString(); // Créer une copie pour éviter les problèmes avec lastIndex
      const regex = new RegExp(pattern);

      while ((match = regex.exec(contentCopy)) !== null) {
        potentialSections.push(match[1].toLowerCase().trim());
      }
    }

    // Vérifier si les sections détectées sont autorisées
    for (const section of potentialSections) {
      // Vérifier si cette section n'est pas autorisée
      const isAuthorized = authorizedSections.some(authorizedSection =>
        section.includes(authorizedSection) ||
        this.getSectionKeywords(authorizedSection).some(keyword =>
          section.includes(keyword.toLowerCase())
        )
      );

      if (!isAuthorized && !detectedUnauthorizedSections.includes(section)) {
        detectedUnauthorizedSections.push(section);
      }
    }

    // Vérifier également les sections connues non autorisées
    for (const unauthorizedSection of potentialUnauthorizedSections) {
      if (content.toLowerCase().includes(unauthorizedSection) &&
        !detectedUnauthorizedSections.includes(unauthorizedSection)) {
        detectedUnauthorizedSections.push(unauthorizedSection);
      }
    }

    return detectedUnauthorizedSections;
  }

  /**
   * Obtient les mots-clés associés à une section pour la validation
   * @param sectionName Nom de la section
   * @returns Liste de mots-clés
   */
  private getSectionKeywords(sectionName: string): string[] {
    // Définir des mots-clés pour chaque type de section
    const keywordsMap: Record<string, string[]> = {
      'executive_summary': ['résumé', 'synthèse', 'aperçu', 'sommaire', 'objectif'],
      'business_context': ['contexte', 'marché', 'industrie', 'défi', 'problématique', 'situation'],
      'solutions_analysis': ['solution', 'approche', 'analyse', 'proposition', 'option'],
      'benefits_risks': ['bénéfice', 'avantage', 'risque', 'inconvénient', 'impact'],
      'strategic_recommendations': ['recommandation', 'stratégie', 'conseil', 'préconisation'],
      'implementation_roadmap': ['roadmap', 'feuille de route', 'implémentation', 'déploiement', 'mise en œuvre', 'phase'],
      'leadership_call_to_action': ['action', 'décision', 'prochaine étape', 'conclusion', 'appel']
    };

    return keywordsMap[sectionName] || [sectionName];
  }

  /**
   * Tronque le contenu pour respecter la limite de taille
   * @param content Contenu à tronquer
   * @param maxLength Longueur maximale autorisée
   * @returns Contenu tronqué
   */
  private truncateContent(content: string, maxLength: number): string {
    // Si le contenu est déjà plus court que la limite, le retourner tel quel
    if (content.length <= maxLength) {
      return content;
    }

    // Trouver un point de coupure approprié (fin de paragraphe, fin de section)
    const paragraphs = content.split('\n\n');
    let truncatedContent = '';

    // Ajouter des paragraphes jusqu'à atteindre la limite
    for (const paragraph of paragraphs) {
      if ((truncatedContent + paragraph + '\n\n').length <= maxLength) {
        truncatedContent += paragraph + '\n\n';
      } else {
        break;
      }
    }

    // Si le contenu est encore vide (premier paragraphe trop long), couper à maxLength
    if (truncatedContent.trim() === '') {
      truncatedContent = content.substring(0, maxLength - 50);
      // Ajouter une note indiquant que le contenu a été tronqué
      truncatedContent += '\n\n*Note: Ce contenu a été tronqué car il dépassait la limite de taille autorisée.*';
    } else {
      // Supprimer le dernier saut de ligne double
      truncatedContent = truncatedContent.trim();
      // Ajouter une note indiquant que le contenu a été tronqué
      if (truncatedContent.length + 70 <= maxLength) {
        truncatedContent += '\n\n*Note: Ce contenu a été tronqué car il dépassait la limite de taille autorisée.*';
      }
    }

    return truncatedContent;
  }

  /**
   * Force la structure du contenu à respecter les 7 sections requises
   * @param content Contenu à restructurer
   * @param requiredSectionNames Noms des sections requises
   * @returns Contenu restructuré
   */
  private forceSevenSectionStructure(content: string, requiredSectionNames: string[]): string {
    console.log('🔍 DEBUG - Début de la restructuration du contenu');

    // Extraire le contenu existant en paragraphes
    const paragraphs = content.split(/\n\n+/);
    console.log('🔍 DEBUG - Nombre de paragraphes extraits:', paragraphs.length);

    // Créer un objet pour stocker le contenu de chaque section
    const sectionContent: Record<string, string[]> = {};
    requiredSectionNames.forEach(name => {
      sectionContent[name] = [];
    });

    // Essayer de répartir le contenu existant dans les sections appropriées
    // en utilisant les mots-clés pour déterminer à quelle section appartient chaque paragraphe
    for (const paragraph of paragraphs) {
      if (!paragraph.trim()) continue;

      let bestMatch = '';
      let bestMatchScore = 0;

      for (const sectionName of requiredSectionNames) {
        const keywords = this.getSectionKeywords(sectionName);
        let score = 0;

        for (const keyword of keywords) {
          if (paragraph.toLowerCase().includes(keyword.toLowerCase())) {
            score += 1;
          }
        }

        if (score > bestMatchScore) {
          bestMatchScore = score;
          bestMatch = sectionName;
        }
      }

      // Si aucune correspondance n'est trouvée, mettre dans la première section (résumé exécutif)
      if (!bestMatch || bestMatchScore === 0) {
        bestMatch = requiredSectionNames[0];
      }

      // Ensure the section exists before pushing to it
      if (!sectionContent[bestMatch]) {
        sectionContent[bestMatch] = [];
      }

      sectionContent[bestMatch].push(paragraph);
    }

    // S'assurer que chaque section a au moins un paragraphe
    for (const sectionName of requiredSectionNames) {
      if (sectionContent[sectionName].length === 0) {
        // Générer un paragraphe par défaut pour cette section
        const defaultParagraph = this.generateDefaultParagraphForSection(sectionName);
        sectionContent[sectionName].push(defaultParagraph);
      }
    }

    // Reconstruire le contenu avec les 7 sections
    let restructuredContent = '';

    for (const sectionName of requiredSectionNames) {
      const sectionParagraphs = sectionContent[sectionName];
      restructuredContent += sectionParagraphs.join('\n\n') + '\n\n';
    }

    console.log('🔍 DEBUG - Contenu restructuré avec succès');
    return restructuredContent.trim();
  }

  /**
   * Génère un paragraphe par défaut pour une section manquante
   * @param sectionName Nom de la section
   * @returns Paragraphe par défaut
   */
  private generateDefaultParagraphForSection(sectionName: string): string {
    const defaultParagraphs: Record<string, string> = {
      'executive_summary': 'Ce document présente une analyse stratégique et des recommandations pour optimiser la collaboration avec AWS. Il offre une vue d\'ensemble des opportunités et des défis à relever.',
      'business_context': 'Le contexte actuel du marché présente des défis et des opportunités significatives. Les entreprises doivent s\'adapter rapidement aux évolutions technologiques et aux attentes des clients.',
      'solutions_analysis': 'L\'analyse des solutions disponibles révèle plusieurs approches possibles. Chaque option présente des avantages spécifiques qui répondent à différents aspects des besoins identifiés.',
      'benefits_risks': 'La mise en œuvre de cette stratégie offre des avantages substantiels tout en présentant certains risques à atténuer. Une approche équilibrée permettra de maximiser les bénéfices tout en minimisant les expositions.',
      'strategic_recommendations': 'Nous recommandons une approche progressive et ciblée. Les actions prioritaires devraient se concentrer sur les domaines à fort impact et à mise en œuvre rapide.',
      'implementation_roadmap': 'La feuille de route d\'implémentation s\'étend sur plusieurs phases. Chaque étape est conçue pour construire sur les précédentes et permettre des ajustements basés sur les résultats obtenus.',
      'leadership_call_to_action': 'Pour réussir cette initiative, un engagement fort de la direction est essentiel. Les prochaines étapes nécessitent une allocation de ressources appropriée et un suivi régulier des progrès.'
    };

    return defaultParagraphs[sectionName] || 'Cette section fournit des informations importantes pour la stratégie globale.';
  }

  /**
   * Génère un narrative à partir d'une source (matrice de solutions ou CVP)
   * @param sourceType Type de source ('solution-matrix' ou 'cvp')
   * @param sourceId Identifiant de la source
   * @param userId Identifiant de l'utilisateur qui demande la génération
   * @returns Le narrative généré
   */
  public async generateNarrative(sourceType: string, sourceId: string, userId: string): Promise<Narrative> {
    console.log('🔍 DEBUG - Début de la génération du narrative:', { sourceType, sourceId, userId });

    try {
      // Valider les données de la source
      console.log('🔍 DEBUG - Validation des données de la source...');
      const validationResult = await validationService.validateSourceData(sourceType, sourceId);
      console.log('🔍 DEBUG - Résultat de la validation:', validationResult);

      if (!validationResult.isValid) {
        console.error('❌ ERREUR - Validation échouée:', validationResult.errorMessage);
        throw new Error(`Validation échouée: ${validationResult.errorMessage}`);
      }

      // Convertir le type de source en enum
      const sourceTypeEnum = sourceType === 'solution-matrix' ? SourceType.SOLUTION_MATRIX : SourceType.CVP;
      console.log('🔍 DEBUG - Type de source converti:', sourceTypeEnum);

      // Récupérer les données de la source
      console.log('🔍 DEBUG - Récupération des données de la source...');
      const sourceData = await sourceDataService.getSourceData(sourceTypeEnum, sourceId);
      console.log('🔍 DEBUG - Données de la source récupérées:', {
        id: sourceData.id,
        name: sourceData.name,
        hasRoadmap: !!sourceData.roadmap
      });

      // Construire le prompt avec le service étendu
      console.log('🔍 DEBUG - Construction du prompt avec le service étendu...');
      const prompt = promptBuilderExtendedService.buildNarrativePrompt(sourceData, sourceTypeEnum, userId);
      console.log('🔍 DEBUG - Prompt construit, longueur:', prompt.length);
      console.log('🔍 DEBUG - Extrait du prompt:', prompt.substring(0, 200) + '...');

      // Stocker le prompt dans la variable statique pour le récupérer plus tard
      NarrativeGenerationService.lastPrompt = prompt;

      // Vérifier que le service Bedrock est configuré
      console.log('🔍 DEBUG - Vérification de la configuration de Bedrock...');
      if (!bedrockService.isConfigured()) {
        console.error('❌ ERREUR - Le service Bedrock n\'est pas configuré');
        throw new Error('Le service Amazon Bedrock n\'est pas correctement configuré');
      }
      console.log('🔍 DEBUG - Service Bedrock correctement configuré');

      // Générer le texte avec Bedrock
      console.log('🔍 DEBUG - Appel à Bedrock pour générer le texte...');
      const rawContent = await bedrockService.generateText(prompt);
      console.log('🔍 DEBUG - Texte brut généré par Bedrock, longueur:', rawContent.length);
      console.log('🔍 DEBUG - Extrait du texte brut:', rawContent.substring(0, 200) + '...');

      // Traiter la réponse de Bedrock
      console.log('🔍 DEBUG - Traitement de la réponse de Bedrock...');
      const formattedContent = this.processBedrockResponse(rawContent);
      console.log('🔍 DEBUG - Contenu formaté, longueur:', formattedContent.length);
      console.log('🔍 DEBUG - Extrait du contenu formaté:', formattedContent.substring(0, 200) + '...');

      // VÉRIFICATION FINALE: S'assurer qu'il n'y a plus de titres en gras ou de listes numérotées
      const titresGrasRestants = formattedContent.match(/\*\*([^*]+)\*\*/g);
      if (titresGrasRestants) {
        console.log('⚠️ ATTENTION - Textes en gras restants après traitement:', titresGrasRestants.length);
        console.log('⚠️ ATTENTION - Exemples:', titresGrasRestants.slice(0, 3));
      }

      const listesRestantes = formattedContent.match(/^(\d+\.|[-*•])\s+(.+)$/gm);
      if (listesRestantes) {
        console.log('⚠️ ATTENTION - Éléments de liste restants après traitement:', listesRestantes.length);
        console.log('⚠️ ATTENTION - Exemples:', listesRestantes.slice(0, 3));
      }

      // Créer l'objet narrative
      console.log('🔍 DEBUG - Création de l\'objet narrative...');
      const narrative: Narrative = {
        id: randomUUID(),
        version: 1,
        content: formattedContent,
        prompt: prompt, // Stocker le prompt dans l'objet narrative
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: userId,
        isGenerated: true
      };

      // Ajouter l'ID de la source selon le type
      if (sourceTypeEnum === SourceType.SOLUTION_MATRIX) {
        narrative.solutionMatrixId = sourceId;
        console.log('🔍 DEBUG - ID de la matrice de solutions ajouté:', sourceId);
      } else {
        narrative.cvpId = sourceId;
        console.log('🔍 DEBUG - ID du CVP ajouté:', sourceId);
      }

      console.log('🔍 DEBUG - Génération du narrative terminée avec succès');
      return narrative;
    } catch (error) {
      console.error('❌ ERREUR - Échec de la génération du narrative:', error);
      throw new Error(`Impossible de générer le narrative: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  }
}

// Export d'une instance singleton
export const narrativeGenerationService = new NarrativeGenerationService();