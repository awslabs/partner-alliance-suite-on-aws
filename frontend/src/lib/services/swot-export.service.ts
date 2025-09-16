import { BaseExportService, type BaseExportOptions } from './export-base.service';
import type { SwotItem } from '$lib/types/domains.types';
import type { BusinessPlan } from '$lib/types/business-plan';
import { getCurrentLocale } from '$lib/i18n';

export interface SwotExportOptions extends BaseExportOptions {
    includeActionPlans?: boolean;
    language?: 'fr' | 'en';
}

// Interface pour l'export (alignée avec le backend)
export interface BusinessPlanForExport {
    id: string;
    title: string;
    date: string;
    createdAt: string;
    updatedAt: string;
    createdBy?: string;
    updatedBy?: string;
}

export interface SwotExportRequest {
    businessPlanData: BusinessPlanForExport;
    swotItemsData: SwotItem[];
    options: SwotExportOptions;
}

export class SwotExportService extends BaseExportService {
    /**
     * Exporte une analyse SWOT en format PPTX
     */
    static async exportToPptx(
        businessPlanId: string,
        businessPlan: BusinessPlan,
        swotItems: SwotItem[],
        options: SwotExportOptions = {}
    ): Promise<void> {
        // Validation spécifique SWOT
        this.validateSwotData(businessPlan, swotItems);

        const filename = this.generateFilename('SWOT_Analysis', businessPlan.title);

        // Obtenir la langue courante si non spécifiée
        const currentLanguage = options.language || (getCurrentLocale() as 'fr' | 'en') || 'fr';

        // Préparer les données d'export
        const exportRequest: SwotExportRequest = {
            businessPlanData: {
                id: businessPlan.id,
                title: businessPlan.title,
                date: businessPlan.date,
                createdAt: businessPlan.createdAt || new Date().toISOString(),
                updatedAt: businessPlan.updatedAt || new Date().toISOString(),
                createdBy: businessPlan.createdBy,
                updatedBy: businessPlan.createdBy
            },
            swotItemsData: swotItems,
            options: {
                includeActionPlans: true,
                language: currentLanguage,
                ...options
            }
        };

        // Utiliser la méthode de base pour l'export
        await this.performExport(
            `/business-plans/${businessPlanId}/swot-export/pptx`,
            exportRequest,
            filename
        );
    }

    /**
     * Validation spécifique pour les données SWOT
     */
    private static validateSwotData(businessPlan: BusinessPlan, swotItems: SwotItem[]): void {
        if (!businessPlan) {
            throw new Error('Aucun Business Plan chargé pour l\'export');
        }

        if (!businessPlan.id || !businessPlan.title) {
            throw new Error('Données de Business Plan incomplètes (id ou title manquant)');
        }

        if (!Array.isArray(swotItems)) {
            throw new Error('Les données SWOT doivent être un tableau');
        }
    }

    /**
     * Estime la taille du fichier d'export (en MB)
     */
    static estimateFileSize(businessPlan?: BusinessPlan, swotItems?: SwotItem[]): number {
        if (!businessPlan || !swotItems) return 0;

        // Estimation basique : 
        // - Base PPTX : ~0.2 MB
        // - Par élément SWOT : ~0.003 MB
        // - Plans d'action : ~0.001 MB par plan

        let estimatedSize = 0.2; // Base PPTX
        estimatedSize += swotItems.length * 0.003;

        const actionPlansCount = swotItems.reduce((sum, item) => {
            return sum + (item.actionPlan && item.actionPlan.trim() ? 1 : 0);
        }, 0);
        estimatedSize += actionPlansCount * 0.001;

        return Math.round(estimatedSize * 100) / 100;
    }
}