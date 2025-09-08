import type { RoadmapConfig } from '../../../shared/types/index';
import JSZip from 'jszip';

/**
 * Configuration des couleurs pour les roadmaps (basée sur l'interface frontend)
 */
const ROADMAP_COLORS = {
    // Couleurs d'en-têtes
    yearHeader: { bg: 'F8F9FA', border: 'DEE2E6', text: '495057' },
    quarterHeader: { bg: 'E9ECEF', border: 'DEE2E6', text: '6C757D' },
    workstreamLabel: { bg: 'F8F9FA', border: 'DEE2E6', text: '495057' },
    
    // Couleurs par défaut des workstreams (mapping des couleurs hex du frontend)
    workstreamColors: {
        '#3B82F6': { bg: '3B82F6', light: 'EBF4FF', text: 'FFFFFF' }, // Bleu
        '#10B981': { bg: '10B981', light: 'D1FAE5', text: 'FFFFFF' }, // Emerald
        '#8B5CF6': { bg: '8B5CF6', light: 'EDE9FE', text: 'FFFFFF' }, // Violet
        '#F59E0B': { bg: 'F59E0B', light: 'FEF3C7', text: 'FFFFFF' }, // Amber
        '#EF4444': { bg: 'EF4444', light: 'FEE2E2', text: 'FFFFFF' }, // Rouge
        '#6B7280': { bg: '6B7280', light: 'F3F4F6', text: 'FFFFFF' }, // Gris
        '#EC4899': { bg: 'EC4899', light: 'FCE7F3', text: 'FFFFFF' }, // Pink
        '#14B8A6': { bg: '14B8A6', light: 'CCFBF1', text: 'FFFFFF' }  // Teal
    },
    
    // Couleurs par statut d'activité
    activityStatus: {
        'completed': { bg: '6B7280', text: 'FFFFFF', opacity: 0.7 },
        'in-progress': { bg: '', text: 'FFFFFF', opacity: 0.9, border: true },
        'planned': { bg: '', text: 'FFFFFF', opacity: 0.8 },
        'blocked': { bg: 'FFFFFF', text: 'EF4444', opacity: 1.0, border: true, dashed: true }
    },
    
    // Couleurs des milestones par statut
    milestoneStatus: {
        'completed': '10B981', // Vert
        'in-progress': 'F59E0B', // Amber
        'planned': 'F59E0B', // Amber
        'blocked': 'EF4444' // Rouge
    }
};

/**
 * Dimensions et positions pour le layout PPTX (reproduisant l'interface frontend)
 */
const LAYOUT_CONFIG = {
    slideWidth: 9144000,   // 10 pouces en EMU
    slideHeight: 6858000,  // 7.5 pouces en EMU
    titleHeight: 457200,   // 0.5 pouce
    marginTop: 571500,     // 0.625 pouce
    marginSide: 228600,    // 0.25 pouce
    marginBottom: 228600,  // 0.25 pouce
    
    // Dimensions spécifiques à la roadmap (basées sur l'interface frontend)
    workstreamLabelWidth: 1828800,  // 2 pouces pour les labels des workstreams (équivalent w-48)
    yearHeaderHeight: 342900,       // 0.375 pouce pour les en-têtes d'années
    quarterHeaderHeight: 285750,    // 0.3125 pouce pour les en-têtes de trimestres
    workstreamRowHeight: 685800,    // 0.75 pouce par workstream (plus d'espace)
    activityHeight: 228600,         // 0.25 pouce pour les activités
    milestoneZoneHeight: 285750,    // 0.3125 pouce pour la zone des milestones
    
    // Espacement
    cellSpacing: 19050,             // Espacement réduit entre cellules
    activityMargin: 9525,           // Marge autour des activités
    layerSpacing: 247650            // Espacement entre les couches d'activités
};

export interface RoadmapExportOptions {
    customTitle?: string;
}

export class RoadmapPptxImprovedService {
    constructor() {
        // Générateur PPTX pour roadmaps avec JSZip - Version améliorée
    }

    /**
     * Génère un fichier PPTX avec la roadmap (version améliorée)
     */
    async generatePptx(
        roadmapData: RoadmapConfig,
        businessPlanName: string,
        options: RoadmapExportOptions = {}
    ): Promise<Buffer> {
        try {
            // Validation des données d'entrée
            this.validateInputData(roadmapData);

            // Utiliser le titre personnalisé si fourni, sinon générer un titre
            const title = options.customTitle || `Roadmap - ${businessPlanName}`;

            // Créer le fichier PPTX avec JSZip
            const pptxBuffer = await this.createPptxFile(title, roadmapData);

            return pptxBuffer;

        } catch (error: any) {
            console.error('❌ Erreur lors de la génération PPTX Roadmap (améliorée):', {
                error: error.message,
                stack: error.stack,
                name: error.name,
                code: error.code
            });
            throw error;
        }
    }

