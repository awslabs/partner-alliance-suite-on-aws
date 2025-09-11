import { SourceType } from '../../types/narrative.types';
import { BaseNarrativeGenerator, SourceData } from './base-narrative-generator';

/**
 * Générateur spécialisé pour les narratives CVP
 */
export class CVPGenerator extends BaseNarrativeGenerator {
  constructor() {
    super(SourceType.CVP);
  }

  /**
   * Construit le prompt spécialisé CVP
   */
  protected buildPrompt(
    sourceData: SourceData, 
    extractedData: string, 
    swotData: string | null, 
    userName: string
  ): string {
    
    // Extraire le nom de l'offre pour le titre
    const offeringName = sourceData.packagedOffering?.name || sourceData.name || 'Offre';
    
    // Enrichir le contexte de base avec les informations d'entreprise
    let baseContext = '- Role: Alliance Lead AWS\n' +
      '- Audience: Direction entreprise partenaire d\'AWS + Leadership AWS\n' +
      '- Objectif: Convaincre d\'investir sur une mise en marche specifique + demander support AWS\n' +
      '- Periode: Engagement 3 ans (cristallisation problematique/solution)\n' +
      '- Focus: Working Backwards Analysis → GTM Investment Decision\n';

    const enrichedContext = sourceData.enterpriseContext ? 
      this.enrichContextWithEnterprise(baseContext, sourceData.enterpriseContext) : baseContext;

    // Générer les instructions spécifiques pour l'entreprise
    const enterpriseInstructions = sourceData.enterpriseContext ? 
      this.buildEnterpriseInstructions(sourceData.enterpriseContext) : '';
    
    const prompt = 'TACHE: Rediger un narrative CVP pour convaincre la direction partenaire d\'investir sur un Go-To-Market (3500 caracteres max)\n\n' +
      '🚨 INSTRUCTIONS CRITIQUES:\n' +
      '❌ INTERDICTION ABSOLUE: Ne JAMAIS ecrire de titre ou en-tete dans le document\n' +
      '❌ INTERDICTION ABSOLUE: Ne JAMAIS ecrire "Business plan" NULLE PART dans le document\n' +
      '❌ INTERDICTION ABSOLUE: Ne JAMAIS ecrire de dates comme "aout 2025", "2025-2027" NULLE PART\n' +
      '❌ INTERDICTION ABSOLUE: Ne JAMAIS commencer par "Business plan" ou toute variation\n' +
      '✅ COMMENCER DIRECTEMENT par l\'analyse du marche sans titre ni introduction\n\n' +
      'CONTEXTE:\n' +
      enrichedContext + '\n' +
      'DONNEES CVP WORKING BACKWARDS:\n' +
      extractedData + '\n\n' +
      (swotData ? 
        'ANALYSE SWOT INTEGREE:\n' + swotData + '\n' +
        'INSTRUCTIONS SPECIALES SWOT:\n' +
        '- Integrer l\'analyse SWOT dans la justification d\'investissement GTM\n' +
        '- Utiliser les forces pour demontrer la capacite d\'execution\n' +
        '- Adresser les faiblesses avec des plans de mitigation concrets\n' +
        '- Exploiter les opportunites pour quantifier le potentiel marche\n' +
        '- Gerer les risques avec des strategies d\'attenuation\n\n'
        : ''
      ) +
      'FORMAT: 7 paragraphes fluides couvrant (SANS TITRES DE SECTIONS):\n' +
      '1. COMMENCER PAR: "Le marche de [secteur] connait..." ou "L\'analyse du marche revele..." - Problematique marche et personas cibles identifies via Working Backwards (ne pas ecrire ce titre)\n' +
      '2. Challenges specifiques des personas et leur impact business quantifie (ne pas ecrire ce titre)\n' +
      '3. Solution proposee et differenciation concurrentielle unique (ne pas ecrire ce titre)\n' +
      '4. Positionnement unique et "grande idee" de l\'offre (pourquoi maintenant) (ne pas ecrire ce titre)\n' +
      '5. Benefices business quantifies, ROI attendu et metriques de succes (ne pas ecrire ce titre)\n' +
      '6. Recommandations pour accelerer les ventes, plan GTM et support AWS requis (ne pas ecrire ce titre)\n' +
      '7. Appel a l\'investissement, engagement 3 ans et prochaines etapes (ne pas ecrire ce titre)\n\n' +
      'STYLE:\n' +
      '- Francais professionnel, ton decisionnel et convaincant\n' +
      '- Phrases courtes (15-20 mots)\n' +
      '- INTERDICTION ABSOLUE: pas de titres, sous-titres, listes, gras, formatage\n' +
      '- INTERDICTION ABSOLUE: ne pas ecrire "Problematique marche", "Challenges specifiques", etc.\n' +
      '- Ton: conviction, donnees factuelles, oriente ROI et investissement\n' +
      '- Style dissertation: flux narratif continu oriente decision d\'investissement\n' +
      '- Vocabulaire GTM: "investissement", "mise en marche", "acceleration ventes", "positionnement", "support AWS"\n\n' +
      '🚨 INTERDICTIONS CRITIQUES - RESPECTER ABSOLUMENT:\n' +
      '❌ Ne JAMAIS ecrire "Business plan" NULLE PART dans le document\n' +
      '❌ Ne JAMAIS ecrire "aout 2025", "2025-2027" ou toute date NULLE PART\n' +
      '❌ Ne JAMAIS commencer par "Business plan" ou toute variation\n' +
      '❌ Ne JAMAIS ecrire "Problematique marche et personas cibles"\n' +
      '❌ Ne JAMAIS ecrire "Challenges specifiques des personas"\n' +
      '❌ Ne JAMAIS ecrire "Solution proposee et differenciation"\n' +
      '❌ Ne JAMAIS ecrire "Positionnement unique"\n' +
      '❌ Ne JAMAIS ecrire "Benefices business quantifies"\n' +
      '❌ Ne JAMAIS ecrire "Recommandations pour accelerer"\n' +
      '❌ Ne JAMAIS ecrire "Appel a l\'investissement"\n' +
      '❌ Ne JAMAIS utiliser de titres, sous-titres, ou marqueurs de section\n\n' +
      'IMPORTANT:\n' +
      '- COMMENCER DIRECTEMENT par l\'analyse marche issue du Working Backwards\n' +
      '- NE JAMAIS ecrire de titre, en-tete ou introduction\n' +
      '- NE JAMAIS commencer par "Business plan" ou toute variation\n' +
      '- NE JAMAIS ecrire de date ou periode en debut de texte\n' +
      '- Commencer immediatement par "Le marche de [secteur]..." ou "L\'analyse du marche..."\n' +
      '- Chaque paragraphe doit justifier l\'investissement GTM avec des donnees concretes\n' +
      '- Cristalliser la problematique pour engagement 3 ans\n' +
      '- Integrer naturellement les insights Working Backwards sans mentionner explicitement "Working Backwards"\n' +
      '- Demontrer pourquoi cette offre merite un investissement maintenant\n' +
      enterpriseInstructions +
      '- Le narrative doit refléter la perspective et les besoins spécifiques de l\'entreprise partenaire\n' +
      '- Utiliser un langage adapté au secteur d\'activité et à la taille de l\'entreprise\n' +
      (sourceData.enterpriseContext ? 
        '- CRITIQUE: Utiliser UNIQUEMENT "' + sourceData.enterpriseContext.name + '" - JAMAIS "notre entreprise", "nous", "notre"\n' +
        '- STYLE: Parler de "' + sourceData.enterpriseContext.name + '" à la troisième personne comme d\'un partenaire externe'
        : '');

    
    return prompt;
  }



