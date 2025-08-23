import { SourceType } from '../../types/narrative.types';
import { BaseNarrativeGenerator, SourceData } from './base-narrative-generator';

/**
 * Générateur spécialisé pour les narratives Solution Matrix
 */
export class SolutionMatrixGenerator extends BaseNarrativeGenerator {
  constructor() {
    super(SourceType.SOLUTION_MATRIX);
  }

  /**
   * Construit le prompt spécialisé Solution Matrix (utilise le même que Business Plan)
   */
  protected buildPrompt(
    sourceData: SourceData, 
    extractedData: string, 
    swotData: string | null, 
    userName: string
  ): string {
    // Pour l'instant, Solution Matrix utilise le même prompt que Business Plan
    // Cela peut être spécialisé plus tard si nécessaire
    const prompt = 'TACHE: Rediger un business plan AWS Partnership (3500 caracteres max)\n\n' +
      'CONTEXTE:\n' +
      '- Role: Alliance Lead AWS\n' +
      '- Audience: Executifs partenaire + Leadership AWS\n' +
      '- Periode: Decembre 2023 - Aout 2027\n' +
      '- Focus: Cloud Migration (maturite 3/5)\n\n' +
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
      'IMPORTANT:\n' +
      '- Commencer directement par le contenu, sans introduction ni titre\n' +
      '- Chaque paragraphe doit commencer directement par son contenu substantiel\n' +
      '- Flux narratif continu comme une dissertation\n' +
      (swotData ? '- Integrer naturellement les insights SWOT sans mentionner explicitement "analyse SWOT"' : '');

    return prompt;
  }

  /**
   * Extrait les données spécifiques Solution Matrix
   */
  protected extractSourceData(sourceData: SourceData): string {
    let dataText = '';
    
    // Informations de base
    dataText += 'Source: ' + sourceData.name + '\n';
    if (sourceData.description) {
      dataText += 'Description: ' + sourceData.description + '\n';
    }
    
    // Données spécifiques Solution Matrix
    const matrixData = sourceData.data;
    
    if (matrixData.verticalHeaders && matrixData.horizontalHeaders) {
      dataText += '\nSecteurs clients (defis business): ' + matrixData.verticalHeaders.join(', ') + '\n';
      dataText += 'Gammes de services (solutions AWS): ' + matrixData.horizontalHeaders.join(', ') + '\n';
      
      // Extraire les contenus des cellules les plus pertinents
      const cells = matrixData.cells || {};
      const cellContents = Object.values(cells)
        .filter((content: any) => content && typeof content === 'string' && content.length > 10)
        .slice(0, 5); // Limiter à 5 contenus les plus pertinents
      
      if (cellContents.length > 0) {
        dataText += '\nAnalyses cles (intersections prioritaires):\n' + cellContents.join('\n') + '\n';
      }
    }
    
    // Ajouter les données de roadmap
    dataText += this.extractRoadmapData(sourceData);
    
    return dataText;
  }
}