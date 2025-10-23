import { SourceType } from '../../types/narrative.types';
import { BaseNarrativeGenerator, SourceData } from './base-narrative-generator';

/**
 * Générateur spécialisé pour les narratives Business Plan
 */
export class BusinessPlanGenerator extends BaseNarrativeGenerator {
  constructor() {
    super(SourceType.BUSINESS_PLAN);
  }

  /**
   * Construit le prompt spécialisé Business Plan
   */
  protected buildPrompt(
    sourceData: SourceData, 
    extractedData: string, 
    swotData: string | null, 
    userName: string,
    language: string = 'fr'
  ): string {
    // Générer les instructions spécifiques pour l'entreprise dans la langue appropriée
    const enterpriseInstructions = sourceData.enterpriseContext ? 
      this.buildEnterpriseInstructions(sourceData.enterpriseContext, language) : '';

    if (language === 'en') {
      return this.buildEnglishPrompt(sourceData, extractedData, swotData, userName, enterpriseInstructions);
    }
    
    return this.buildFrenchPrompt(sourceData, extractedData, swotData, userName, enterpriseInstructions);
  }

  /**
   * Construit le prompt en français
   */
  private buildFrenchPrompt(
    sourceData: SourceData, 
    extractedData: string, 
    swotData: string | null, 
    userName: string,
    enterpriseInstructions: string
  ): string {
    // Enrichir le contexte de base avec les informations d'entreprise
    let baseContext = '- Role: Alliance Lead AWS\n' +
      '- Audience: Executifs partenaire + Leadership AWS\n' +
      '- Periode: Decembre 2023 - Aout 2027\n' +
      '- Focus: Cloud Migration (maturite 3/5)\n';

    const enrichedContext = sourceData.enterpriseContext ? 
      this.enrichContextWithEnterprise(baseContext, sourceData.enterpriseContext) : baseContext;

    const prompt = 'TACHE: Rediger un business plan AWS Partnership (3500 caracteres max)\n\n' +
      'CONTEXTE:\n' +
      enrichedContext + '\n' +
      'DONNEES:\n' +
      extractedData + '\n\n' +
      (swotData ? 
        'ANALYSE SWOT INTEGREE:\n' + swotData + '\n' +
        'INSTRUCTIONS SPECIALES SWOT:\n' +
        '- Integrer l\'analyse SWOT dans la structure du narrative\n' +
        '- Utiliser les plans d\'action SWOT pour enrichir les recommandations\n' +
        '- Distinguer clairement les facteurs internes (forces/faiblesses) des facteurs externes (opportunites/risques)\n' +
        '- Structurer les recommandations autour des plans d\'amplification et de mitigation\n' +
        '- Forces: Mettre en avant avec leurs plans d\'amplification\n' +
        '- Faiblesses: Adresser avec les plans de mitigation\n' +
        '- Opportunites: Exploiter avec les plans d\'acceleration\n' +
        '- Risques: Gerer avec les plans d\'adressage\n\n'
        : ''
      ) +
      'FORMAT: 7 paragraphes fluides couvrant (SANS TITRES DE SECTIONS):\n' +
      '1. Vision strategique du partenariat (ne pas ecrire ce titre)\n' +
      '2. Defis business actuels' + (swotData ? ' (integrer faiblesses et risques SWOT)' : '') + ' (ne pas ecrire ce titre)\n' +
      '3. Solutions AWS proposees' + (swotData ? ' (exploiter forces et opportunites SWOT)' : '') + ' (ne pas ecrire ce titre)\n' +
      '4. Benefices et risques' + (swotData ? ' (utiliser analyse SWOT complete)' : '') + ' (ne pas ecrire ce titre)\n' +
      '5. Recommandations' + (swotData ? ' (integrer plans d\'action SWOT)' : '') + ' (ne pas ecrire ce titre)\n' +
      '6. Roadmap (workstreams) (ne pas ecrire ce titre)\n' +
      '7. Appel a l\'action (ne pas ecrire ce titre)\n\n' +
      'STYLE:\n' +
      '- Francais professionnel\n' +
      '- Phrases courtes (15-20 mots)\n' +
      '- INTERDICTION ABSOLUE: pas de titres, sous-titres, listes, gras, formatage\n' +
      '- INTERDICTION ABSOLUE: ne pas ecrire "Vision strategique", "Defis business", etc.\n' +
      '- Ton: donnees factuelles, humble\n' +
      '- Style dissertation: flux narratif continu\n\n' +
      'INTERDICTIONS CRITIQUES:\n' +
      '- Ne JAMAIS ecrire "Vision strategique du partenariat"\n' +
      '- Ne JAMAIS ecrire "Defis business actuels"\n' +
      '- Ne JAMAIS ecrire "Solutions AWS proposees"\n' +
      '- Ne JAMAIS ecrire "Benefices et risques"\n' +
      '- Ne JAMAIS ecrire "Recommandations"\n' +
      '- Ne JAMAIS ecrire "Roadmap (workstreams)" ou "Roadmap"\n' +
      '- Ne JAMAIS ecrire "Appel a l\'action"\n' +
      '- Ne JAMAIS utiliser de titres, sous-titres, ou marqueurs de section\n' +
      '- Ne JAMAIS ecrire "SWOT", "Forces", "Faiblesses", "Opportunites", "Risques" comme titres\n\n' +
      enterpriseInstructions +
      'IMPORTANT:\n' +
      '- Commencer directement par le contenu, sans introduction ni titre\n' +
      '- Chaque paragraphe doit commencer directement par son contenu substantiel\n' +
      '- Flux narratif continu comme une dissertation\n' +
      (swotData ? '- Integrer naturellement les insights SWOT sans mentionner explicitement "analyse SWOT"\n' : '') +
      '- Le narrative doit refléter la perspective et les besoins spécifiques de l\'entreprise partenaire\n' +
      '- Utiliser un langage adapté au secteur d\'activité et à la taille de l\'entreprise\n' +
      (sourceData.enterpriseContext ? 
        '- CRITIQUE: Utiliser UNIQUEMENT "' + sourceData.enterpriseContext.name + '" - JAMAIS "notre entreprise", "nous", "notre"\n' +
        '- STYLE: Parler de "' + sourceData.enterpriseContext.name + '" à la troisième personne comme d\'un partenaire externe'
        : '');

    return prompt;
  }