    /**
     * Valide les données d'entrée
     */
    private validateInputData(roadmapData: RoadmapConfig): void {
        if (!roadmapData) {
            throw new Error('Roadmap data is required');
        }

        if (!roadmapData.startQuarter || !roadmapData.endQuarter) {
            throw new Error('Roadmap startQuarter and endQuarter are required');
        }

        if (!Array.isArray(roadmapData.workstreams)) {
            throw new Error('Roadmap workstreams must be an array');
        }
    }

    /**
     * Génère la liste des trimestres entre startQuarter et endQuarter
     */
    private generateQuarters(startQuarter: string, endQuarter: string): string[] {
        const quarters: string[] = [];
        
        // Parser les trimestres (format "Q1 2026")
        const parseQuarter = (quarter: string) => {
            const match = quarter.match(/Q(\d) (\d{4})/);
            if (!match) throw new Error(`Invalid quarter format: ${quarter}`);
            return { quarter: parseInt(match[1]), year: parseInt(match[2]) };
        };

        const start = parseQuarter(startQuarter);
        const end = parseQuarter(endQuarter);

        let currentYear = start.year;
        let currentQuarter = start.quarter;

        while (currentYear < end.year || (currentYear === end.year && currentQuarter <= end.quarter)) {
            quarters.push(`Q${currentQuarter} ${currentYear}`);
            
            currentQuarter++;
            if (currentQuarter > 4) {
                currentQuarter = 1;
                currentYear++;
            }
        }

        return quarters;
    }

    /**
     * Génère la liste des années à partir des trimestres
     */
    private generateYears(quarters: string[]): string[] {
        const years = new Set<string>();
        quarters.forEach(quarter => {
            const year = quarter.split(' ')[1];
            years.add(year);
        });
        return Array.from(years).sort();
    }

    /**
     * Groupe les trimestres par année
     */
    private groupQuartersByYear(quarters: string[]): { [year: string]: string[] } {
        const quartersByYear: { [year: string]: string[] } = {};
        
        quarters.forEach(quarter => {
            const year = quarter.split(' ')[1];
            if (!quartersByYear[year]) {
                quartersByYear[year] = [];
            }
            quartersByYear[year].push(quarter);
        });
        
        return quartersByYear;
    }

    /**
     * Calcule les couches d'activités pour éviter les superpositions
     */
    private calculateActivityLayers(activities: any[], quarters: string[]): Map<string, number> {
        const layers = new Map<string, number>();
        
        if (quarters.length === 0) {
            activities.forEach((activity, index) => {
                layers.set(activity.id, index);
            });
            return layers;
        }
        
        const sortedActivities = [...activities].sort((a, b) => {
            const aStart = quarters.indexOf(a.startQuarter);
            const bStart = quarters.indexOf(b.startQuarter);
            return aStart - bStart;
        });

        sortedActivities.forEach(activity => {
            const startIndex = quarters.indexOf(activity.startQuarter);
            const endIndex = quarters.indexOf(activity.endQuarter);
            
            const safeStartIndex = startIndex >= 0 ? startIndex : 0;
            const safeEndIndex = endIndex >= 0 ? endIndex : safeStartIndex;
            
            // Trouver la première couche disponible
            let layer = 0;
            let layerAvailable = false;
            
            while (!layerAvailable) {
                layerAvailable = true;
                
                for (const [otherActivityId, otherLayer] of layers.entries()) {
                    if (otherLayer === layer) {
                        const otherActivity = activities.find(a => a.id === otherActivityId);
                        if (otherActivity) {
                            const otherStartIndex = quarters.indexOf(otherActivity.startQuarter);
                            const otherEndIndex = quarters.indexOf(otherActivity.endQuarter);
                            const safeOtherStartIndex = otherStartIndex >= 0 ? otherStartIndex : 0;
                            const safeOtherEndIndex = otherEndIndex >= 0 ? otherEndIndex : safeOtherStartIndex;
                            
                            // Vérifier s'il y a chevauchement
                            if (!(safeEndIndex < safeOtherStartIndex || safeStartIndex > safeOtherEndIndex)) {
                                layerAvailable = false;
                                break;
                            }
                        }
                    }
                }
                
                if (!layerAvailable) {
                    layer++;
                }
            }
            
            layers.set(activity.id, layer);
        });

        return layers;
    }

    /**
     * Obtient les couleurs d'un workstream
     */
    private getWorkstreamColors(workstreamColor: string) {
        return (ROADMAP_COLORS.workstreamColors as any)[workstreamColor] || ROADMAP_COLORS.workstreamColors['#3B82F6'];
    }