  /**
   * Extrait les données spécifiques CVP
   */
  protected extractSourceData(sourceData: SourceData): string {
    let dataText = '';
    
    // Informations de base CVP
    dataText += 'CVP: ' + sourceData.name + '\n';
    if (sourceData.description) {
      dataText += 'Description: ' + sourceData.description + '\n';
    }
    
    const cvpData = sourceData.data;
    
    // Working Backwards Analysis - Structure spécialisée pour CVP
    if (cvpData.workingBackwards) {
      const wb = cvpData.workingBackwards;
      dataText += '\nANALYSE WORKING BACKWARDS:\n';
      
      // Extraire toutes les questions/réponses Working Backwards
      if (wb.questions && Array.isArray(wb.questions)) {
        wb.questions.forEach((question: any, index: number) => {
          if (question.question && question.postIts && question.postIts.length > 0) {
            dataText += '\nQuestion ' + (index + 1) + ': ' + question.question + '\n';
            question.postIts.forEach((postIt: any) => {
              if (postIt.content && postIt.content.trim()) {
                dataText += '- ' + postIt.content.trim() + '\n';
              }
            });
          }
        });
      }
      
      // Fallback pour ancienne structure
      if (wb.customerProblems) {
        dataText += '\nPersonas et Problematiques:\n' + wb.customerProblems + '\n';
      }
      if (wb.businessChallenges) {
        dataText += '\nChallenges Business:\n' + wb.businessChallenges + '\n';
      }
      if (wb.solution) {
        dataText += '\nSolution Proposee:\n' + wb.solution + '\n';
      }
      if (wb.uniqueValue) {
        dataText += '\nPositionnement Unique:\n' + wb.uniqueValue + '\n';
      }
    }
    
    // Données de l'offre packagée associée (crucial pour CVP)
    if (sourceData.packagedOffering) {
      const offering = sourceData.packagedOffering;
      dataText += '\nOFFRE PACKAGEE ASSOCIEE:\n';
      dataText += 'Nom: ' + offering.name + '\n';
      if (offering.description) {
        dataText += 'Description: ' + offering.description + '\n';
      }
      if (offering.targetMarket) {
        dataText += 'Marche Cible: ' + offering.targetMarket + '\n';
      }
      if (offering.valueProposition) {
        dataText += 'Proposition de Valeur: ' + offering.valueProposition + '\n';
      }
    }
    
    // Roadmap GTM (focus sur l'exécution)
    if (sourceData.roadmap) {
      const roadmap = sourceData.roadmap;
      
      if (roadmap.workstreams && roadmap.workstreams.length > 0) {
        dataText += '\nPLAN D\'EXECUTION GTM:\n';
        roadmap.workstreams.forEach((ws: any) => {
          dataText += 'Workstream: ' + ws.name + '\n';
          if (ws.description) {
            dataText += '  Objectif: ' + ws.description + '\n';
          }
          
          if (ws.activities && ws.activities.length > 0) {
            dataText += '  Activites cles:\n';
            ws.activities.forEach((act: any) => {
              const timeline = act.startDate && act.endDate ? ' (' + act.startDate + ' - ' + act.endDate + ')' : '';
              dataText += '    - ' + act.name + timeline + '\n';
              if (act.description) {
                dataText += '      ' + act.description + '\n';
              }
            });
          }
        });
      }
      
      if (roadmap.milestones && roadmap.milestones.length > 0) {
        dataText += '\nJALONS CRITIQUES GTM:\n';
        roadmap.milestones.forEach((ms: any) => {
          const date = ms.targetDate || 'Date a definir';
          dataText += '- ' + ms.name + ' (' + date + ')\n';
          if (ms.description) {
            dataText += '  Impact: ' + ms.description + '\n';
          }
        });
      }
    }
    
    return dataText;
  }
}