  /**
   * Construit le prompt en anglais
   */
  private buildEnglishPrompt(
    sourceData: SourceData, 
    extractedData: string, 
    swotData: string | null, 
    userName: string,
    enterpriseInstructions: string
  ): string {
    // Base context in English
    let baseContext = '- Role: AWS Alliance Lead\n' +
      '- Audience: Partner Executives + AWS Leadership\n' +
      '- Period: December 2023 - August 2027\n' +
      '- Focus: Cloud Migration (maturity 3/5)\n';

    const enrichedContext = sourceData.enterpriseContext ? 
      this.enrichContextWithEnterprise(baseContext, sourceData.enterpriseContext) : baseContext;

    const prompt = 'TASK: Write an AWS Partnership business plan (3500 characters max)\n\n' +
      'CONTEXT:\n' +
      enrichedContext + '\n' +
      'DATA:\n' +
      extractedData + '\n\n' +
      (swotData ? 
        'INTEGRATED SWOT ANALYSIS:\n' + swotData + '\n' +
        'SPECIAL SWOT INSTRUCTIONS:\n' +
        '- Integrate SWOT analysis into the narrative structure\n' +
        '- Use SWOT action plans to enrich recommendations\n' +
        '- Clearly distinguish internal factors (strengths/weaknesses) from external factors (opportunities/threats)\n' +
        '- Structure recommendations around amplification and mitigation plans\n' +
        '- Strengths: Highlight with their amplification plans\n' +
        '- Weaknesses: Address with mitigation plans\n' +
        '- Opportunities: Exploit with acceleration plans\n' +
        '- Threats: Manage with addressing plans\n\n'
        : ''
      ) +
      'FORMAT: 7 fluid paragraphs covering (WITHOUT SECTION TITLES):\n' +
      '1. Strategic partnership vision (do not write this title)\n' +
      '2. Current business challenges' + (swotData ? ' (integrate SWOT weaknesses and threats)' : '') + ' (do not write this title)\n' +
      '3. Proposed AWS solutions' + (swotData ? ' (leverage SWOT strengths and opportunities)' : '') + ' (do not write this title)\n' +
      '4. Benefits and risks' + (swotData ? ' (use complete SWOT analysis)' : '') + ' (do not write this title)\n' +
      '5. Recommendations' + (swotData ? ' (integrate SWOT action plans)' : '') + ' (do not write this title)\n' +
      '6. Roadmap (workstreams) (do not write this title)\n' +
      '7. Call to action (do not write this title)\n\n' +
      'STYLE:\n' +
      '- Professional English\n' +
      '- Short sentences (15-20 words)\n' +
      '- ABSOLUTE PROHIBITION: no titles, subtitles, lists, bold, formatting\n' +
      '- ABSOLUTE PROHIBITION: do not write "Strategic vision", "Business challenges", etc.\n' +
      '- Tone: factual data, humble\n' +
      '- Style: continuous narrative flow\n\n' +
      'CRITICAL PROHIBITIONS:\n' +
      '- NEVER write "Strategic partnership vision"\n' +
      '- NEVER write "Current business challenges"\n' +
      '- NEVER write "Proposed AWS solutions"\n' +
      '- NEVER write "Benefits and risks"\n' +
      '- NEVER write "Recommendations"\n' +
      '- NEVER write "Roadmap (workstreams)" or "Roadmap"\n' +
      '- NEVER write "Call to action"\n' +
      '- NEVER use titles, subtitles, or section markers\n' +
      '- NEVER write "SWOT", "Strengths", "Weaknesses", "Opportunities", "Threats" as titles\n\n' +
      enterpriseInstructions +
      'IMPORTANT:\n' +
      '- Start directly with content, without introduction or title\n' +
      '- Each paragraph must begin directly with substantial content\n' +
      '- Continuous narrative flow like an essay\n' +
      (swotData ? '- Naturally integrate SWOT insights without explicitly mentioning "SWOT analysis"\n' : '') +
      '- The narrative must reflect the specific perspective and needs of the partner enterprise\n' +
      '- Use language adapted to the business sector and company size\n' +
      (sourceData.enterpriseContext ? 
        '- CRITICAL: Use ONLY "' + sourceData.enterpriseContext.name + '" - NEVER "our company", "we", "our"\n' +
        '- STYLE: Speak of "' + sourceData.enterpriseContext.name + '" in third person as an external partner'
        : '');

    return prompt;
  }

