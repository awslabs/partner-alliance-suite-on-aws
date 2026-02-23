<script lang="ts">
  import { onMount } from "svelte";
  import type {
    WorkingBackwardsAnalysis,
    WorkingBackwardsPostIt,
  } from "$lib/types/domains.types";
  import { WORKING_BACKWARDS_QUESTIONS } from "$lib/types/domains.types";
  import {
    workingBackwardsActions,
    workingBackwardsStore,
  } from "$lib/stores/working-backwards";
  import { workingBackwardsService } from "$lib/services/working-backwards.service";
  import PostItComponent from "./WorkingBackwardsPostIt.svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { logger } from "$lib/utils/logger";
  import { _ } from "$lib/i18n";

  // Props
  export let cvpId: string;

  // État local simple
  let isLoading: boolean = true;
  let deleting: boolean = false;

  // Réactivité
  $: store = $workingBackwardsStore;
  $: postIts = store.postIts;
  $: analysis = store.currentAnalysis;
  $: error = store.error;

  // Obtenir les post-its d'une question
  function getPostItsByQuestion(question: string): WorkingBackwardsPostIt[] {
    return postIts.filter((postIt) => postIt.question === question);
  }

  // Obtenir les post-its les plus votés d'une question (max 3)
  function getTopPostItsByQuestion(question: string): WorkingBackwardsPostIt[] {
    return getPostItsByQuestion(question)
      .sort((a, b) => b.votes - a.votes)
      .slice(0, 3);
  }

  // Charger les données au montage
  onMount(async () => {
    try {
      await workingBackwardsActions.loadAnalysisByCvpId(cvpId);
    } catch (error) {
      logger.error($_("states.erreurLorsDuChargement"), error);
    } finally {
      isLoading = false;
    }
  });

  // Supprimer l'analyse
  async function handleDelete(): Promise<void> {
    if (!analysis) return;

    const confirmMessage = $_("common.messages.deleteConfirm");

    if (!confirm(confirmMessage)) return;

    try {
      deleting = true;
      const response = await workingBackwardsService.deleteAnalysis(
        analysis.id,
      );

      if (response.success) {
        workingBackwardsActions.resetForNewCvp();
      } else {
        throw new Error("Erreur lors de la suppression");
      }
    } catch (error) {
      logger.error("Error occurred");
      alert($_("domains.workingBackwards.general.erreurLorsDeLaSuppression_"));
    } finally {
      deleting = false;
    }
  }

  // Auto-generated variable declarations to fix TypeScript errors
  let loading: boolean = false;
  export const className: string = "";
</script>

