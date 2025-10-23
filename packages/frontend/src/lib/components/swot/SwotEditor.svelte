<script lang="ts">
  import { onDestroy } from "svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { NarrativeBlock } from "$lib/components/narrative";
  import type { SwotData, SwotCategory } from "$lib/types/swot.types";
  import type { Narrative } from "$lib/types";

  export let swotData: SwotData | null = null;
  export let readonly: boolean = false;
  export let businessPlanId: string | null = null;
  export let showNarrativesButton: boolean = false;
  export const businessPlanTitle: string = "";

  // Événement personnalisé pour la sauvegarde
  import { createEventDispatcher } from "svelte";
  import { logger } from "$lib/utils/logger";
  import { _ } from "$lib/i18n";
  const dispatch = createEventDispatcher<{
    save: SwotData;
    narrativeGenerated: Narrative;
  }>();

  // État pour l'UX
  let showHelp: SwotCategory | null = null;
  let activeActionPlans: Set<string> = new Set(); // Pour tracker les plans d'action actifs

  // Fonction pour convertir l'ancien format
  function convertLegacyFormat(data: any): SwotData {
    if (!data)
      return {
        strengths: readonly ? [] : [{ text: "", actionPlan: "" }],
        weaknesses: readonly ? [] : [{ text: "", actionPlan: "" }],
        opportunities: readonly ? [] : [{ text: "", actionPlan: "" }],
        threats: readonly ? [] : [{ text: "", actionPlan: "" }],
      };

    // Si c'est déjà le nouveau format
    if (
      data.strengths &&
      data.strengths[0] &&
      typeof data.strengths[0] === "object"
    ) {
      return data;
    }

    // Convertir l'ancien format (array de strings)
    return {
      strengths: (data.strengths || []).map((text: string) => ({
        text,
        actionPlan: "",
      })),
      weaknesses: (data.weaknesses || []).map((text: string) => ({
        text,
        actionPlan: "",
      })),
      opportunities: (data.opportunities || []).map((text: string) => ({
        text,
        actionPlan: "",
      })),
      threats: (data.threats || []).map((text: string) => ({
        text,
        actionPlan: "",
      })),
    };
  }

  // Structure SWOT avec plans d'action
  let swot: SwotData = convertLegacyFormat(swotData);

  // Initialiser les plans d'action existants au chargement uniquement
  let initialized: boolean = false;
  $: {
    if (swot && !initialized) {
      const newActiveActionPlans = new Set<string>();
      Object.entries(swot).forEach(([category, items]) => {
        items.forEach((item: any, index: number) => {
          if (item.actionPlan && item.actionPlan.trim() !== "") {
            newActiveActionPlans.add(`${category}-${index}`);
          }
        });
      });
      activeActionPlans = newActiveActionPlans;
      initialized = true;
    }
  }

  // Mettre à jour swotData quand swot change (seulement en mode édition)
  $: if (!readonly) {
    swotData = swot;
  }

  // Pas de sauvegarde automatique - sauvegarde manuelle uniquement

  const addItem = (category: SwotCategory) => {
    if (readonly) return;
    swot[category] = [...swot[category], { text: "", actionPlan: "" }];
    // Pas de sauvegarde automatique pour l'ajout d'un élément vide
  };

  const removeItem = (category: SwotCategory, index: number) => {
    if (readonly || swot[category].length <= 1) return;
    swot[category] = swot[category].filter((_, i) => i !== index);
    // Pas de sauvegarde automatique
  };

  const handleSave = () => {
    if (readonly) return;
    // Filtrer les éléments vides
    const cleanedSwot = {
      strengths: swot.strengths.filter((item: any) => item.text.trim() !== ""),
      weaknesses: swot.weaknesses.filter(
        (item: any) => item.text.trim() !== "",
      ),
      opportunities: swot.opportunities.filter(
        (item: any) => item.text.trim() !== "",
      ),
      threats: swot.threats.filter((item: any) => item.text.trim() !== ""),
    };

    dispatch("save", cleanedSwot);
  };

  // Fonction de sauvegarde manuelle (appelée uniquement par les actions utilisateur)
  export const triggerSave = () => {
    if (readonly) return;
    dispatch("save", swot);
  };

  // Supprimer un plan d'action
  const clearActionPlan = (category: SwotCategory, index: number) => {
    const key = `${category}-${index}`;

    // Vider le contenu d'abord
    swot[category][index].actionPlan = "";

    // Supprimer de la liste des plans d'action actifs
    activeActionPlans.delete(key);
    activeActionPlans = new Set(activeActionPlans); // Forcer la réactivité
  };

  // Ajouter un plan d'action
  const focusActionPlan = (category: SwotCategory, index: number) => {
    const key = `${category}-${index}`;
    logger.debug($_("common.actions.create"), { key });

    // Ajouter à la liste des plans d'action actifs
    activeActionPlans.add(key);
    activeActionPlans = new Set(activeActionPlans); // Forcer la réactivité
    logger.debug($_("domains.swot.fields.actionPlan"), [...activeActionPlans]);

    // Initialiser le plan d'action avec un espace pour éviter qu'il soit considéré comme vide
    swot[category][index].actionPlan = " ";
    logger.debug($_("domains.swot.fields.actionPlan"));

    // Focus sur le textarea après un court délai pour laisser le DOM se mettre à jour
    setTimeout(() => {
      // Chercher le textarea du plan d'action spécifique
      const targetTextarea = document.querySelector(
        `textarea[data-action-plan="${key}"]`,
      ) as HTMLTextAreaElement;
      if (targetTextarea) {
        // Vider l'espace initial et mettre le focus
        targetTextarea.value = "";
        swot[category][index].actionPlan = "";
        targetTextarea.focus();
        logger.debug($_("common.actions.edit"));
      }
    }, 100);
  };

  $: categories = [
    {
      key: "strengths" as SwotCategory,
      title: $_("domains.swot.categories.strengths"),
      subtitle: "Strengths",
      description: $_("domains.swot.descriptions.strengths"),
      icon: "plus-circle",
      color: "text-green-700",
      bgColor: "bg-green-50/50",
      borderColor: "border-green-200",
      postItColor: "bg-green-100 border-green-300",
      hoverColor: "hover:bg-green-50",
      actionLabel: $_("domains.swot.form.commentExploiterCetteForce"),
    },
    {
      key: "weaknesses" as SwotCategory,
      title: $_("domains.swot.categories.weaknesses"),
      subtitle: "Weaknesses",
      description: $_("domains.swot.descriptions.weaknesses"),
      icon: "minus-circle",
      color: "text-red-700",
      bgColor: "bg-red-50/50",
      borderColor: "border-red-200",
      postItColor: "bg-red-100 border-red-300",
      hoverColor: "hover:bg-red-50",
      actionLabel: $_("domains.swot.form.commentCorrigerCetteFaibles"),
    },
    {
      key: "opportunities" as SwotCategory,
      title: $_("domains.swot.categories.opportunities"),
      subtitle: "Opportunities",
      description: $_("domains.swot.descriptions.opportunities"),
      icon: "arrow-trending-up",
      color: "text-blue-700",
      bgColor: "bg-blue-50/50",
      borderColor: "border-blue-200",
      postItColor: "bg-blue-100 border-blue-300",
      hoverColor: "hover:bg-blue-50",
      actionLabel: $_("domains.swot.fields.actionPlan"),
    },
    {
      key: "threats" as SwotCategory,
      title: $_("domains.swot.categories.threats"),
      subtitle: "Threats",
      description: $_("domains.swot.descriptions.threats"),
      icon: "error",
      color: "text-orange-700",
      bgColor: "bg-orange-50/50",
      borderColor: "border-orange-200",
      postItColor: "bg-orange-100 border-orange-300",
      hoverColor: "hover:bg-orange-50",
      actionLabel: $_("domains.swot.fields.actionPlan"),
    },
  ];

  // Gestion des narratives
  let showNarratives: boolean = false;

  // Fonction pour basculer l'affichage des narratives
  const toggleNarratives = () => {
    showNarratives = !showNarratives;
  };

  // Callback quand un narrative est généré
  const handleNarrativeGenerated = (narrative: Narrative) => {
    dispatch("narrativeGenerated", narrative);
  };

  // Vérifier si le SWOT est suffisamment rempli pour générer un narrative
  $: canGenerateNarrative =
    swot &&
    Object.values(swot).some((category: any) =>
      category.some((item: any) => item.text.trim() !== ""),
    );

  // Cleanup
  onDestroy(() => {
    // Pas de cleanup nécessaire
  });

  // Auto-generated variable declarations to fix TypeScript errors
  let error: string | null = null;
  let actions: any[] = [];