  /**
   * Extrait les données spécifiques Business Plan ou Solution Matrix
   */
  protected extractSourceData(sourceData: SourceData): string {
    let dataText = '';
    
    // Vérifier si sourceData est null ou undefined
    if (!sourceData) {
      return 'Source: Données non disponibles\n';
    }
    
    // Informations de base
    dataText += 'Source: ' + (sourceData.name || 'Non défini') + '\n';
    if (sourceData.description) {
      dataText += 'Description: ' + sourceData.description + '\n';
    }
    
    // Vérifier le type de données
    if (sourceData.data && 'verticalHeaders' in sourceData.data) {
      // Données Solution Matrix
      const matrixData = sourceData.data as any;
      dataText += '\nSecteurs clients (defis business): ' + (matrixData.verticalHeaders?.join(', ') || 'Non définis') + '\n';
      dataText += 'Gammes de services (solutions AWS): ' + (matrixData.horizontalHeaders?.join(', ') || 'Non définis') + '\n';
    } else {
      // Données Business Plan
      const businessPlanData = sourceData.data as any;
      dataText += '\nBusiness Plan: ' + (businessPlanData?.title || 'undefined') + '\n';
      dataText += 'Date: ' + (businessPlanData?.date || 'undefined') + '\n';
    }
    
    // Ajouter les données de roadmap
    dataText += this.extractRoadmapData(sourceData);
    
    return dataText;
  }
}