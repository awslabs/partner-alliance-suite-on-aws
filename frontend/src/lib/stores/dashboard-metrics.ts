import { writable } from 'svelte/store';

// Types pour les métriques du dashboard
export interface DashboardMetrics {
    // Portfolio
    customerReferences: {
        total: number;
        recent: number;
        loading: boolean;
    };
    packagedOfferings: {
        total: number;
        active: number;
        loading: boolean;
    };
    apnDesignations: {
        total: number;
        passed: number;
        loading: boolean;
    };

    // Planning
    businessPlans: {
        total: number;
        active: number;
        loading: boolean;
    };
    solutionMatrix: {
        total: number;
        completed: number;
        loading: boolean;
    };
    roadmaps: {
        total: number;
        inProgress: number;
        loading: boolean;
    };

    // Analysis
    cvp: {
        total: number;
        validated: number;
        loading: boolean;
    };
    workingBackwards: {
        total: number;
        completed: number;
        loading: boolean;
    };

    // Narratives
    narratives: {
        total: number;
        generated: number;
        loading: boolean;
    };
    narrativesBP: {
        total: number;
        recent: number;
        loading: boolean;
    };
    narrativesCVP: {
        total: number;
        recent: number;
        loading: boolean;
    };
}

// Store principal des métriques
export const dashboardMetrics = writable<DashboardMetrics>({
    customerReferences: { total: 0, recent: 0, loading: false },
    packagedOfferings: { total: 0, active: 0, loading: false },
    apnDesignations: { total: 0, passed: 0, loading: false },
    businessPlans: { total: 0, active: 0, loading: false },
    solutionMatrix: { total: 0, completed: 0, loading: false },
    roadmaps: { total: 0, inProgress: 0, loading: false },
    cvp: { total: 0, validated: 0, loading: false },
    workingBackwards: { total: 0, completed: 0, loading: false },
    narratives: { total: 0, generated: 0, loading: false },
    narrativesBP: { total: 0, recent: 0, loading: false },
    narrativesCVP: { total: 0, recent: 0, loading: false },
});

// Actions pour charger les métriques
export const dashboardActions = {
    async loadAllMetrics() {
        // Charger toutes les métriques en parallèle
        await Promise.all([
            this.loadPortfolioMetrics(),
            this.loadPlanningMetrics(),
            this.loadAnalysisMetrics(),
            this.loadNarrativeMetrics(),
        ]);
    },

    async loadPortfolioMetrics() {
        // Simuler le chargement des métriques portfolio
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
                customerReferences: { total: 113, recent: 8, loading: false },
                packagedOfferings: { total: 45, active: 32, loading: false },
                apnDesignations: { total: 12, passed: 9, loading: false },
            }));
        }, 800);
    },

    async loadPlanningMetrics() {
        dashboardMetrics.update(metrics => ({
            ...metrics,
            businessPlans: { ...metrics.businessPlans, loading: true },
            solutionMatrix: { ...metrics.solutionMatrix, loading: true },
            roadmaps: { ...metrics.roadmaps, loading: true },
        }));

        setTimeout(() => {
            dashboardMetrics.update(metrics => ({
                ...metrics,
                businessPlans: { total: 34, active: 22, loading: false },
                solutionMatrix: { total: 28, completed: 19, loading: false },
                roadmaps: { total: 41, inProgress: 15, loading: false },
            }));
        }, 1000);
    },

    async loadAnalysisMetrics() {
        dashboardMetrics.update(metrics => ({
            ...metrics,
            cvp: { ...metrics.cvp, loading: true },
            workingBackwards: { ...metrics.workingBackwards, loading: true },
        }));

        setTimeout(() => {
            dashboardMetrics.update(metrics => ({
                ...metrics,
                cvp: { total: 56, validated: 48, loading: false },
                workingBackwards: { total: 19, completed: 14, loading: false },
            }));
        }, 600);
    },

    async loadNarrativeMetrics() {
        dashboardMetrics.update(metrics => ({
            ...metrics,
            narratives: { ...metrics.narratives, loading: true },
            narrativesBP: { ...metrics.narrativesBP, loading: true },
            narrativesCVP: { ...metrics.narrativesCVP, loading: true },
        }));

        setTimeout(() => {
            dashboardMetrics.update(metrics => ({
                ...metrics,
                narratives: { total: 284, generated: 267, loading: false },
                narrativesBP: { total: 128, recent: 15, loading: false },
                narrativesCVP: { total: 156, recent: 23, loading: false },
            }));
        }, 1200);
    },
};