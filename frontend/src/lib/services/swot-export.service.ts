import { apiService } from './api.service';
import type { SwotItem } from '$lib/types/domains.types';
import type { BusinessPlan } from '$lib/types/business-plan';
import { logger } from '$lib/utils/logger';

export interface SwotExportOptions {
    customTitle?: string;
    includeActionPlans?: boolean;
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

export class SwotExportService {
    /**
     * Exporte une analyse SWOT en format PPTX
     */
    static async exportToPptx(
        businessPlanId: string,
        businessPlan: BusinessPlan,
        swotItems: SwotItem[],
        options: SwotExportOptions = {}
    ): Promise<void> {
        if (!businessPlan) {
            throw new Error('Aucun Business Plan chargé pour l\'export');
        }

        // Validation des champs requis
        if (!businessPlan.id || !businessPlan.title) {
            throw new Error('Données de Business Plan incomplètes (id ou title manquant)');
        }

        if (!Array.isArray(swotItems)) {
            throw new Error('Les données SWOT doivent être un tableau');
        }

        // Nettoyer les données de Business Plan pour correspondre au backend
        const cleanBusinessPlanData: BusinessPlanForExport = {
            id: businessPlan.id,
            title: businessPlan.title,
            date: businessPlan.date,
            createdAt: businessPlan.createdAt || new Date().toISOString(),
            updatedAt: businessPlan.updatedAt || new Date().toISOString(),
            createdBy: businessPlan.createdBy,
            updatedBy: businessPlan.createdBy // Utiliser createdBy comme fallback
        };

        // Préparer les données d'export
        const exportRequest: SwotExportRequest = {
            businessPlanData: cleanBusinessPlanData,
            swotItemsData: swotItems,
            options: {
                includeActionPlans: true,
                ...options
            }
        };

        try {
            logger.debug("Starting SWOT export...", {
                businessPlanId,
                swotItemsCount: swotItems.length,
                exportRequest: JSON.stringify(exportRequest, null, 2)
            });

            // Appel API pour générer le PPTX (endpoint backend)
            const response = await apiService.postDownloadFile(
                `/business-plans/${businessPlanId}/swot-export/pptx`,
                exportRequest
            );

            // Télécharger le fichier
            const fileName = this.generateFileName(businessPlan.title, 'pptx', options);
            this.downloadFile(response, fileName);

            logger.debug("SWOT export completed successfully");

        } catch (error: any) {
            logger.error("Error occurred during SWOT export", error);
            throw new Error(
                error.response?.data?.message ||
                'Erreur lors de la génération du fichier SWOT PPTX'
            );
        }
    }

    /**
     * Génère le nom du fichier d'export
     */
    private static generateFileName(
        businessPlanTitle: string,
        format: string,
        options: SwotExportOptions
    ): string {
        const sanitizedName = businessPlanTitle.replace(/[^a-zA-Z0-9\-_]/g, '_');
        const timestamp = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

        let suffix = '';
        if (options.customTitle) {
            const sanitizedCustomTitle = options.customTitle.replace(/[^a-zA-Z0-9\-_]/g, '_');
            suffix = `_${sanitizedCustomTitle}`;
        }

        return `SWOT_Analysis_${sanitizedName}${suffix}_${timestamp}.${format}`;
    }

    /**
     * Télécharge un fichier blob
     */
    private static downloadFile(blob: Blob, fileName: string): void {
        console.log('🔍 DEBUG SWOT: downloadFile appelé', {
            size: blob.size,
            type: blob.type,
            fileName
        });
        
        // Vérifier la signature avant téléchargement
        blob.arrayBuffer().then(arrayBuffer => {
            const bytes = new Uint8Array(arrayBuffer);
            const signature = Array.from(bytes.slice(0, 4))
                .map(b => b.toString(16).padStart(2, '0'))
                .join('');
            
            console.log('🔍 DEBUG SWOT: Signature avant téléchargement', {
                signature,
                isValidZip: signature === '504b0304',
                first10Bytes: Array.from(bytes.slice(0, 10))
            });
            
            if (signature !== '504b0304') {
                console.error('❌ SWOT: Blob corrompu détecté avant téléchargement !');
            }
        });
        
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;

        // Ajouter temporairement au DOM pour déclencher le téléchargement
        document.body.appendChild(link);
        link.click();

        // Nettoyer
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
    }

    /**
     * Valide les options d'export
     */
    static validateExportOptions(options: SwotExportOptions): string[] {
        const errors: string[] = [];

        // Pour l'instant, pas de validation spécifique nécessaire
        // Toutes les options sont optionnelles

        return errors;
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

        // Compter les éléments SWOT
        estimatedSize += swotItems.length * 0.003;

        // Compter les plans d'action
        const actionPlansCount = swotItems.reduce((sum, item) => {
            return sum + (item.actionPlan && item.actionPlan.trim() ? 1 : 0);
        }, 0);
        estimatedSize += actionPlansCount * 0.001;

        return Math.round(estimatedSize * 100) / 100; // Arrondir à 2 décimales
    }
}