    /**
     * Obtient les couleurs d'une activité selon son statut
     */
    private getActivityColors(activity: any, workstreamColor: string) {
        const statusConfig = (ROADMAP_COLORS.activityStatus as any)[activity.status] || ROADMAP_COLORS.activityStatus['planned'];
        const workstreamColors = this.getWorkstreamColors(workstreamColor);
        
        return {
            bg: statusConfig.bg || workstreamColors.bg,
            text: statusConfig.text,
            opacity: statusConfig.opacity,
            border: statusConfig.border,
            dashed: statusConfig.dashed
        };
    }

    /**
     * Crée le fichier PPTX complet
     */
    private async createPptxFile(
        title: string,
        roadmapData: RoadmapConfig
    ): Promise<Buffer> {
        const zip = new JSZip();

        // Slide principal avec la roadmap améliorée
        const slides = [this.getRoadmapSlideXml(title, roadmapData, 1)];

        // Structure OpenXML complète
        this.addOpenXmlStructure(zip, slides, title);

        return await zip.generateAsync({ type: 'nodebuffer' });
    }

    /**
     * Génère le slide de la roadmap (version améliorée reproduisant l'interface)
     */
    private getRoadmapSlideXml(
        title: string,
        roadmapData: RoadmapConfig,
        _slideNumber: number
    ): string {
        const escapedTitle = this.escapeXml(title);

        // Générer la liste des trimestres et années
        const quarters = this.generateQuarters(roadmapData.startQuarter, roadmapData.endQuarter);
        const years = this.generateYears(quarters);
        const quartersByYear = this.groupQuartersByYear(quarters);

        // Calculer les dimensions
        const availableWidth = LAYOUT_CONFIG.slideWidth - (2 * LAYOUT_CONFIG.marginSide) - LAYOUT_CONFIG.workstreamLabelWidth;
        const quarterWidth = Math.floor(availableWidth / quarters.length);
        
        // Position de départ de la grille
        const gridStartX = LAYOUT_CONFIG.marginSide + LAYOUT_CONFIG.workstreamLabelWidth;
        const gridStartY = LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight + LAYOUT_CONFIG.yearHeaderHeight + LAYOUT_CONFIG.quarterHeaderHeight;

        // Générer les éléments
        const yearHeaders = this.generateYearHeaders(years, quartersByYear, gridStartX, quarterWidth);
        const quarterHeaders = this.generateQuarterHeaders(quarters, gridStartX, quarterWidth);
        const workstreamRows = this.generateWorkstreamRows(roadmapData.workstreams, quarters, gridStartX, gridStartY, quarterWidth);

        return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" 
       xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" 
       xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr>
        <p:cNvPr id="1" name=""/>
        <p:cNvGrpSpPr/>
        <p:nvPr/>
      </p:nvGrpSpPr>
      <p:grpSpPr>
        <a:xfrm>
          <a:off x="0" y="0"/>
          <a:ext cx="${LAYOUT_CONFIG.slideWidth}" cy="${LAYOUT_CONFIG.slideHeight}"/>
          <a:chOff x="0" y="0"/>
          <a:chExt cx="${LAYOUT_CONFIG.slideWidth}" cy="${LAYOUT_CONFIG.slideHeight}"/>
        </a:xfrm>
      </p:grpSpPr>
      
      <!-- Titre -->
      ${this.createTitleShape(escapedTitle)}
      
      <!-- Label "Chantiers" -->
      ${this.createWorkstreamHeaderLabel()}
      
      <!-- En-têtes des années -->
      ${yearHeaders}
      
      <!-- En-têtes des trimestres -->
      ${quarterHeaders}
      
      <!-- Lignes de séparation verticales -->
      ${this.generateVerticalSeparators(quarters, gridStartX, quarterWidth)}
      
      <!-- Workstreams avec activités et milestones -->
      ${workstreamRows}
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr>
    <a:masterClrMapping/>
  </p:clrMapOvr>
</p:sld>`;
    }

    /**
     * Crée le titre principal
     */
    private createTitleShape(title: string): string {
        return `
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="2" name="Title"/>
          <p:cNvSpPr>
            <a:spLocks noGrp="1"/>
          </p:cNvSpPr>
          <p:nvPr>
            <p:ph type="title"/>
          </p:nvPr>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${LAYOUT_CONFIG.marginSide}" y="${LAYOUT_CONFIG.marginTop}"/>
            <a:ext cx="${LAYOUT_CONFIG.slideWidth - (2 * LAYOUT_CONFIG.marginSide)}" cy="${LAYOUT_CONFIG.titleHeight}"/>
          </a:xfrm>
        </p:spPr>
        <p:txBody>
          <a:bodyPr/>
          <a:lstStyle/>
          <a:p>
            <a:r>
              <a:rPr lang="fr-FR" sz="2400" b="1">
                <a:solidFill>
                  <a:srgbClr val="1565C0"/>
                </a:solidFill>
              </a:rPr>
              <a:t>${title}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>`;
    }

    /**
     * Crée le label "Chantiers"
     */
    private createWorkstreamHeaderLabel(): string {
        const y = LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight;
        const height = LAYOUT_CONFIG.yearHeaderHeight + LAYOUT_CONFIG.quarterHeaderHeight;
        
        return `
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="3" name="Chantiers Label"/>
          <p:cNvSpPr/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${LAYOUT_CONFIG.marginSide}" y="${y}"/>
            <a:ext cx="${LAYOUT_CONFIG.workstreamLabelWidth}" cy="${height}"/>
          </a:xfrm>
          <a:prstGeom prst="rect">
            <a:avLst/>
          </a:prstGeom>
          <a:solidFill>
            <a:srgbClr val="${ROADMAP_COLORS.workstreamLabel.bg}"/>
          </a:solidFill>
          <a:ln w="12700">
            <a:solidFill>
              <a:srgbClr val="${ROADMAP_COLORS.workstreamLabel.border}"/>
            </a:solidFill>
          </a:ln>
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" rtlCol="0">
            <a:spAutoFit/>
          </a:bodyPr>
          <a:lstStyle/>
          <a:p>
            <a:pPr algn="ctr"/>
            <a:r>
              <a:rPr lang="fr-FR" sz="1600" b="1">
                <a:solidFill>
                  <a:srgbClr val="${ROADMAP_COLORS.workstreamLabel.text}"/>
                </a:solidFill>
              </a:rPr>
              <a:t>Chantiers</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>`;
    }

    /**
     * Génère les en-têtes des années
     */
    private generateYearHeaders(years: string[], quartersByYear: { [year: string]: string[] }, gridStartX: number, quarterWidth: number): string {
        const y = LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight;
        let currentX = gridStartX;
        
        return years.map((year, index) => {
            const yearQuarters = quartersByYear[year] || [];
            const width = yearQuarters.length * quarterWidth;
            
            const shape = `
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="${100 + index}" name="Year ${year}"/>
          <p:cNvSpPr/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${currentX}" y="${y}"/>
            <a:ext cx="${width}" cy="${LAYOUT_CONFIG.yearHeaderHeight}"/>
          </a:xfrm>
          <a:prstGeom prst="rect">
            <a:avLst/>
          </a:prstGeom>
          <a:solidFill>
            <a:srgbClr val="${ROADMAP_COLORS.yearHeader.bg}"/>
          </a:solidFill>
          <a:ln w="12700">
            <a:solidFill>
              <a:srgbClr val="${ROADMAP_COLORS.yearHeader.border}"/>
            </a:solidFill>
          </a:ln>
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" rtlCol="0">
            <a:spAutoFit/>
          </a:bodyPr>
          <a:lstStyle/>
          <a:p>
            <a:pPr algn="ctr"/>
            <a:r>
              <a:rPr lang="fr-FR" sz="1600" b="1">
                <a:solidFill>
                  <a:srgbClr val="${ROADMAP_COLORS.yearHeader.text}"/>
                </a:solidFill>
              </a:rPr>
              <a:t>${year}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>`;
            
            currentX += width;
            return shape;
        }).join('');
    }

    /**
     * Génère les en-têtes des trimestres
     */
    private generateQuarterHeaders(quarters: string[], gridStartX: number, quarterWidth: number): string {
        const y = LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight + LAYOUT_CONFIG.yearHeaderHeight;
        
        return quarters.map((quarter, index) => {
            const x = gridStartX + (index * quarterWidth);
            const quarterLabel = quarter.split(' ')[0]; // "Q1", "Q2", etc.
            
            return `
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="${200 + index}" name="Quarter ${quarterLabel}"/>
          <p:cNvSpPr/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${x}" y="${y}"/>
            <a:ext cx="${quarterWidth}" cy="${LAYOUT_CONFIG.quarterHeaderHeight}"/>
          </a:xfrm>
          <a:prstGeom prst="rect">
            <a:avLst/>
          </a:prstGeom>
          <a:solidFill>
            <a:srgbClr val="${ROADMAP_COLORS.quarterHeader.bg}"/>
          </a:solidFill>
          <a:ln w="12700">
            <a:solidFill>
              <a:srgbClr val="${ROADMAP_COLORS.quarterHeader.border}"/>
            </a:solidFill>
          </a:ln>
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" rtlCol="0">
            <a:spAutoFit/>
          </a:bodyPr>
          <a:lstStyle/>
          <a:p>
            <a:pPr algn="ctr"/>
            <a:r>
              <a:rPr lang="fr-FR" sz="1400">
                <a:solidFill>
                  <a:srgbClr val="${ROADMAP_COLORS.quarterHeader.text}"/>
                </a:solidFill>
              </a:rPr>
              <a:t>${quarterLabel}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>`;
        }).join('');
    }

    /**
     * Génère les lignes de séparation verticales
     */
    private generateVerticalSeparators(quarters: string[], gridStartX: number, quarterWidth: number): string {
        const startY = LAYOUT_CONFIG.marginTop + LAYOUT_CONFIG.titleHeight;
        const endY = LAYOUT_CONFIG.slideHeight - LAYOUT_CONFIG.marginBottom;
        
        return quarters.map((_, index) => {
            const x = gridStartX + ((index + 1) * quarterWidth);
            
            return `
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="${300 + index}" name="Separator ${index}"/>
          <p:cNvSpPr/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${x}" y="${startY}"/>
            <a:ext cx="12700" cy="${endY - startY}"/>
          </a:xfrm>
          <a:prstGeom prst="rect">
            <a:avLst/>
          </a:prstGeom>
          <a:solidFill>
            <a:srgbClr val="${ROADMAP_COLORS.quarterHeader.border}"/>
          </a:solidFill>
        </p:spPr>
      </p:sp>`;
        }).join('');
    }

    /**
     * Génère les lignes des workstreams avec activités et milestones
     */
    private generateWorkstreamRows(workstreams: any[], quarters: string[], gridStartX: number, gridStartY: number, quarterWidth: number): string {
        return workstreams.map((workstream, wsIndex) => {
            const y = gridStartY + (wsIndex * LAYOUT_CONFIG.workstreamRowHeight);
            const workstreamColors = this.getWorkstreamColors(workstream.color || '#3B82F6');
            
            // Calculer les couches d'activités
            const activityLayers = this.calculateActivityLayers(workstream.activities, quarters);
            const maxLayers = Math.max(1, activityLayers.size > 0 ? Math.max(...Array.from(activityLayers.values()).map(v => Number(v))) + 1 : 1);
            
            // Zone d'activités (partie haute)
            const activitiesZoneHeight = Math.max(LAYOUT_CONFIG.activityHeight * 2, maxLayers * (LAYOUT_CONFIG.activityHeight + LAYOUT_CONFIG.cellSpacing) + LAYOUT_CONFIG.cellSpacing);
            
            // Label du workstream
            const workstreamLabel = this.createWorkstreamLabel(workstream, y, wsIndex, workstreamColors);
            
            // Fond coloré de la ligne
            const workstreamBackground = this.createWorkstreamBackground(workstream, gridStartX, y, quarters.length * quarterWidth, workstreamColors);
            
            // Activités
            const activities = this.generateActivities(workstream.activities, quarters, gridStartX, y, quarterWidth, activityLayers, workstream.color || '#3B82F6', wsIndex);
            
            // Milestones
            const milestones = this.generateMilestones(workstream.milestones, quarters, gridStartX, y + activitiesZoneHeight, quarterWidth, wsIndex);
            
            return workstreamLabel + workstreamBackground + activities + milestones;
        }).join('');
    }

    /**
     * Crée le label d'un workstream
     */
    private createWorkstreamLabel(workstream: any, y: number, wsIndex: number, colors: any): string {
        return `
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="${400 + wsIndex}" name="Workstream ${workstream.name}"/>
          <p:cNvSpPr/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${LAYOUT_CONFIG.marginSide}" y="${y}"/>
            <a:ext cx="${LAYOUT_CONFIG.workstreamLabelWidth}" cy="${LAYOUT_CONFIG.workstreamRowHeight}"/>
          </a:xfrm>
          <a:prstGeom prst="rect">
            <a:avLst/>
          </a:prstGeom>
          <a:solidFill>
            <a:srgbClr val="${ROADMAP_COLORS.workstreamLabel.bg}"/>
          </a:solidFill>
          <a:ln w="12700">
            <a:solidFill>
              <a:srgbClr val="${ROADMAP_COLORS.workstreamLabel.border}"/>
            </a:solidFill>
          </a:ln>
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" rtlCol="0" lIns="57150" rIns="57150" tIns="28575" bIns="28575">
            <a:spAutoFit/>
          </a:bodyPr>
          <a:lstStyle/>
          <a:p>
            <a:pPr algn="l"/>
            <a:r>
              <a:rPr lang="fr-FR" sz="1400" b="1">
                <a:solidFill>
                  <a:srgbClr val="${ROADMAP_COLORS.workstreamLabel.text}"/>
                </a:solidFill>
              </a:rPr>
              <a:t>${this.escapeXml(workstream.name)}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>`;
    }

    /**
     * Crée le fond coloré d'un workstream
     */
    private createWorkstreamBackground(workstream: any, x: number, y: number, width: number, colors: any): string {
        return `
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="${450 + workstream.order}" name="Workstream Background ${workstream.name}"/>
          <p:cNvSpPr/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${x}" y="${y}"/>
            <a:ext cx="${width}" cy="${LAYOUT_CONFIG.workstreamRowHeight}"/>
          </a:xfrm>
          <a:prstGeom prst="rect">
            <a:avLst/>
          </a:prstGeom>
          <a:solidFill>
            <a:srgbClr val="${colors.light}"/>
          </a:solidFill>
          <a:ln w="6350">
            <a:solidFill>
              <a:srgbClr val="${ROADMAP_COLORS.quarterHeader.border}"/>
            </a:solidFill>
          </a:ln>
        </p:spPr>
      </p:sp>`;
    }

    /**
     * Génère les activités d'un workstream
     */
    private generateActivities(activities: any[], quarters: string[], gridStartX: number, workstreamY: number, quarterWidth: number, activityLayers: Map<string, number>, workstreamColor: string, wsIndex: number): string {
        return activities.map((activity, actIndex) => {
            const startIndex = quarters.indexOf(activity.startQuarter);
            const endIndex = quarters.indexOf(activity.endQuarter);
            
            if (startIndex === -1 || endIndex === -1) return '';
            
            const layer = activityLayers.get(activity.id) || 0;
            const activityColors = this.getActivityColors(activity, workstreamColor);
            
            const x = gridStartX + (startIndex * quarterWidth) + LAYOUT_CONFIG.activityMargin;
            const width = ((endIndex - startIndex + 1) * quarterWidth) - (2 * LAYOUT_CONFIG.activityMargin);
            const y = workstreamY + LAYOUT_CONFIG.cellSpacing + (layer * (LAYOUT_CONFIG.activityHeight + LAYOUT_CONFIG.cellSpacing));
            
            return this.createActivityShape(activity, x, y, width, activityColors, wsIndex * 100 + actIndex + 500);
        }).join('');
    }

    /**
     * Crée une forme d'activité avec style flèche
     */
    private createActivityShape(activity: any, x: number, y: number, width: number, colors: any, id: number): string {
        const arrowWidth = Math.min(width * 0.05, LAYOUT_CONFIG.activityHeight * 0.5); // Largeur de la pointe de flèche
        
        return `
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="${id}" name="Activity ${activity.name}"/>
          <p:cNvSpPr/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${x}" y="${y}"/>
            <a:ext cx="${width}" cy="${LAYOUT_CONFIG.activityHeight}"/>
          </a:xfrm>
          <a:custGeom>
            <a:avLst/>
            <a:gdLst>
              <a:gd name="arrowWidth" fmla="val ${arrowWidth}"/>
            </a:gdLst>
            <a:ahLst/>
            <a:cxnLst/>
            <a:rect l="0" t="0" r="w" b="h"/>
            <a:pathLst>
              <a:path w="${width}" h="${LAYOUT_CONFIG.activityHeight}">
                <a:moveTo>
                  <a:pt x="0" y="0"/>
                </a:moveTo>
                <a:lnTo>
                  <a:pt x="${width - arrowWidth}" y="0"/>
                </a:lnTo>
                <a:lnTo>
                  <a:pt x="${width}" y="${LAYOUT_CONFIG.activityHeight / 2}"/>
                </a:lnTo>
                <a:lnTo>
                  <a:pt x="${width - arrowWidth}" y="${LAYOUT_CONFIG.activityHeight}"/>
                </a:lnTo>
                <a:lnTo>
                  <a:pt x="0" y="${LAYOUT_CONFIG.activityHeight}"/>
                </a:lnTo>
                <a:close/>
              </a:path>
            </a:pathLst>
          </a:custGeom>
          <a:solidFill>
            <a:srgbClr val="${colors.bg}"/>
          </a:solidFill>
          ${colors.border ? `<a:ln w="19050" ${colors.dashed ? 'prstDash="dash"' : ''}>
            <a:solidFill>
              <a:srgbClr val="${colors.bg}"/>
            </a:solidFill>
          </a:ln>` : ''}
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" rtlCol="0" lIns="28575" rIns="${arrowWidth + 28575}" tIns="14287" bIns="14287">
            <a:spAutoFit/>
          </a:bodyPr>
          <a:lstStyle/>
          <a:p>
            <a:pPr algn="l"/>
            <a:r>
              <a:rPr lang="fr-FR" sz="1200" b="0">
                <a:solidFill>
                  <a:srgbClr val="${colors.text}"/>
                </a:solidFill>
              </a:rPr>
              <a:t>${this.escapeXml(activity.name)}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>`;
    }

    /**
     * Génère les milestones d'un workstream
     */
    private generateMilestones(milestones: any[], quarters: string[], gridStartX: number, milestoneY: number, quarterWidth: number, wsIndex: number): string {
        return milestones.map((milestone, msIndex) => {
            const quarterIndex = quarters.indexOf(milestone.quarter);
            if (quarterIndex === -1) return '';
            
            const x = gridStartX + (quarterIndex * quarterWidth) + (quarterWidth / 2) - (LAYOUT_CONFIG.activityHeight / 2);
            const color = (ROADMAP_COLORS.milestoneStatus as any)[milestone.status] || ROADMAP_COLORS.milestoneStatus['planned'];
            
            return this.createMilestoneShape(milestone, x, milestoneY, color, wsIndex * 100 + msIndex + 800);
        }).join('');
    }

    /**
     * Crée une forme de milestone (étoile)
     */
    private createMilestoneShape(milestone: any, x: number, y: number, color: string, id: number): string {
        return `
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="${id}" name="Milestone ${milestone.name}"/>
          <p:cNvSpPr/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="${x}" y="${y}"/>
            <a:ext cx="${LAYOUT_CONFIG.activityHeight}" cy="${LAYOUT_CONFIG.activityHeight}"/>
          </a:xfrm>
          <a:prstGeom prst="star5">
            <a:avLst/>
          </a:prstGeom>
          <a:solidFill>
            <a:srgbClr val="${color}"/>
          </a:solidFill>
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" rtlCol="0">
            <a:spAutoFit/>
          </a:bodyPr>
          <a:lstStyle/>
          <a:p>
            <a:pPr algn="ctr"/>
          </a:p>
        </p:txBody>
      </p:sp>`;
    }

    /**
     * Échappe les caractères XML
     */
    private escapeXml(text: string): string {
        if (!text) return '';
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    }

    /**
     * Ajoute la structure OpenXML complète
     */
    private addOpenXmlStructure(zip: JSZip, slides: string[], title: string): void {
        // [Content_Types].xml
        zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slides/slide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
</Types>`);

