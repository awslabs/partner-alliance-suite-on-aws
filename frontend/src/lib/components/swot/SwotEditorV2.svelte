<script lang="ts">
  import { onDestroy, createEventDispatcher } from "svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { NarrativeBlock } from "$lib/components/narrative";
  import type { SwotData, SwotCategory } from "$lib/types/swot.types";
  import type { Narrative } from "$lib/types";
  import { logger } from "$lib/utils/logger";


  export let swotData: SwotData | null = null;
  export let readonly = false;
  export let businessPlanId: string | null = null;
  export let showNarrativesButton = false;
  export const businessPlanTitle: string = "";

  // Événements
  const dispatch = createEventDispatcher<{
    save: SwotData;
    narrativeGenerated: Narrative;
  }>();

  // État pour les connexions
  let connections: Array<{
    id: string;
    sourceCategory: SwotCategory;
    sourceIndex: number;
    targetCategory: SwotCategory;
    targetIndex: number;
    createdAt: string;
  }> = [];

  // État pour l'UX
  let showHelp: SwotCategory | null = null;
  let activeActionPlans: Set<string> = new Set();
  let isConnecting = false;
  let connectingFrom: { category: SwotCategory; index: number } | null = null;
  let connectionTargets: Array<{ category: SwotCategory; index: number }> = [];

  // Référence au conteneur
  let boardElement: HTMLElement;

  // Fonction pour convertir l'ancien format
  function convertLegacyFormat(data: any): SwotData {
    if (!data)
      return {
        strengths: readonly ? [] : [{ text: "", actionPlan: "" }],
        weaknesses: readonly ? [] : [{ text: "", actionPlan: "" }],
        opportunities: readonly ? [] : [{ text: "", actionPlan: "" }],
        threats: readonly ? [] : [{ text: "", actionPlan: "" }],
      };

    if (
      data.strengths &&
      data.strengths[0] &&
      typeof data.strengths[0] === "object"
    ) {
      return data;
    }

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

  // Initialiser les plans d'action existants
  let initialized = false;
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

  // Mettre à jour swotData quand swot change
  $: if (!readonly) {
    swotData = swot;
  }

  // Gestion des connexions
  function generateConnectionId(): string {
    return Math.random().toString(36).substring(2, 11);
  }

  function startConnection(category: SwotCategory, index: number) {
    if (readonly) return;
    
    isConnecting = true;
    connectingFrom = { category, index };
    
    // Calculer les cibles possibles selon les règles SWOT
    connectionTargets = [];
    
    if (category === 'strengths') {
      // Forces peuvent se connecter aux Opportunités et Menaces
      swot.opportunities.forEach((_, i) => connectionTargets.push({ category: 'opportunities', index: i }));
      swot.threats.forEach((_, i) => connectionTargets.push({ category: 'threats', index: i }));
    } else if (category === 'weaknesses') {
      // Faiblesses peuvent se connecter aux Opportunités et Menaces
      swot.opportunities.forEach((_, i) => connectionTargets.push({ category: 'opportunities', index: i }));
      swot.threats.forEach((_, i) => connectionTargets.push({ category: 'threats', index: i }));
    } else if (category === 'opportunities') {
      // Opportunités peuvent se connecter aux Forces et Faiblesses
      swot.strengths.forEach((_, i) => connectionTargets.push({ category: 'strengths', index: i }));
      swot.weaknesses.forEach((_, i) => connectionTargets.push({ category: 'weaknesses', index: i }));
    } else if (category === 'threats') {
      // Menaces peuvent se connecter aux Forces et Faiblesses
      swot.strengths.forEach((_, i) => connectionTargets.push({ category: 'strengths', index: i }));
      swot.weaknesses.forEach((_, i) => connectionTargets.push({ category: 'weaknesses', index: i }));
    }
    
    logger.debug($t('domains.demarrageConnexionSwot'), { 
      from: { category, index }, 
      possibleTargets: connectionTargets.length 
    });
  }

  function createConnection(targetCategory: SwotCategory, targetIndex: number) {
    if (!connectingFrom || readonly) return;
    
    // Vérifier que la connexion n'existe pas déjà
    const existingConnection = connectingFrom ? connections.find(c => 
      c.sourceCategory === connectingFrom!.category &&
      c.sourceIndex === connectingFrom!.index &&
      c.targetCategory === targetCategory &&
      c.targetIndex === targetIndex
    ) : null;
    
    if (existingConnection) {
      alert('Cette connexion existe déjà');
      cancelConnection();
      return;
    }
    
    const newConnection = {
      id: generateConnectionId(),
      sourceCategory: connectingFrom.category,
      sourceIndex: connectingFrom.index,
      targetCategory,
      targetIndex,
      createdAt: new Date().toISOString()
    };
    
    connections = [...connections, newConnection];
    logger.debug($t('domains.connexionSwotCreee'), newConnection);
    
    cancelConnection();
  }

  function cancelConnection() {
    isConnecting = false;
    connectingFrom = null;
    connectionTargets = [];
  }

  function removeConnection(connectionId: string) {
    if (readonly) return;
    connections = connections.filter(c => c.id !== connectionId);
  }

  function isValidConnectionTarget(category: SwotCategory, index: number): boolean {
    if (!isConnecting || !connectingFrom) return false;
    return connectionTargets.some(target => 
      target.category === category && target.index === index
    );
  }

  // Gestion des éléments SWOT
  const addItem = (category: SwotCategory) => {
    if (readonly) return;
    swot[category] = [...swot[category], { text: "", actionPlan: "" }];
  };

  const removeItem = (category: SwotCategory, index: number) => {
    if (readonly || swot[category].length <= 1) return;
    
    // Supprimer les connexions liées à cet élément
    connections = connections.filter(c => 
      !(c.sourceCategory === category && c.sourceIndex === index) &&
      !(c.targetCategory === category && c.targetIndex === index)
    );
    
    swot[category] = swot[category].filter((_, i) => i !== index);
  };

  const handleSave = () => {
    if (readonly) return;
    const cleanedSwot = {
      strengths: swot.strengths.filter((item) => item.text.trim() !== ""),
      weaknesses: swot.weaknesses.filter((item) => item.text.trim() !== ""),
      opportunities: swot.opportunities.filter((item) => item.text.trim() !== ""),
      threats: swot.threats.filter((item) => item.text.trim() !== ""),
    };
    dispatch("save", cleanedSwot);
  };

  const triggerSave = () => {
    if (readonly) return;
    dispatch("save", swot);
  };

  // Gestion des plans d'action
  const clearActionPlan = (category: SwotCategory, index: number) => {
    const key = `${category}-${index}`;
    swot[category][index].actionPlan = "";
    activeActionPlans.delete(key);
    activeActionPlans = new Set(activeActionPlans);
  };

  const focusActionPlan = (category: SwotCategory, index: number) => {
    const key = `${category}-${index}`;
    activeActionPlans.add(key);
    activeActionPlans = new Set(activeActionPlans);
    swot[category][index].actionPlan = " ";

    setTimeout(() => {
      const targetTextarea = document.querySelector(
        `textarea[data-action-plan="${key}"]`,
      ) as HTMLTextAreaElement;
      if (targetTextarea) {
        targetTextarea.value = "";
        swot[category][index].actionPlan = "";
        targetTextarea.focus();
      }
    }, 100);
  };

  // Configuration des catégories
  const categories = [
    {
      key: "strengths" as SwotCategory,
      title: "Forces",
      subtitle: "Strengths",
      description: "Facteurs internes positifs",
      icon: "plus-circle",
      color: "text-green-700",
      bgColor: "bg-green-50/50",
      borderColor: "border-green-200",
      postItColor: "bg-green-100 border-green-300",
      hoverColor: "hover:bg-green-50",
      actionLabel: "Comment exploiter cette force ?",
      connectionColor: "text-green-500",
    },
    {
      key: "weaknesses" as SwotCategory,
      title: "Faiblesses",
      subtitle: "Weaknesses",
      description: $t('common.facteursInternesNegatifs'),
      icon: "minus-circle",
      color: "text-red-700",
      bgColor: "bg-red-50/50",
      borderColor: "border-red-200",
      postItColor: "bg-red-100 border-red-300",
      hoverColor: "hover:bg-red-50",
      actionLabel: "Comment corriger cette faiblesse ?",
      connectionColor: "text-red-500",
    },
    {
      key: "opportunities" as SwotCategory,
      title: $t('common.opportunites'),
      subtitle: "Opportunities",
      description: "Facteurs externes positifs",
      icon: "arrow-trending-up",
      color: "text-blue-700",
      bgColor: "bg-blue-50/50",
      borderColor: "border-blue-200",
      postItColor: "bg-blue-100 border-blue-300",
      hoverColor: "hover:bg-blue-50",
      actionLabel: $t('common.commentSaisirCetteOpportunite'),
      connectionColor: "text-blue-500",
    },
    {
      key: "threats" as SwotCategory,
      title: "Risques",
      subtitle: "Threats",
      description: $t('common.facteursExternesNegatifs'),
      icon: "error",
      color: "text-orange-700",
      bgColor: "bg-orange-50/50",
      borderColor: "border-orange-200",
      postItColor: "bg-orange-100 border-orange-300",
      hoverColor: "hover:bg-orange-50",
      actionLabel: $t('common.commentSeProtegerDeCetteMenace'),
      connectionColor: "text-orange-500",
    },
  ];

  // Gestion des narratives
  let showNarratives = false;

  const toggleNarratives = () => {
    showNarratives = !showNarratives;
  };

  const handleNarrativeGenerated = (narrative: Narrative) => {
    dispatch("narrativeGenerated", narrative);
  };

  $: canGenerateNarrative =
    swot &&
    Object.values(swot).some((category) =>
      category.some((item: any) => item.text.trim() !== ""),
    );

  onDestroy(() => {
    // Cleanup si nécessaire
  });
</script>

<div class="space-y-6" bind:this={boardElement}>
  <!-- Header avec actions -->
  {#if !readonly && businessPlanId && showNarrativesButton}
    <div class="flex justify-between items-center mb-6">
      <div>
        <h2 class="text-2xl font-bold text-gray-900">Analyse SWOT V2</h2>
        <p class="text-gray-600 mt-1">
          Analysez les forces, faiblesses, opportunités et menaces avec connexions visuelles
        </p>
      </div>

      <div class="flex gap-3">
        <button
          class="btn btn-outline shadow-none"
          on:click={toggleNarratives}
          disabled={!canGenerateNarrative}
          title={canGenerateNarrative
            ? "Afficher/masquer les narratives"
            : "Complétez l'analyse SWOT pour générer des narratives"}
        >
          <Icon name={showNarratives ? "eye-slash" : "document"} size="sm" />
          {showNarratives ? "Masquer" : $t('domains.narratives')}
          {#if canGenerateNarrative}
            <span class="badge badge-primary badge-sm ml-1">IA</span>
          {/if}
        </button>
      </div>
    </div>
  {/if}

  <!-- Stats des connexions -->
  {#if !readonly}
    <div class="stats shadow mb-6">
      <div class="stat">
        <div class="stat-title">Éléments SWOT</div>
        <div class="stat-value text-primary">
          {Object.values(swot).reduce((acc, items) => acc + items.filter((item: any) => item.text.trim() !== '').length, 0)}
        </div>
        <div class="stat-desc">Éléments définis</div>
      </div>
      <div class="stat">
        <div class="stat-title">Connexions</div>
        <div class="stat-value text-secondary">{connections.length}</div>
        <div class="stat-desc">Relations stratégiques</div>
      </div>
      <div class="stat">
        <div class="stat-title">Plans d'action</div>
        <div class="stat-value text-success">{activeActionPlans.size}</div>
        <div class="stat-desc">Actions définies</div>
      </div>
    </div>
  {/if}

  <!-- SWOT Grid avec connexions -->
  <div class="relative">
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {#each categories as category}
        <div class="card {category.bgColor} {category.borderColor} border relative z-20">
          <div class="card-body">
            <!-- Header de catégorie -->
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
                    class="btn btn-ghost btn-sm"
                    on:click={() =>
                      (showHelp =
                        showHelp === category.key ? null : category.key)}
                    title="Voir les conseils"
                  >
                    <Icon name="info" size="sm" />
                  </button>
                  <button
                    class="btn btn-ghost btn-sm"
                    on:click={() => addItem(category.key)}
                    title=$t('common.ajouterUnElement')
                  >
                    <Icon name="plus" size="sm" />
                  </button>
                </div>
              {/if}
            </div>

            <!-- Conseils contextuels -->
            {#if !readonly && showHelp === category.key}
              <div class="mb-4 p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm">
                <p class="font-medium text-gray-900 mb-2">
                  {category.description}
                </p>
                <ul class="list-disc list-inside space-y-1 text-gray-700">
                  {#if category.key === "strengths"}
                    <li>Compétences uniques de l'équipe</li>
                    <li>Ressources financières disponibles</li>
                    <li>Avantages technologiques</li>
                    <li>Réputation et marque forte</li>
                  {:else if category.key === "weaknesses"}
                    <li>Manque de ressources ou compétences</li>
                    <li>Processus inefficaces</li>
                    <li>Positionnement peu clair</li>
                    <li>Dépendance à des fournisseurs</li>
                  {:else if category.key === "opportunities"}
                    <li>Évolution des besoins clients</li>
                    <li>Nouvelles technologies émergentes</li>
                    <li>Changements réglementaires favorables</li>
                    <li>Partenariats stratégiques possibles</li>
                  {:else if category.key === "threats"}
                    <li>Concurrence accrue</li>
                    <li>Évolution défavorable du marché</li>
                    <li>Risques économiques ou politiques</li>
                    <li>Changements technologiques disruptifs</li>
                  {/if}
                </ul>
              </div>
            {/if}

            <!-- Post-it style items avec ports de connexion -->
            <div class="space-y-3">
              {#each swot[category.key] as item, index}
                {#if readonly && item.text.trim() === ""}
                  <!-- Skip empty items in readonly mode -->
                {:else}
                  <div
                    class="relative {category.postItColor} border rounded-lg shadow-xs {category.hoverColor} transition-all duration-200 group"
                    data-swot-item="{category.key}-{index}"
                  >
                    <!-- Port de connexion (sortie à droite) -->
                    {#if !readonly && item.text.trim() !== ""}
                      <button
                        class="absolute -right-2 top-1/2 transform -translate-y-1/2 w-4 h-4 rounded-full border-2 border-white shadow-sm transition-all duration-200 z-30
                          {isConnecting && connectingFrom?.category === category.key && connectingFrom?.index === index
                            ? 'bg-orange-500 border-orange-600 scale-110'
                            : category.connectionColor.replace('text-', 'bg-')} 
                          hover:scale-110 hover:shadow-md"
                        on:click|stopPropagation={() => startConnection(category.key, index)}
                        title={$t('actions.creerUneConnexion')}
                        aria-label$t('actions.creerUneConnexion')
                      >
                      </button>
                    {/if}

                    <!-- Port de connexion (entrée à gauche) -->
                    {#if !readonly && item.text.trim() !== "" && isValidConnectionTarget(category.key, index)}
                      <button
                        class="absolute -left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 bg-green-500 border-2 border-white rounded-full shadow-sm hover:scale-110 transition-all duration-200 z-30 animate-pulse"
                        on:click|stopPropagation={() => createConnection(category.key, index)}
                        title="Connecter ici"
                        aria-label="Connecter ici"
                      >
                      </button>
                    {/if}

                    <!-- Contenu principal -->
                    <div class="p-3">
                      {#if readonly}
                        <div class="text-sm leading-relaxed font-medium">
                          {item.text}
                        </div>

                        <!-- Plan d'action en post-it superposé (lecture seule) -->
                        {#if item.actionPlan && item.actionPlan.trim()}
                          <div class="absolute -bottom-1 -right-1 max-w-[65%] bg-yellow-100 border border-yellow-300 rounded-md p-2 shadow-lg transform rotate-2 z-10 hover:rotate-0 transition-transform duration-200">
                            <div class="flex items-start gap-1">
                              <Icon
                                name="paper-airplane"
                                size="xs"
                                className="text-yellow-700 mt-0.5 flex-shrink-0"
                              />
                              <div class="flex-1">
                                <div class="text-xs text-yellow-800 leading-tight font-medium">
                                  {item.actionPlan}
                                </div>
                              </div>
                            </div>
                            <div class="absolute inset-0 bg-black opacity-10 rounded-md transform translate-x-0.5 translate-y-0.5 -z-10"></div>
                          </div>
                        {/if}
                      {:else}
                        <!-- Mode édition -->
                        <div class="relative">
                          <!-- Élément principal -->
                          <textarea
                            bind:value={swot[category.key][index].text}
                            class="w-full bg-transparent border-none resize-none text-sm leading-relaxed placeholder-gray-500 focus:outline-none font-medium pr-8 min-h-[50px]"
                            placeholder={$t('common.decrivezUnElement')}
                            rows="2"
                          ></textarea>

                          <!-- Actions sur l'élément principal -->
                          <div class="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <!-- Bouton pour ajouter un plan d'action -->
                            {#if !activeActionPlans.has(`${category.key}-${index}`)}
                              <button
                                class="btn btn-ghost btn-xs text-blue-600"
                                on:click={() => focusActionPlan(category.key, index)}
                                title=$t('common.ajouterUnPlanDAction')
                              >
                                <Icon name="plus" size="xs" />
                              </button>
                            {/if}

                            <!-- Bouton supprimer -->
                            {#if swot[category.key].length > 1}
                              <button
                                class="btn btn-ghost btn-xs text-error"
                                on:click={() => removeItem(category.key, index)}
                                title=$t('actions.supprimerCetElement')
                              >
                                <Icon name="trash" size="xs" />
                              </button>
                            {/if}
                          </div>

                          <!-- Plan d'action en post-it gris (mode édition) -->
                          {#if activeActionPlans.has(`${category.key}-${index}`)}
                            <div class="mt-2">
                              <div class="bg-gradient-to-br from-slate-50 to-slate-100 border border-slate-300 rounded-md shadow-sm relative overflow-hidden">
                                <!-- En-tête avec fond blanc et liseré -->
                                <div class="flex items-center justify-between gap-1 bg-gradient-to-r from-white to-slate-50 px-2 py-1 border-b border-slate-200">
                                  <div class="flex items-center gap-1">
                                    <Icon
                                      name="paper-airplane"
                                      size="xs"
                                      className="text-blue-600 flex-shrink-0"
                                    />
                                    <span class="text-xs font-medium text-slate-700">Plan d'action</span>
                                  </div>
                                  <button
                                    class="btn btn-ghost btn-xs text-slate-500 p-0 h-auto min-h-0 opacity-60 hover:opacity-100 hover:text-red-500"
                                    on:click={() => clearActionPlan(category.key, index)}
                                    title=$t('actions.supprimerLePlanDAction')
                                  >
                                    <Icon name="x-mark" size="xs" />
                                  </button>
                                </div>
                                <!-- Zone de saisie -->
                                <div class="p-2">
                                  <textarea
                                    bind:value={swot[category.key][index].actionPlan}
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
              {#if readonly && swot[category.key].filter((item) => item.text.trim() !== "").length === 0}
                <div class="text-center py-8 text-gray-400">
                  <Icon
                    name={category.icon}
                    size="sm"
                    className="mx-auto mb-2 opacity-50"
                  />
                  <p class="text-sm">Aucun élément défini</p>
                </div>
              {/if}
            </div>
          </div>
        </div>
      {/each}
    </div>

    <!-- TODO: Réintégrer les connexions SWOT si nécessaire -->
  </div>
</div>

<!-- Indicateur de mode connexion -->
{#if isConnecting}
  <div class="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 bg-orange-500 text-white px-4 py-2 rounded-lg shadow-lg">
    <div class="flex items-center gap-2">
      <Icon name="link" size="sm" />
      <span>Mode connexion SWOT - Cliquez sur un élément cible ou annulez</span>
      <button 
        class="btn btn-xs btn-ghost text-white hover:bg-orange-600"
        on:click={cancelConnection}
      >
        <Icon name="x" size="sm" />
      </button>
    </div>
  </div>
{/if}