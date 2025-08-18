import { SourceData, SourceType, RoadmapData } from '../types/narrative.types';

/**
 * Service pour construire les prompts pour Amazon Bedrock - Version restaurée de la v1
 */
export class PromptBuilderExtendedService {
    /**
     * Construit un prompt complet pour la génération de narrative (version 1 restaurée)
     * @param sourceData Données de la source (business plan ou CVP)
     * @param sourceType Type de source
     * @param userName Nom de l'utilisateur connecté
     * @returns Prompt formaté pour Amazon Bedrock
     */
    public buildNarrativePrompt(sourceData: SourceData, sourceType: SourceType, userName: string = "Alliance Lead"): string {
        console.log('🔍 DEBUG - Début de la construction du prompt narratif (version 1 restaurée)');
        console.log('🔍 DEBUG - Type de source:', sourceType === SourceType.SOLUTION_MATRIX ? 'Business Plan' : 'CVP');
        console.log('🔍 DEBUG - Nom d\'utilisateur:', userName);

        try {
            // Extraire les dates de la roadmap
            console.log('🔍 DEBUG - Extraction des dates de la roadmap...');
            const roadmapStartDate = this.extractRoadmapStartDate(sourceData.roadmap);
            const roadmapEndDate = this.extractRoadmapEndDate(sourceData.roadmap);
            console.log('🔍 DEBUG - Dates de la roadmap:', roadmapStartDate, '-', roadmapEndDate);

            // Construire les différentes parties du prompt
            console.log('🔍 DEBUG - Construction de la persona...');
            const persona = this.buildPersonaIntroduction(sourceType);

            console.log('🔍 DEBUG - Construction des règles...');
            const rules = this.buildRules();

            console.log('🔍 DEBUG - Construction de la structure...');
            const structure = this.buildStructure();

            console.log('🔍 DEBUG - Construction des contraintes...');
            const constraints = this.buildConstraints();

            console.log('🔍 DEBUG - Construction des instructions de formatage strict...');
            const strictFormatting = this.buildStrictFormattingInstructions();

            console.log('🔍 DEBUG - Construction du contexte de la source...');
            const sourceContext = this.buildSourceContext(sourceData, sourceType);

            console.log('🔍 DEBUG - Construction du contexte de la roadmap...');
            const roadmapContext = this.buildRoadmapContext(sourceData.roadmap);

            console.log('🔍 DEBUG - Construction des instructions de génération...');
            const generationInstructions = this.buildGenerationInstructions();

            // Assembler le prompt complet
            console.log('🔍 DEBUG - Assemblage du prompt complet...');
            const prompt = `PERSONA ET CONTEXTE:
${persona}

${rules}

${structure}

${constraints}

${strictFormatting}

${sourceContext}

${roadmapContext}

${generationInstructions}

FORMAT DE SORTIE ATTENDU:
[Contenu du business plan structuré EXACTEMENT selon les 7 sections sans titres visibles définies (executive_summary, business_context, solutions_analysis, benefits_risks, strategic_recommendations, implementation_roadmap, leadership_call_to_action), uniquement des paragraphes fluides avec des phrases simples et courtes]

IMPORTANT: Le titre et l'auteur sont gérés automatiquement par l'interface. Commencer directement par le contenu de la première section.

IMPORTANT - FORMATAGE STRICT DU BUSINESS PLAN:
1. Police: Calibri 10pt pour tout le document
2. INTERDICTION ABSOLUE DE TITRES - Ne jamais utiliser # ## ### ou **Titre** ou tout autre formatage de titre
3. INTERDICTION ABSOLUE DE TEXTE EN GRAS - Ne jamais utiliser **texte** ou __texte__
4. INTERDICTION ABSOLUE DE LISTES - Ne jamais utiliser 1. 2. 3. ou - ou * ou •
5. STYLE DISSERTATION UNIQUEMENT - Flux narratif continu en paragraphes
6. NE PAS répéter les informations suivantes dans le contenu:
   - Le titre du business plan (déjà affiché automatiquement)
   - Les dates du business plan (déjà dans le titre)
   - Le nom de l'auteur (déjà affiché automatiquement)
   - Le nom de la matrice de solutions
   - Les titres "Résumé exécutif" ou autres marqueurs de section
   - Toute introduction comme "Voici un business plan..." ou "Ce document présente..."
7. Le document doit commencer directement par le contenu de la première section (executive_summary)
8. AUCUN FORMATAGE MARKDOWN - Texte brut en paragraphes uniquement
9. PHRASES COURTES - Maximum 15-20 mots par phrase
10. PERSPECTIVE ALLIANCE LEAD - Rédiger comme un Alliance Lead présentant un business plan aux exécutifs`;

            console.log('🔍 DEBUG - Prompt construit avec succès, longueur:', prompt.length);

            // Valider le prompt généré
            console.log('🔍 DEBUG - Validation du prompt généré...');
            const validation = this.validateGeneratedPrompt(prompt);
            if (!validation.isValid) {
                console.warn('⚠️ ATTENTION - Violations détectées dans le prompt généré:', validation.violations);
            } else {
                console.log('🔍 DEBUG - Prompt validé avec succès');
            }

            return prompt;
        } catch (error) {
            console.error('❌ ERREUR - Échec de la construction du prompt étendu:', error);
            throw new Error(`Impossible de construire le prompt étendu: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
        }
    }

    /**
     * Extrait la date de début de la roadmap (format complet)
     */
    private extractRoadmapStartDate(roadmap?: RoadmapData): string {
        if (!roadmap?.workstreams?.length) return new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

        const startDates = roadmap.workstreams
            .flatMap(ws => ws.activities || [])
            .map(act => act.startDate)
            .filter((date): date is string => !!date)
            .sort();

        if (startDates.length > 0) {
            return new Date(startDates[0]).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
        }
        return new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    }

    /**
     * Extrait la date de fin de la roadmap (format complet)
     */
    private extractRoadmapEndDate(roadmap?: RoadmapData): string {
        if (!roadmap?.milestones?.length) {
            const endDate = new Date();
            endDate.setFullYear(endDate.getFullYear() + 2);
            return endDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
        }

        const endDates = roadmap.milestones
            .map(ms => ms.targetDate)
            .filter((date): date is string => !!date)
            .sort()
            .reverse();

        if (endDates.length > 0) {
            return new Date(endDates[0]).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
        }

        const endDate = new Date();
        endDate.setFullYear(endDate.getFullYear() + 2);
        return endDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    }

    /**
     * Extrait l'année de début de la roadmap (pour compatibilité)
     */
    private extractRoadmapStartYear(roadmap?: RoadmapData): string {
        const startDate = this.extractRoadmapStartDate(roadmap);
        return startDate.split(' ').pop() || new Date().getFullYear().toString();
    }

    /**
     * Extrait l'année de fin de la roadmap (pour compatibilité)
     */
    private extractRoadmapEndYear(roadmap?: RoadmapData): string {
        const endDate = this.extractRoadmapEndDate(roadmap);
        return endDate.split(' ').pop() || (new Date().getFullYear() + 2).toString();
    }

    /**
     * Construit la persona et le contexte
     */
    private buildPersonaIntroduction(sourceType: SourceType): string {
        return `Vous êtes un Alliance Lead AWS expérimenté, spécialisé dans la création de business plans stratégiques pour les partenariats technologiques. Votre expertise couvre l'analyse des solutions cloud, l'évaluation des risques et bénéfices, et la présentation de recommandations stratégiques aux équipes de direction.

CONTEXTE DE MISSION:
Vous rédigez un business plan professionnel destiné aux exécutifs partenaires et au leadership AWS. Ce document doit démontrer la valeur stratégique du partenariat et présenter une feuille de route claire pour l'implémentation.`;
    }

    /**
     * Construit les règles à suivre
     */
    private buildRules(): string {
        return `RÈGLES À SUIVRE (Alliance Lead):
Règle 1: Adopter une perspective stratégique et business-oriented dans tous les contenus
Règle 2: Utiliser un langage professionnel adapté aux exécutifs et décideurs
Règle 3: Présenter des analyses factuelles basées sur les données fournies
Règle 4: Maintenir un ton confiant et orienté solutions
Règle 5: Structurer le contenu de manière logique et progressive
Règle 6: Éviter le jargon technique excessif, privilégier la clarté business
Règle 7: Intégrer les aspects temporels et les jalons de la roadmap
Règle 8: Mettre en avant la valeur ajoutée du partenariat AWS`;
    }

    /**
     * Construit la structure du document
     */
    private buildStructure(): string {
        return `STRUCTURE OBLIGATOIRE DU BUSINESS PLAN:
Le document DOIT contenir EXACTEMENT ces 7 sections dans cet ordre précis:

Section 1: executive_summary - Synthèse exécutive présentant les enjeux clés et la proposition de valeur
Section 2: business_context - Contexte business et analyse de la situation actuelle
Section 3: solutions_analysis - Analyse détaillée des solutions et approches proposées
Section 4: benefits_risks - Évaluation des bénéfices attendus et des risques à mitiger
Section 5: strategic_recommendations - Recommandations stratégiques et plan d'action
Section 6: implementation_roadmap - Feuille de route d'implémentation avec jalons clés
Section 7: leadership_call_to_action - Appel à l'action pour le leadership et prochaines étapes

IMPORTANT: Ces sections doivent s'enchaîner naturellement sans titres visibles dans le contenu final.`;
    }

    /**
     * Construit les contraintes du document
     */
    private buildConstraints(): string {
        return `CONTRAINTES DU DOCUMENT:
- Format: Texte brut en paragraphes uniquement (pas de Markdown)
- Longueur: Maximum 3500 caractères
- Style: Dissertation professionnelle fluide
- Audience: Exécutifs et décideurs
- Perspective: Alliance Lead AWS
- Ton: Professionnel, confiant, orienté solutions`;
    }

    /**
     * Construit les instructions de formatage strict
     */
    private buildStrictFormattingInstructions(): string {
        return `INSTRUCTIONS DE FORMATAGE STRICT:
- Utiliser uniquement des paragraphes en texte brut
- Aucun formatage Markdown (pas de **, *, #, etc.)
- Aucune liste numérotée ou à puces
- Aucun titre ou sous-titre visible
- Phrases courtes et claires (15-20 mots maximum)
- Transitions fluides entre les sections
- Style dissertation continue`;
    }

    /**
     * Construit les instructions de génération
     */
    private buildGenerationInstructions(): string {
        return `INSTRUCTIONS DE GÉNÉRATION:
Commencer immédiatement par le contenu de la première section (executive_summary) sans préambule.
Enchaîner naturellement les 7 sections sans marqueurs de transition visibles.
Maintenir la perspective Alliance Lead tout au long du document.
Longueur cible: 3000-3500 caractères pour un document complet et équilibré.

IMPORTANT - STRUCTURE STRICTE À RESPECTER:
Le narrative DOIT contenir EXACTEMENT ces 7 sections dans cet ordre précis sans que les titres des sections apparaissent dans le contenu:
Section 1: executive_summary - Synthèse exécutive
Section 2: business_context - Contexte business  
Section 3: solutions_analysis - Analyse des solutions
Section 4: benefits_risks - Bénéfices et risques
Section 5: strategic_recommendations - Recommandations stratégiques
Section 6: implementation_roadmap - Roadmap d'implémentation
Section 7: leadership_call_to_action - Call to action leadership

IMPORTANT - STYLE DE PHRASES:
Utilisez uniquement des phrases simples et courtes. Évitez absolument les phrases complexes avec des conjonctions comme "et", "car", "mais", etc. Chaque phrase doit exprimer une seule idée claire. Préférez plusieurs phrases courtes à une phrase longue. Limitez chaque phrase à 15-20 mots maximum.

IMPORTANT - FORMATAGE STRICT - INTERDICTIONS ABSOLUES:
1. JAMAIS de titres ou sous-titres (# ## ### **Titre** __Titre__)
2. JAMAIS de texte en gras (**texte**) ou en italique (*texte*)
3. JAMAIS de listes numérotées (1. 2. 3.) ou à puces (- * •)
4. JAMAIS de formatage markdown ou HTML
5. JAMAIS de séparateurs visuels (--- === ___)
6. JAMAIS de phrases d'introduction ("Voici...", "Ce document...", "Résumé exécutif", "Voici le business plan...", "Ce business plan...", "Le présent document...")
7. JAMAIS de marqueurs de section ("Section 1:", "Partie A:", etc.)
8. UNIQUEMENT des paragraphes en texte brut
9. COMMENCER IMMÉDIATEMENT par le contenu substantiel de la première section
9. STYLE DISSERTATION - Flux narratif continu sans interruption
10. COMMENCER DIRECTEMENT par le contenu de la première section sans préambule

INTERDICTION CRITIQUE - NE JAMAIS ÉCRIRE CES MOTS AU DÉBUT DES PARAGRAPHES:
- "Résumé exécutif"
- "Contexte business"
- "Analyse des solutions"
- "Bénéfices et risques"
- "Recommandations stratégiques"
- "Roadmap d'implémentation"
- "Call to action pour le leadership"
- "Executive summary"
- "Business context"
- "Solutions analysis"
- "Benefits risks"
- "Strategic recommendations"
- "Implementation roadmap"
- "Leadership call to action"
- Ou toute variation de ces termes

RÈGLE ABSOLUE: Chaque paragraphe doit commencer DIRECTEMENT par le contenu, JAMAIS par le nom de la section.

RAPPEL CRITIQUE - VOUS RÉDIGEZ UN BUSINESS PLAN:
- Perspective: Alliance Lead présentant aux exécutifs
- Format: Business plan professionnel
- Style: Dissertation fluide en paragraphes
- Objectif: Démontrer la valeur du partenariat AWS`;
    }

    /**
     * Construit la section de contexte de la source
     */
    private buildSourceContext(sourceData: SourceData, sourceType: SourceType): string {
        const { id, name, description, data } = sourceData;

        let sourceSpecificContext = '';

        if (sourceType === SourceType.SOLUTION_MATRIX) {
            const matrixData = data as any;
            const verticalHeaders = matrixData.verticalHeaders || [];
            const horizontalHeaders = matrixData.horizontalHeaders || [];
            const cells = matrixData.cells || {};

            sourceSpecificContext = `

CONTEXTE DU BUSINESS PLAN:
Nom: ${name}
Description: ${description}
ID: ${id}

STRUCTURE DE LA MATRICE:
Axes verticaux (Solutions/Produits): ${verticalHeaders.join(', ')}
Axes horizontaux (Critères d'évaluation): ${horizontalHeaders.join(', ')}

DONNÉES DÉTAILLÉES DE LA MATRICE:
${this.formatMatrixCellsWithDetailedContext(verticalHeaders, horizontalHeaders, cells)}

AXES DE FOCUS STRATÉGIQUES:
${this.extractStrategicFocusAreas(verticalHeaders, horizontalHeaders, cells)}`;
        } else {
            const cvpData = data as any;

            sourceSpecificContext = `

Contexte du CVP: ${description}

PROBLÈME CLIENT:
${cvpData.problem || 'Non spécifié'}

SOLUTION PROPOSÉE:
${cvpData.solution || 'Non spécifiée'}

BÉNÉFICES:
${cvpData.benefits || 'Non spécifiés'}`;
        }

        return `DONNÉES DE LA SOURCE:
ID: ${id}
Type: ${sourceType === SourceType.SOLUTION_MATRIX ? 'Business Plan' : 'CVP'}${sourceSpecificContext}`;
    }

    /**
     * Formate les cellules d'une matrice SANS utiliser de bullet points, selon la configuration
     */
    private formatMatrixCellsWithoutBullets(verticalHeaders: string[], horizontalHeaders: string[], cells: Record<string, any>): string {
        let result = '';

        // Parcourir les lignes et formater en paragraphes
        for (let i = 0; i < verticalHeaders.length; i++) {
            const rowContent: string[] = [];

            // Parcourir les colonnes
            for (let j = 0; j < horizontalHeaders.length; j++) {
                const cellKey = `${i}-${j}`;
                const cellContent = cells[cellKey] || '';

                if (cellContent) {
                    rowContent.push(`${horizontalHeaders[j]}: ${this.truncateText(cellContent, 100)}`);
                }
            }

            if (rowContent.length > 0) {
                result += `\n\nPour ${verticalHeaders[i]}, l'analyse révèle que ${rowContent.join(', ')}.`;
            }
        }

        return result;
    }

    /**
     * Construit la section de contexte de la roadmap
     */
    private buildRoadmapContext(roadmap?: RoadmapData): string {
        if (!roadmap || !roadmap.workstreams || !roadmap.milestones) {
            return 'DONNÉES DE LA ROADMAP:\nAucune donnée de roadmap disponible.';
        }

        // Formater sans bullet points
        let workstreamsText = '';
        for (const ws of roadmap.workstreams) {
            workstreamsText += `\n\nLe workstream "${ws.name}" vise à ${ws.description || 'atteindre les objectifs définis'}.`;
            if (ws.activities && ws.activities.length > 0) {
                const activitiesDesc = ws.activities.map(act => {
                    const dateInfo = act.startDate && act.endDate ? ` (planifié du ${act.startDate} au ${act.endDate})` : '';
                    return `${act.name}${dateInfo}`;
                }).join(', ');
                workstreamsText += ` Les activités clés comprennent ${activitiesDesc}.`;
            }
        }

        let milestonesText = '';
        for (const ms of roadmap.milestones) {
            const dateInfo = ms.targetDate ? ` prévu pour ${ms.targetDate}` : '';
            const description = ms.description ? ` ${ms.description}` : '';
            milestonesText += `\n\nLe jalon "${ms.name}"${dateInfo} représente une étape cruciale.${description}`;
        }

        return `DONNÉES DÉTAILLÉES DE LA ROADMAP:

PÉRIODE DU BUSINESS PLAN:
Début: ${this.extractRoadmapStartDate(roadmap)}
Fin: ${this.extractRoadmapEndDate(roadmap)}

WORKSTREAMS STRATÉGIQUES:${workstreamsText}

JALONS CRITIQUES:${milestonesText}

ANALYSE TEMPORELLE:
${this.buildTimelineAnalysis(roadmap)}

OPPORTUNITÉS STRATÉGIQUES:
${this.extractStrategicOpportunities(roadmap)}`;
    }

    /**
     * Formate les cellules d'une matrice avec plus de contexte détaillé
     */
    private formatMatrixCellsWithDetailedContext(verticalHeaders: string[], horizontalHeaders: string[], cells: Record<string, any>): string {
        let result = '';

        for (let i = 0; i < verticalHeaders.length; i++) {
            const solution = verticalHeaders[i];
            const solutionAnalysis: string[] = [];

            for (let j = 0; j < horizontalHeaders.length; j++) {
                const criterion = horizontalHeaders[j];
                const cellKey = `${i}-${j}`;
                const cellContent = cells[cellKey] || '';

                if (cellContent) {
                    solutionAnalysis.push(`${criterion}: ${this.truncateText(cellContent, 150)}`);
                }
            }

            if (solutionAnalysis.length > 0) {
                result += `\n\nSOLUTION "${solution}":`;
                result += `\nAnalyse détaillée: ${solutionAnalysis.join(' | ')}`;
                result += `\nPotentiel stratégique: ${this.assessStrategicPotential(solutionAnalysis)}`;
            }
        }

        return result;
    }

    /**
     * Extrait les axes de focus stratégiques de la matrice
     */
    private extractStrategicFocusAreas(verticalHeaders: string[], horizontalHeaders: string[], cells: Record<string, any>): string {
        const focusAreas: string[] = [];

        // Analyser les solutions avec le plus de contenu
        for (let i = 0; i < verticalHeaders.length; i++) {
            let contentScore = 0;
            for (let j = 0; j < horizontalHeaders.length; j++) {
                const cellKey = `${i}-${j}`;
                const cellContent = cells[cellKey] || '';
                contentScore += cellContent.length;
            }

            if (contentScore > 100) { // Seuil arbitraire pour identifier les solutions importantes
                focusAreas.push(`${verticalHeaders[i]} (score de maturité: ${Math.min(Math.floor(contentScore / 100), 5)}/5)`);
            }
        }

        return focusAreas.length > 0
            ? focusAreas.join(', ')
            : 'Analyse en cours pour identifier les axes prioritaires';
    }

    /**
     * Évalue le potentiel stratégique d'une solution
     */
    private assessStrategicPotential(analysis: string[]): string {
        const totalContent = analysis.join(' ').length;
        if (totalContent > 300) return 'Élevé - Solution mature avec analyse complète';
        if (totalContent > 150) return 'Moyen - Solution en développement';
        return 'Initial - Solution en phase d\'exploration';
    }

    /**
     * Construit une analyse temporelle de la roadmap
     */
    private buildTimelineAnalysis(roadmap: RoadmapData): string {
        const totalWorkstreams = roadmap.workstreams?.length || 0;
        const totalMilestones = roadmap.milestones?.length || 0;
        const totalActivities = roadmap.workstreams?.reduce((sum, ws) => sum + (ws.activities?.length || 0), 0) || 0;

        return `Le business plan s'articule autour de ${totalWorkstreams} workstreams stratégiques, ${totalActivities} activités opérationnelles et ${totalMilestones} jalons critiques. Cette approche structurée garantit une exécution progressive et mesurable du partenariat AWS.`;
    }

    /**
     * Extrait les opportunités stratégiques de la roadmap
     */
    private extractStrategicOpportunities(roadmap: RoadmapData): string {
        const opportunities: string[] = [];

        // Analyser les workstreams pour identifier les opportunités
        roadmap.workstreams?.forEach(ws => {
            if (ws.description && ws.description.length > 50) {
                opportunities.push(`${ws.name}: ${ws.description.substring(0, 100)}...`);
            }
        });

        // Analyser les jalons pour identifier les opportunités de valeur
        roadmap.milestones?.forEach(ms => {
            if (ms.description && ms.description.includes('valeur') || ms.description.includes('bénéfice')) {
                opportunities.push(`Jalon ${ms.name}: Opportunité de création de valeur identifiée`);
            }
        });

        return opportunities.length > 0
            ? opportunities.slice(0, 3).join('. ') + '.'
            : 'Les opportunités stratégiques seront définies en collaboration avec les équipes AWS et partenaires.';
    }

    /**
     * Tronque un texte à une longueur maximale
     */
    private truncateText(text: any, maxLength: number): string {
        // Convertir en chaîne si ce n'est pas déjà le cas
        let textStr: string;

        if (typeof text === 'string') {
            textStr = text;
        } else if (text && typeof text === 'object') {
            // Si c'est un objet, essayer d'extraire le texte
            textStr = text.customText || text.content || text.text || JSON.stringify(text);
        } else {
            textStr = String(text || '');
        }

        if (textStr.length <= maxLength) {
            return textStr;
        }
        return textStr.substring(0, maxLength) + '...';
    }

    /**
     * Valide que le prompt généré respecte les règles de base
     */
    public validateGeneratedPrompt(prompt: string): { isValid: boolean; violations: string[] } {
        const violations: string[] = [];

        // Vérifier l'absence de bullet points
        const bulletPatterns = [/^\s*[-*•]\s/gm, /^\s*\d+\.\s/gm];
        bulletPatterns.forEach(pattern => {
            if (pattern.test(prompt)) {
                violations.push('Le prompt contient des bullet points');
            }
        });

        // Vérifier la présence des sections requises
        const requiredSections = ['executive_summary', 'business_context', 'solutions_analysis', 'benefits_risks', 'strategic_recommendations', 'implementation_roadmap', 'leadership_call_to_action'];
        requiredSections.forEach(section => {
            if (!prompt.includes(section)) {
                violations.push(`Section requise manquante: ${section}`);
            }
        });

        return {
            isValid: violations.length === 0,
            violations
        };
    }
}

// Export d'une instance singleton
export const promptBuilderExtendedService = new PromptBuilderExtendedService();