</script>

<div class="space-y-6">
  <!-- Header avec actions -->
  {#if !readonly && businessPlanId && showNarrativesButton}
    <div class="flex justify-between items-center mb-6">
      <div>
        <h2 class="text-2xl font-bold text-gray-900">
          {$_("domains.swot.title")}
        </h2>
        <p class="text-gray-600 mt-1">
          Analysez les forces, faiblesses, opportunités et menaces
        </p>
      </div>

      <div class="flex gap-3">
        <button
          class="btn btn-outline shadow-none"
          on:click={toggleNarratives}
          disabled={!canGenerateNarrative}
          aria-label={canGenerateNarrative
            ? "Afficher/masquer les narratives"
            : $_("domains.swot.form.complTezLAnalyseSwotPour_")}
        >
          <Icon name={showNarratives ? "eye-slash" : "document"} size="sm" />
          {showNarratives
            ? $_("common.actions.close")
            : $_("domains.narratives.title")}
          {#if canGenerateNarrative}
            <span class="badge badge-primary badge-sm ml-1">IA</span>
          {/if}
        </button>
      </div>
    </div>
  {/if}

  <!-- SWOT Grid avec UX améliorée -->
  <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    {#each categories as category}
      <div class="card {category.bgColor} {category.borderColor} border">
        <div class="card-body">
          <!-- Header de catégorie avec actions -->
          <div class="flex items-center justify-between mb-4">
            <div class="flex items-center gap-2">
              <Icon name={category.icon} size="lg" className={category.color} />
              <div>
                <h3 class="font-semibold {category.color} text-base">
                  {category.title}
                </h3>
              </div>
            </div>

            {#if !readonly}
              <div class="flex gap-1">
                <button
                  aria-label="Action"
                  class="btn btn-ghost btn-sm"
                  on:click={() =>
                    (showHelp =
                      showHelp === category?.key ? null : category.key)}
                  title={$_("common.actions.help")}
                >
                  <Icon name="info" size="sm" />
                </button>
                <button
                  aria-label="Action"
                  class="btn btn-ghost btn-sm"
                  on:click={() => addItem(category.key)}
                  title={$_("common.actions.create")}
                >
                  <Icon name="plus" size="sm" />
                </button>
              </div>
            {/if}
          </div>

          <!-- Conseils contextuels -->
          {#if !readonly && showHelp === category.key}
            <div
              class="mb-4 p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm"
            >
              <p class="font-medium text-gray-900 mb-2">
                {category.description}
              </p>
              <ul class="list-disc list-inside space-y-1 text-gray-700">
                {#if category.key === "strengths"}
                  <li>{$_("domains.swot.examples.strengths.uniqueSkills")}</li>
                  <li>{$_("domains.swot.examples.strengths.financialResources")}</li>
                  <li>{$_("domains.swot.examples.strengths.techAdvantages")}</li>
                  <li>{$_("domains.swot.examples.strengths.strongBrand")}</li>
                {:else if category.key === "weaknesses"}
                  <li>{$_("domains.swot.examples.weaknesses.lackResources")}</li>
                  <li>{$_("domains.swot.examples.weaknesses.inefficientProcesses")}</li>
                  <li>{$_("domains.swot.examples.weaknesses.unclearPositioning")}</li>
                  <li>{$_("domains.swot.examples.weaknesses.supplierDependency")}</li>
                {:else if category.key === "opportunities"}
                  <li>{$_("domains.swot.examples.opportunities.clientNeeds")}</li>
                  <li>{$_("domains.swot.examples.opportunities.emergingTech")}</li>
                  <li>{$_("domains.swot.examples.opportunities.regulatoryChanges")}</li>
                  <li>{$_("domains.swot.examples.opportunities.strategicPartnerships")}</li>
                {:else if category.key === "threats"}
                  <li>{$_("domains.swot.examples.threats.increasedCompetition")}</li>
                  <li>{$_("domains.swot.examples.threats.marketEvolution")}</li>
                  <li>{$_("domains.swot.examples.threats.economicRisks")}</li>
                  <li>{$_("domains.swot.examples.threats.disruptiveTech")}</li>
                {/if}
              </ul>
            </div>
          {/if}

          <!-- Post-it style items -->
          <div class="space-y-3">
            {#each swot[category.key] as item, index}
              {#if readonly && item.text.trim() === ""}
                <!-- Skip empty items in readonly mode -->
              {:else}
                <div
                  class="relative {category.postItColor} border rounded-lg {readonly
                    ? 'shadow-sm'
                    : 'shadow-xs'} {category.hoverColor} transition-all duration-200 group"
                >
                  <!-- Contenu principal -->
                  <div class="p-3">
                    {#if readonly}
                      <div class="text-sm leading-relaxed font-medium">
                        {item.text}
                      </div>

                      <!-- Plan d'action en post-it superposé (lecture seule) -->
                      {#if item.actionPlan && item.actionPlan.trim()}
                        <div
                          class="absolute -bottom-1 -right-1 max-w-[65%] bg-yellow-100 border border-yellow-300 rounded-md p-2 shadow-lg transform rotate-2 z-10 hover:rotate-0 transition-transform duration-200"
                        >
                          <div class="flex items-start gap-1">
                            <Icon
                              name="paper-airplane"
                              size="xs"
                              className="text-yellow-700 mt-0.5 flex-shrink-0"
                            />
                            <div class="flex-1">
                              <div
                                class="text-xs text-yellow-800 leading-tight font-medium"
                              >
                                {item.actionPlan}
                              </div>
                            </div>
                          </div>
                          <!-- Ombre portée pour l'effet de superposition -->
                          <div
                            class="absolute inset-0 bg-black opacity-10 rounded-md transform translate-x-0.5 translate-y-0.5 -z-10"
                          ></div>
                        </div>
                      {/if}
                    {:else}
                      <!-- Mode édition -->
                      <div class="relative">
                        <!-- Élément principal -->
                        <textarea
                          bind:value={swot[category.key][index].text}
                          class="w-full bg-transparent border-none resize-none text-sm leading-relaxed placeholder-gray-500 focus:outline-none font-medium pr-8 min-h-[50px]"
                          placeholder={$_(
                            "common.forms.placeholder.description",
                          )}
                          rows="2"
                        ></textarea>

                        <!-- Actions sur l'élément principal -->
                        <div
                          class="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <!-- Bouton pour ajouter un plan d'action -->
                          {#if !activeActionPlans.has(`${category.key}-${index}`)}
                            <button
                              aria-label="Action"
                              class="btn btn-ghost btn-xs text-blue-600"
                              on:click={() =>
                                focusActionPlan(category.key, index)}
                              title={$_("domains.swot.fields.actionPlan")}
                            >
                              <Icon name="plus" size="xs" />
                            </button>
                          {/if}

                          <!-- Bouton supprimer -->
                          {#if swot[category.key].length > 1}
                            <button
                              aria-label="Action"
                              class="btn btn-ghost btn-xs text-error"
                              on:click={() => removeItem(category.key, index)}
                              title={$_("domains.swot.actions.deleteItem")}
                            >
                              <Icon name="trash" size="xs" />
                            </button>
                          {/if}
                        </div>

                        <!-- Plan d'action en post-it gris (mode édition) -->
                        {#if activeActionPlans.has(`${category.key}-${index}`)}
                          <div class="mt-2">
                            <div
                              class="bg-gradient-to-br from-slate-50 to-slate-100 border border-slate-300 rounded-md-shadow-sm relative-overflow-hidden"
                            >
                              <!-- En-tête avec fond blanc et liseré -->
                              <div
                                class="flex items-center justify-between gap-1 bg-gradient-to-r from-white to-slate-50 px-2 py-1 border-b border-slate-200"
                              >
                                <div class="flex items-center gap-1">
                                  <Icon
                                    name="paper-airplane"
                                    size="xs"
                                    className="text-blue-600 flex-shrink-0"
                                  />
                                  <span
                                    class="text-xs font-medium text-slate-700"
                                    >{$_(
                                      "domains.swot.fields.actionPlan",
                                    )}</span
                                  >
                                </div>
                                <button
                                  aria-label="Action"
                                  class="btn btn-ghost btn-xs text-slate-500 p-0 h-auto min-h-0 opacity-60 hover:opacity-100 hover:text-red-500"
                                  on:click={() =>
                                    clearActionPlan(category.key, index)}
                                  title={$_("common.actions.delete")}
                                >
                                  <Icon name="x-mark" size="xs" />
                                </button>
                              </div>
                              <!-- Zone de saisie -->
                              <div class="p-2">
                                <textarea
                                  bind:value={
                                    swot[category.key][index].actionPlan
                                  }
                                  data-action-plan="{category.key}-{index}"
                                  class="w-full bg-transparent border-none resize-none text-xs leading-tight placeholder-slate-400 focus:outline-none text-slate-800 font-medium min-h-[30px]"
                                  placeholder={category.actionLabel}
                                  rows="2"
                                ></textarea>
                              </div>
                            </div>
                          </div>
                        {/if}
                      </div>
                    {/if}
                  </div>
                </div>
              {/if}
            {/each}

            <!-- Message si vide en mode readonly -->
            {#if readonly && swot[category.key].filter((item: any) => item.text.trim() !== "").length === 0}
              <div class="text-center py-8 text-gray-400">
                <Icon
                  name={category.icon}
                  size="sm"
                  className="mx-auto mb-2 opacity-50"
                />
                <p class="text-sm">{$_("domains.swot.messages.noItems")}</p>
              </div>
            {/if}
          </div>
        </div>
      </div>
    {/each}
  </div>
</div>