<div class="bg-white rounded-lg p-6 border border-gray-200">
  {#if isLoading}
    <!-- LOADER -->
    <div class="space-y-6">
      <div>
        <h2 class="text-xl font-semibold text-gray-900 mb-2">
          Analyse Working Backwards
        </h2>
        <p class="text-gray-600 text-sm mb-4">
          Découvrez comment structurer votre proposition de valeur en partant
          des besoins clients
        </p>
      </div>

      <div class="flex items-center justify-center py-12">
        <div class="flex items-center space-x-3">
          <div
            class="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"
          ></div>
          <span class="text-gray-600">Chargement de l'analyse...</span>
        </div>
      </div>
    </div>
  {:else if analysis}
    <!-- ANALYSE EXISTANTE -->
    <div class="space-y-6">
      <div class="flex justify-between items-start">
        <div class="flex-1">
          <h2 class="text-xl font-semibold text-gray-900 mb-2">
            Analyse Working Backwards
          </h2>
          <p class="text-gray-600 text-sm mb-4">
            Structurez votre réflexion avec la méthodologie Working Backwards
            pour définir clairement votre proposition de valeur.
          </p>
        </div>

        <div class="flex items-center gap-2 ml-4">
          <a
            href="/dashboard/cvp/{cvpId}/working-backwards"
            class="btn btn-sm btn-outline"
          >
            <Icon name="edit" size="sm" />
            Modifier
          </a>
          <button
            aria-label={$_("domains.workingBackwards.general.supprimerLAnalyse")}
            class="btn btn-sm btn-error"
            on:click={handleDelete}
            disabled={deleting}
          >
            {#if deleting}
              <span class="loading loading-spinner loading-xs"></span>
            {:else}
              <Icon name="trash" size="sm" />
            {/if}
            Supprimer
          </button>
        </div>
      </div>

      <div>
        {#if analysis.description}
          <p class="text-sm text-gray-600 mb-2">{analysis.description}</p>
        {/if}
        <div>
          <span class="text-xs text-gray-500">
            Dernière modification : {new Date(
              analysis.updatedAt,
            ).toLocaleDateString("fr-FR")}
          </span>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {#each WORKING_BACKWARDS_QUESTIONS as question}
          {@const questionPostIts = getTopPostItsByQuestion(question.value)}

          <div class="bg-gray-50 rounded-lg p-4 border">
            <div class="mb-3">
              <div class="flex items-center gap-2 mb-1">
                <span
                  class="w-6 h-6 rounded-full-bg-primary text-primary-content-text-xs-font-bold-flex-items-center-justify-center"
                >
                  {question.order}
                </span>
                <h4 class="font-medium text-sm text-gray-900 leading-tight">
                  {question.label}
                </h4>
              </div>
              <p class="text-xs text-gray-500">{question.description}</p>
            </div>

            <div class="space-y-2">
              {#if questionPostIts.length > 0}
                {#each questionPostIts as postIt}
                  <div class="bg-white rounded p-2 border text-xs shadow-sm">
                    <div class="flex justify-between items-start mb-1">
                      <span class="flex-1 text-gray-800 leading-relaxed">
                        {postIt.content.length > 60
                          ? postIt.content.substring(0, 60) + "..."
                          : postIt.content}
                      </span>
                      {#if postIt.votes > 0}
                        <span
                          class="bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5 ml-2 font-bold"
                        >
                          {postIt.votes}
                        </span>
                      {/if}
                    </div>
                  </div>
                {/each}

                {@const totalPostIts = getPostItsByQuestion(
                  question.value,
                ).length}
                {#if totalPostIts > 3}
                  <div class="text-center">
                    <span class="text-xs text-gray-500">
                      +{totalPostIts - 3} autre{totalPostIts - 3 > 1 ? "s" : ""}
                      idée{totalPostIts - 3 > 1 ? "s" : ""}
                    </span>
                  </div>
                {/if}
              {:else}
                <div class="text-center py-4">
                  <Icon
                    name="lightbulb"
                    size="md"
                    className="mx-auto text-gray-300 mb-1"
                  />
                  <p class="text-xs text-gray-400">Aucune idée</p>
                </div>
              {/if}
            </div>
          </div>
        {/each}
      </div>
    </div>
  {:else}
    <!-- AUCUNE ANALYSE -->
    <div class="space-y-6">
      <div>
        <h2 class="text-xl font-semibold text-gray-900 mb-2">
          Analyse Working Backwards
        </h2>
        <p class="text-gray-600 text-sm mb-4">
          Structurez votre réflexion avec la méthodologie Working Backwards pour
          définir clairement votre proposition de valeur.
        </p>
      </div>

      <div class="text-center py-12">
        <Icon
          name="lightbulb"
          size="xl"
          className="mx-auto text-gray-300 mb-4"
        />
        <h3 class="text-lg font-medium text-gray-900 mb-2">
          Aucune analyse Working Backwards
        </h3>
        <p class="text-gray-600 mb-6">
          Créez une analyse Working Backwards pour structurer votre réflexion
          sur cette CVP.
        </p>
        <a
          href="/dashboard/cvp/{cvpId}/working-backwards"
          class="btn btn-primary shadow-none"
        >
          <Icon name="plus" size="sm" />
          Créer une analyse
        </a>
      </div>
    </div>
  {/if}
</div>
