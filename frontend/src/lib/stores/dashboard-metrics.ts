import { writable } from 'svelte/store';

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

        // TODO: Remplacer par de vrais appels API
        setTimeout(() => {
            dashboardMetrics.update(metrics => ({
                ...metrics,
                customerReferences: { total: 113, loading: false },
                packagedOfferings: { total: 45, loading: false },
                apnDesignations: { total: 12, loading: false },
            }));
        }, 800);
    },

    async loadPlanningMetrics() {
        dashboardMetrics.update(metrics => ({
            ...metrics,
            businessPlans: { ...metrics.businessPlans, loading: true },
            cvp: { ...metrics.cvp, loading: true },
        }));

        setTimeout(() => {
            dashboardMetrics.update(metrics => ({
                ...metrics,
                businessPlans: { total: 34, loading: false },
                cvp: { total: 56, loading: false },
            }));
        }, 600);
    },

    async loadNarrativeMetrics() {
        dashboardMetrics.update(metrics => ({
            ...metrics,
            narrativesBP: { ...metrics.narrativesBP, loading: true },
            narrativesCVP: { ...metrics.narrativesCVP, loading: true },
        }));

        setTimeout(() => {
            dashboardMetrics.update(metrics => ({
                ...metrics,
                narrativesBP: { total: 128, loading: false },
                narrativesCVP: { total: 156, loading: false },
            }));
        }, 900);
    },
};