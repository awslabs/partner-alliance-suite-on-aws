<script lang="ts">
    import { onMount } from "svelte";
    import { goto } from '$app/navigation';
    import { businessPlanStore } from "$lib/stores/business-plan";
    import { logger } from "$lib/utils/logger";
  import { requireEnterprise } from "$lib/utils/enterprise-guard";
    import Icon from "$lib/components/ui/Icon.svelte";
    import Breadcrumb from "$lib/components/ui/Breadcrumb.svelte";

    let title = "";
    let date = new Date().toISOString().split("T")[0]; // Format YYYY-MM-DD
    let errors: { title?: string; date?: string } = {};
    let isCreating: boolean = false;

    import { _ } from '$lib/i18n';
  import { t } from '$lib/utils/temp-i18n';

    const breadcrumbItems = [
        { label: $_('navigation.breadcrumbs.dashboard'), href: "/dashboard" },
        { label: $_('domains.businessPlan.title'), href: "/dashboard/business-plan" },
        { label: $_('navigation.breadcrumbs.create'), href: "/dashboard/business-plan/create" },
    ];

    const validateForm = () => {
        errors = {};

        if (!title.trim()) {
            errors.title = $_('common.forms.required');
        }

        if (!date) {
            errors.date = $_('common.forms.required');
        }

        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async () => {
        if (!validateForm()) return;

        isCreating = true;

        try {
            const newBusinessPlan = await businessPlanStore.createBusinessPlan({
                title: title.trim(),
                date,
            });

            // Rediriger vers la page de détails du nouveau Business Plan
            goto(`/dashboard/business-plan/${newBusinessPlan.id}`);
        } catch (error) {
            logger.error("Erreur lors de la création du business plan", error, { title, date });
            isCreating = false;
        }
    };

    const handleCancel = () => {
        goto("/dashboard/business-plan");
    };

    const handleKeydown = (event: KeyboardEvent) => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            handleSubmit();
        } else if (event.key === "Escape") {
            handleCancel();
        }
    };

    onMount(async () => {
        // Vérifier que l'entreprise est configurée
        const hasEnterprise = await requireEnterprise(
            '/dashboard/business-plan/create',
            t('actions.configurezVotreEntreprisePourCreerUnBusinessPlan')
        );

        if (!hasEnterprise) {
            // L'utilisateur sera redirigé automatiquement
            return;
        }

        // Focus sur le champ titre
        const titleInput = document.getElementById("title");
        if (titleInput) {
            titleInput.focus();
        }
    });



  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
  let actions: any[] = [];
</script>

<svelte:head>
    <title>{$_('domains.businessPlan.create')} - Partner Alliance Suite on AWS</title>
</svelte:head>

<header class="bg-white shadow-sm">
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Breadcrumb items={breadcrumbItems} />
        <h1 class="text-3xl font-bold tracking-tight text-gray-900">
            {$_('domains.businessPlan.create')}
        </h1>
        <h2 class="text-lg text-base-content/70 mt-2">
            Créez un nouveau Business Plan pour organiser votre analyse
            stratégique
        </h2>
    </div>
</header>

<main>
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
        <form
            on:submit|preventDefault={handleSubmit}
            on:keydown={handleKeydown}
            class="mx-auto w-md"
        >
            <!-- Informations du Business Plan -->
            <div class="card bg-base-100 mb-8 shadow">
                <div class="card-body w-full">
                    <h3 class="card-title">Informations du Business Plan</h3>
                    <p class="text-sm text-gray-600 mb-4">
                        Renseignez les informations de base pour votre nouveau
                        Business Plan
                    </p>

                    <div class="mt-2">
                        <label class="input w-full">
                            <span class="label w-64"
                                >{$_('domains.businessPlan.fields.title')}*</span
                            >
                            <input
                                id="title"
                                type="text"
                                class:input-error={errors.title}
                                bind:value={title}
                                placeholder={t('common.exPlanStrategique2024AnalyseQ12024')}
                                disabled={isCreating}
                            />
                        </label>
                        {#if errors.title}
                            <div
                                role="alert"
                                class="mt-4 alert alert-soft alert-error"
                            >
                                {errors.title}
                            </div>
                        {:else}
                            <div class="text-sm text-gray-500 mt-1">
                                Donnez un nom descriptif à votre Business Plan
                            </div>
                        {/if}
                    </div>

                    <div class="mt-2">
                        <label class="input w-full">
                            <span class="label w-64">{$_('domains.businessPlan.fields.createdAt')}*</span>
                            <input
                                id="date"
                                type="date"
                                class:input-error={errors.date}
                                bind:value={date}
                                disabled={isCreating}
                            />
                        </label>
                        {#if errors.date}
                            <div
                                role="alert"
                                class="mt-4 alert alert-soft alert-error"
                            >
                                {errors.date}
                            </div>
                        {:else}
                            <div class="text-sm text-gray-500 mt-1">
                                Date de référence pour ce Business Plan
                            </div>
                        {/if}
                    </div>
                </div>
            </div>

            <!-- Actions -->
            <div class="flex justify-end">
                <button 
                    type="button"
                    class="btn btn-outline mx-2"
                    on:click={handleCancel}
                    disabled={isCreating}
                    aria-label={$_('common.actions.cancel')}
                >
                    {$_('common.actions.cancel')}
                </button>
                <button 
                    type="submit"
                    class="btn btn-primary shadow-none"
                    disabled={isCreating || !title.trim() || !date}
                    aria-label={$_('common.actions.create')}
                >
                    {#if isCreating}
                        <span class="loading loading-spinner loading-sm"></span>
                        {$_('common.states.saving')}
                    {:else}
                        <Icon name="plus" size="sm" />
                        {$_('domains.businessPlan.create')}
                    {/if}
                </button>
            </div>
        </form>
    </div>
</main>