        // _rels/.rels
        zip.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`);

        // ppt/presentation.xml
        zip.file('ppt/presentation.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst>
    <p:sldMasterId id="2147483648" r:id="rId1"/>
  </p:sldMasterIdLst>
  <p:sldIdLst>
    <p:sldId id="256" r:id="rId2"/>
  </p:sldIdLst>
  <p:sldSz cx="${LAYOUT_CONFIG.slideWidth}" cy="${LAYOUT_CONFIG.slideHeight}" type="screen4x3"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`);

        // ppt/_rels/presentation.xml.rels
        zip.file('ppt/_rels/presentation.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/>
</Relationships>`);

        // ppt/slides/slide1.xml
        zip.file('ppt/slides/slide1.xml', slides[0]);

        // ppt/slides/_rels/slide1.xml.rels
        zip.file('ppt/slides/_rels/slide1.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>`);

        // ppt/slideLayouts/slideLayout1.xml
        zip.file('ppt/slideLayouts/slideLayout1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank" preserve="1">
  <p:cSld name="Blank">
    <p:spTree>
      <p:nvGrpSpPr>
        <p:cNvPr id="1" name=""/>
        <p:cNvGrpSpPr/>
        <p:nvPr/>
      </p:nvGrpSpPr>
      <p:grpSpPr>
        <a:xfrm>
          <a:off x="0" y="0"/>
          <a:ext cx="0" cy="0"/>
          <a:chOff x="0" y="0"/>
          <a:chExt cx="0" cy="0"/>
        </a:xfrm>
      </p:grpSpPr>
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr>
    <a:masterClrMapping/>
  </p:clrMapOvr>
</p:sldLayout>`);

        // ppt/slideLayouts/_rels/slideLayout1.xml.rels
        zip.file('ppt/slideLayouts/_rels/slideLayout1.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`);

        // ppt/slideMasters/slideMaster1.xml
        zip.file('ppt/slideMasters/slideMaster1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr>
        <p:cNvPr id="1" name=""/>
        <p:cNvGrpSpPr/>
        <p:nvPr/>
      </p:nvGrpSpPr>
      <p:grpSpPr>
        <a:xfrm>
          <a:off x="0" y="0"/>
          <a:ext cx="0" cy="0"/>
          <a:chOff x="0" y="0"/>
          <a:chExt cx="0" cy="0"/>
        </a:xfrm>
      </p:grpSpPr>
    </p:spTree>
  </p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst>
    <p:sldLayoutId id="2147483649" r:id="rId1"/>
  </p:sldLayoutIdLst>
</p:sldMaster>`);

        // ppt/slideMasters/_rels/slideMaster1.xml.rels
        zip.file('ppt/slideMasters/_rels/slideMaster1.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`);

        // ppt/theme/theme1.xml
        zip.file('ppt/theme/theme1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Office Theme">
  <a:themeElements>
    <a:clrScheme name="Office">
      <a:dk1><a:sysClr val="windowText" lastClr="000000"/></a:dk1>
      <a:lt1><a:sysClr val="window" lastClr="FFFFFF"/></a:lt1>
      <a:dk2><a:srgbClr val="44546A"/></a:dk2>
      <a:lt2><a:srgbClr val="E7E6E6"/></a:lt2>
      <a:accent1><a:srgbClr val="4472C4"/></a:accent1>
      <a:accent2><a:srgbClr val="70AD47"/></a:accent2>
      <a:accent3><a:srgbClr val="FFC000"/></a:accent3>
      <a:accent4><a:srgbClr val="ED7D31"/></a:accent4>
      <a:accent5><a:srgbClr val="A5A5A5"/></a:accent5>
      <a:accent6><a:srgbClr val="5B9BD5"/></a:accent6>
      <a:hlink><a:srgbClr val="0563C1"/></a:hlink>
      <a:folHlink><a:srgbClr val="954F72"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="Office">
      <a:majorFont>
        <a:latin typeface="Calibri Light" panose="020F0302020204030204"/>
        <a:ea typeface=""/>
        <a:cs typeface=""/>
      </a:majorFont>
      <a:minorFont>
        <a:latin typeface="Calibri" panose="020F0502020204030204"/>
        <a:ea typeface=""/>
        <a:cs typeface=""/>
      </a:minorFont>
    </a:fontScheme>
    <a:fmtScheme name="Office">
      <a:fillStyleLst>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
        <a:gradFill rotWithShape="1">
          <a:gsLst>
            <a:gs pos="0"><a:schemeClr val="phClr"><a:lumMod val="110000"/><a:satMod val="105000"/><a:tint val="67000"/></a:schemeClr></a:gs>
            <a:gs pos="50000"><a:schemeClr val="phClr"><a:lumMod val="105000"/><a:satMod val="103000"/><a:tint val="73000"/></a:schemeClr></a:gs>
            <a:gs pos="100000"><a:schemeClr val="phClr"><a:lumMod val="105000"/><a:satMod val="109000"/><a:tint val="81000"/></a:schemeClr></a:gs>
          </a:gsLst>
          <a:lin ang="5400000" scaled="0"/>
        </a:gradFill>
        <a:gradFill rotWithShape="1">
          <a:gsLst>
            <a:gs pos="0"><a:schemeClr val="phClr"><a:satMod val="103000"/><a:lumMod val="102000"/><a:tint val="94000"/></a:schemeClr></a:gs>
            <a:gs pos="50000"><a:schemeClr val="phClr"><a:satMod val="110000"/><a:lumMod val="100000"/><a:shade val="100000"/></a:schemeClr></a:gs>
            <a:gs pos="100000"><a:schemeClr val="phClr"><a:lumMod val="99000"/><a:satMod val="120000"/><a:shade val="78000"/></a:schemeClr></a:gs>
          </a:gsLst>
          <a:lin ang="5400000" scaled="0"/>
        </a:gradFill>
      </a:fillStyleLst>
      <a:lnStyleLst>
        <a:ln w="6350" cap="flat" cmpd="sng" algn="ctr">
          <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
          <a:prstDash val="solid"/>
          <a:miter lim="800000"/>
        </a:ln>
        <a:ln w="12700" cap="flat" cmpd="sng" algn="ctr">
          <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
          <a:prstDash val="solid"/>
          <a:miter lim="800000"/>
        </a:ln>
        <a:ln w="19050" cap="flat" cmpd="sng" algn="ctr">
          <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
          <a:prstDash val="solid"/>
          <a:miter lim="800000"/>
        </a:ln>
      </a:lnStyleLst>
      <a:effectStyleLst>
        <a:effectStyle>
          <a:effectLst/>
        </a:effectStyle>
        <a:effectStyle>
          <a:effectLst/>
        </a:effectStyle>
        <a:effectStyle>
          <a:effectLst>
            <a:outerShdw blurRad="57150" dist="19050" dir="5400000" algn="ctr" rotWithShape="0">
              <a:srgbClr val="000000"><a:alpha val="63000"/></a:srgbClr>
            </a:outerShdw>
          </a:effectLst>
        </a:effectStyle>
      </a:effectStyleLst>
      <a:bgFillStyleLst>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
        <a:solidFill><a:schemeClr val="phClr"><a:tint val="95000"/><a:satMod val="170000"/></a:schemeClr></a:solidFill>
        <a:gradFill rotWithShape="1">
          <a:gsLst>
            <a:gs pos="0"><a:schemeClr val="phClr"><a:tint val="93000"/><a:satMod val="150000"/><a:shade val="98000"/><a:lumMod val="102000"/></a:schemeClr></a:gs>
            <a:gs pos="50000"><a:schemeClr val="phClr"><a:tint val="98000"/><a:satMod val="130000"/><a:shade val="90000"/><a:lumMod val="103000"/></a:schemeClr></a:gs>
            <a:gs pos="100000"><a:schemeClr val="phClr"><a:shade val="63000"/><a:satMod val="120000"/></a:schemeClr></a:gs>
          </a:gsLst>
          <a:lin ang="5400000" scaled="0"/>
        </a:gradFill>
      </a:bgFillStyleLst>
    </a:fmtScheme>
  </a:themeElements>
</a:theme>`);
    }
}