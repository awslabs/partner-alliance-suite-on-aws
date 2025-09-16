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
    userName: string,
    language: string = 'fr'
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
      this.buildEnterpriseInstructions(sourceData.enterpriseContext, language) : '';
    
    // Get language-specific prompt template
    const promptTemplate = this.getCVPPromptTemplate(language);
    
    const prompt = promptTemplate.replace('{enrichedContext}', enrichedContext)
      .replace('{extractedData}', extractedData)
      .replace('{swotData}', swotData || '')
      .replace('{swotInstructions}', swotData ? this.getSwotInstructions(language) : '')
      .replace('{enterpriseInstructions}', enterpriseInstructions)
      .replace('{enterpriseName}', sourceData.enterpriseContext?.name || '');
    
    return prompt;
  }

  /**
   * Obtient le template de prompt CVP dans la langue spécifiée
   */
  private getCVPPromptTemplate(language: string): string {
    if (language === 'en') {
      return this.getEnglishCVPPrompt();
    }
    return this.getFrenchCVPPrompt();
  }

  /**
   * Template de prompt CVP en français
   */
  private getFrenchCVPPrompt(): string {
    return 'TACHE: Rediger un narrative CVP pour convaincre la direction partenaire d\'investir sur un Go-To-Market (3500 caracteres max)\n\n' +
      '🚨 INSTRUCTIONS CRITIQUES:\n' +
      '❌ INTERDICTION ABSOLUE: Ne JAMAIS ecrire de titre ou en-tete dans le document\n' +
      '❌ INTERDICTION ABSOLUE: Ne JAMAIS ecrire "Business plan" NULLE PART dans le document\n' +
      '❌ INTERDICTION ABSOLUE: Ne JAMAIS ecrire de dates comme "aout 2025", "2025-2027" NULLE PART\n' +
      '❌ INTERDICTION ABSOLUE: Ne JAMAIS commencer par "Business plan" ou toute variation\n' +
      '✅ COMMENCER DIRECTEMENT par l\'analyse du marche sans titre ni introduction\n\n' +
      'CONTEXTE:\n' +
      '{enrichedContext}\n' +
      'DONNEES CVP WORKING BACKWARDS:\n' +
      '{extractedData}\n\n' +
      '{swotInstructions}' +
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
      '{enterpriseInstructions}' +
      '- Le narrative doit refléter la perspective et les besoins spécifiques de l\'entreprise partenaire\n' +
      '- Utiliser un langage adapté au secteur d\'activité et à la taille de l\'entreprise\n' +
      '- CRITIQUE: Utiliser UNIQUEMENT "{enterpriseName}" - JAMAIS "notre entreprise", "nous", "notre"\n' +
      '- STYLE: Parler de "{enterpriseName}" à la troisième personne comme d\'un partenaire externe';
  }

  /**
   * Template de prompt CVP en anglais
   */
  private getEnglishCVPPrompt(): string {
    return 'TASK: Write a CVP narrative to convince partner leadership to invest in a Go-To-Market strategy (3500 characters max)\n\n' +
      '🚨 CRITICAL INSTRUCTIONS:\n' +
      '❌ ABSOLUTE PROHIBITION: NEVER write any title or header in the document\n' +
      '❌ ABSOLUTE PROHIBITION: NEVER write "Business plan" ANYWHERE in the document\n' +
      '❌ ABSOLUTE PROHIBITION: NEVER write dates like "August 2025", "2025-2027" ANYWHERE\n' +
      '❌ ABSOLUTE PROHIBITION: NEVER start with "Business plan" or any variation\n' +
      '✅ START DIRECTLY with market analysis without title or introduction\n\n' +
      'CONTEXT:\n' +
      '{enrichedContext}\n' +
      'CVP WORKING BACKWARDS DATA:\n' +
      '{extractedData}\n\n' +
      '{swotInstructions}' +
      'FORMAT: 7 fluid paragraphs covering (WITHOUT SECTION TITLES):\n' +
      '1. START WITH: "The [sector] market is experiencing..." or "Market analysis reveals..." - Market issues and target personas identified via Working Backwards (do not write this title)\n' +
      '2. Specific persona challenges and their quantified business impact (do not write this title)\n' +
      '3. Proposed solution and unique competitive differentiation (do not write this title)\n' +
      '4. Unique positioning and "big idea" of the offering (why now) (do not write this title)\n' +
      '5. Quantified business benefits, expected ROI and success metrics (do not write this title)\n' +
      '6. Recommendations to accelerate sales, GTM plan and required AWS support (do not write this title)\n' +
      '7. Investment call, 3-year commitment and next steps (do not write this title)\n\n' +
      'STYLE:\n' +
      '- Professional English, decisive and convincing tone\n' +
      '- Short sentences (15-20 words)\n' +
      '- ABSOLUTE PROHIBITION: no titles, subtitles, lists, bold, formatting\n' +
      '- ABSOLUTE PROHIBITION: do not write "Market issues", "Specific challenges", etc.\n' +
      '- Tone: conviction, factual data, ROI and investment oriented\n' +
      '- Essay style: continuous narrative flow oriented towards investment decision\n' +
      '- GTM vocabulary: "investment", "go-to-market", "sales acceleration", "positioning", "AWS support"\n\n' +
      '🚨 CRITICAL PROHIBITIONS - ABSOLUTELY RESPECT:\n' +
      '❌ NEVER write "Business plan" ANYWHERE in the document\n' +
      '❌ NEVER write "August 2025", "2025-2027" or any date ANYWHERE\n' +
      '❌ NEVER start with "Business plan" or any variation\n' +
      '❌ NEVER write "Market issues and target personas"\n' +
      '❌ NEVER write "Specific persona challenges"\n' +
      '❌ NEVER write "Proposed solution and differentiation"\n' +
      '❌ NEVER write "Unique positioning"\n' +
      '❌ NEVER write "Quantified business benefits"\n' +
      '❌ NEVER write "Recommendations to accelerate"\n' +
      '❌ NEVER write "Investment call"\n' +
      '❌ NEVER use titles, subtitles, or section markers\n\n' +
      'IMPORTANT:\n' +
      '- START DIRECTLY with market analysis from Working Backwards\n' +
      '- NEVER write any title, header or introduction\n' +
      '- NEVER start with "Business plan" or any variation\n' +
      '- NEVER write any date or period at the beginning of text\n' +
      '- Start immediately with "The [sector] market..." or "Market analysis..."\n' +
      '- Each paragraph must justify GTM investment with concrete data\n' +
      '- Crystallize the issue for 3-year commitment\n' +
      '- Naturally integrate Working Backwards insights without explicitly mentioning "Working Backwards"\n' +
      '- Demonstrate why this offering deserves investment now\n' +
      '{enterpriseInstructions}' +
      '- The narrative must reflect the specific perspective and needs of the partner enterprise\n' +
      '- Use language adapted to the industry sector and company size\n' +
      '- CRITICAL: Use ONLY "{enterpriseName}" - NEVER "our company", "we", "our"\n' +
      '- STYLE: Speak of "{enterpriseName}" in third person as an external partner';
  }

  /**
   * Obtient les instructions SWOT dans la langue spécifiée
   */
  private getSwotInstructions(language: string): string {
    if (language === 'en') {
      return 'INTEGRATED SWOT ANALYSIS:\n{swotData}\n' +
        'SPECIAL SWOT INSTRUCTIONS:\n' +
        '- Integrate SWOT analysis into GTM investment justification\n' +
        '- Use strengths to demonstrate execution capability\n' +
        '- Address weaknesses with concrete mitigation plans\n' +
        '- Exploit opportunities to quantify market potential\n' +
        '- Manage threats with mitigation strategies\n\n';
    }
    
    return 'ANALYSE SWOT INTEGREE:\n{swotData}\n' +
      'INSTRUCTIONS SPECIALES SWOT:\n' +
      '- Integrer l\'analyse SWOT dans la justification d\'investissement GTM\n' +
      '- Utiliser les forces pour demontrer la capacite d\'execution\n' +
      '- Adresser les faiblesses avec des plans de mitigation concrets\n' +
      '- Exploiter les opportunites pour quantifier le potentiel marche\n' +
      '- Gerer les risques avec des strategies d\'attenuation\n\n';
  }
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