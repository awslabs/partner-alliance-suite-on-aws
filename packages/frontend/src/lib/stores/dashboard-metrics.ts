import { writable, get } from 'svelte/store';
import { CustomerReferencesService } from '$lib/services/customer-references.service';
import { PackagedOfferingsService } from '$lib/services/packaged-offerings.service';
import { ApnDesignationsService } from '$lib/services/apn-designations.service';
import { BusinessPlanService } from '$lib/services/business-plan.service';
import { CVPService } from '$lib/services/cvp.service';
import { logger } from '$lib/utils/logger';
import { t } from '$lib/i18n';

// Types pour les métriques du dashboard
export interface DashboardMetrics {
    // Portfolio
    customerReferences: {
        total: number;
        loading: boolean;
    };
    packagedOfferings: {
        total: number;
        loading: boolean;
    };
    apnDesignations: {
        total: number;
        loading: boolean;
    };

    // Planning & Analysis
    businessPlans: {
        total: number;
        loading: boolean;
    };
    cvp: {
        total: number;
        loading: boolean;
    };

    // Narratives (intégrées)
    narrativesBP: {
        total: number;
        loading: boolean;
    };
    narrativesCVP: {
        total: number;
        loading: boolean;
    };
}

// Store principal des métriques
export const dashboardMetrics = writable<DashboardMetrics>({
    customerReferences: { total: 0, loading: false },
    packagedOfferings: { total: 0, loading: false },
    apnDesignations: { total: 0, loading: false },
    businessPlans: { total: 0, loading: false },
    cvp: { total: 0, loading: false },
    narrativesBP: { total: 0, loading: false },
    narrativesCVP: { total: 0, loading: false },
});

// Actions pour charger les métriques
export const dashboardActions = {
    async loadAllMetrics() {
        // Charger toutes les métriques en parallèle
        await Promise.all([
            this.loadPortfolioMetrics(),
            this.loadPlanningMetrics(),
            this.loadNarrativeMetrics(),
        ]);
    },

    async loadPortfolioMetrics() {
        dashboardMetrics.update(metrics => ({
            ...metrics,
            customerReferences: { ...metrics.customerReferences, loading: true },
            packagedOfferings: { ...metrics.packagedOfferings, loading: true },
            apnDesignations: { ...metrics.apnDesignations, loading: true },
        }));

        try {
            // Charger les vraies données depuis les APIs
            const [customerRefsResponse, packagedOfferingsResponse, apnDesignationsResponse] = await Promise.all([
                new CustomerReferencesService().getCustomerReferences({ limit: 1 }),
                new PackagedOfferingsService().getPackagedOfferings({ limit: 1 }),
                new ApnDesignationsService().getApnDesignations({ limit: 1 })
            ]);

            dashboardMetrics.update(metrics => ({
                ...metrics,
                customerReferences: { 
                    total: customerRefsResponse?.pagination.total || 0, 
                    loading: false 
                },
                packagedOfferings: { 
                    total: packagedOfferingsResponse?.pagination.total || 0, 
                    loading: false 
                },
                apnDesignations: { 
                    total: apnDesignationsResponse?.pagination.total || 0, 
                    loading: false 
                },
            }));
        } catch (error) {
            logger.error(get(t)('states.erreurLorsDuChargementDesMetriquesPortfolio'), error);
            dashboardMetrics.update(metrics => ({
                ...metrics,
                customerReferences: { total: 0, loading: false },
                packagedOfferings: { total: 0, loading: false },
                apnDesignations: { total: 0, loading: false },
            }));
        }
    },

    async loadPlanningMetrics() {
        dashboardMetrics.update(metrics => ({
            ...metrics,
            businessPlans: { ...metrics.businessPlans, loading: true },
            cvp: { ...metrics.cvp, loading: true },
        }));

        try {
            // Charger les vraies données depuis les APIs
            const [businessPlansResponse, cvpResponse] = await Promise.all([
                BusinessPlanService.list({ limit: 1 }),
                CVPService.getCVPs({ limit: 1 })
            ]);

            dashboardMetrics.update(metrics => ({
                ...metrics,
                businessPlans: { 
                    total: businessPlansResponse?.pagination.total || 0, 
                    loading: false 
                },
                cvp: { 
                    total: cvpResponse?.pagination.total || 0, 
                    loading: false 
                },
            }));
        } catch (error) {
            logger.error(get(t)('states.erreurLorsDuChargementDesMetriquesPlanning'), error);
            dashboardMetrics.update(metrics => ({
                ...metrics,
                businessPlans: { total: 0, loading: false },
                cvp: { total: 0, loading: false },
            }));
        }
    },

    async loadNarrativeMetrics() {
        dashboardMetrics.update(metrics => ({
            ...metrics,
            narrativesBP: { ...metrics.narrativesBP, loading: true },
            narrativesCVP: { ...metrics.narrativesCVP, loading: true },
        }));

        try {
            // Pour les narratives, nous devons faire des appels spécifiques
            // car il n'y a pas d'endpoint global pour compter toutes les narratives par type
            // Pour l'instant, on met 0 en attendant un endpoint dédié
            dashboardMetrics.update(metrics => ({
                ...metrics,
                narrativesBP: { total: 0, loading: false },
                narrativesCVP: { total: 0, loading: false },
            }));
        } catch (error) {
            logger.error(get(t)('states.erreurLorsDuChargementDesMetriquesNarratives'), error);
            dashboardMetrics.update(metrics => ({
                ...metrics,
                narrativesBP: { total: 0, loading: false },
                narrativesCVP: { total: 0, loading: false },
            }));
        }
    },
};