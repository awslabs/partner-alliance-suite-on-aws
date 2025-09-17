<script lang="ts">
  import { createEventDispatcher, onMount } from "svelte";
  import type {
    CellContent,
    LinkedEntity,
    CustomTextItem,
  } from "$lib/types/solution-matrix";
  import type {
    PackagedOffering,
    CustomerReference,
  } from "$lib/types/domains.types";
  import { packagedOfferingsService } from "$lib/services/packaged-offerings.service";
  import { customerReferencesService } from "$lib/services/customer-references.service";
  import { logger } from "$lib/utils/logger";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { _, translate } from '$lib/i18n';

  export let content: CellContent;
  export let verticalIndex: number;
  export let horizontalIndex: number;
  export let readonly = false;

  let isEditing = false;
  let editingText = "";
  let showAddMenu = false;
  let editingTextId: string | null = null;
  let isAddingOffering = false;
  let isAddingReference = false;
  let loadingOfferings = false;
  let loadingReferences = false;
  let availableOfferings: PackagedOffering[] = [];
  let availableReferences: CustomerReference[] = [];
  let referenceSearchQuery = "";

  const dispatch = createEventDispatcher<{
    update: {
      verticalIndex: number;
      horizontalIndex: number;
      content: CellContent;
    };
  }>();

  onMount(async () => {
    await loadActivePackagedOfferings();
  });

  async function loadActivePackagedOfferings() {
    try {
      loadingOfferings = true;
      const response = await packagedOfferingsService.getPackagedOfferings({
        status: "active",
        limit: 100,
      });

      if (response.success && response.data) {
        availableOfferings = response.data;
      }
    } catch (error) {
      logger.error($t('states.erreurLorsDuChargementDesOffresPackagees'), { error });
      availableOfferings = [];
    } finally {
      loadingOfferings = false;
    }
  }

  async function searchCustomerReferences(query: string) {
    if (!query || query.trim().length < 2) {
      availableReferences = [];
      return;
    }

    try {
      loadingReferences = true;
      const response = await customerReferencesService.getCustomerReferences({
        status: "active",
        limit: 50,
        search: query.trim(),
      });

      if (response.success && response.data) {
        availableReferences = response.data;
      } else {
        availableReferences = [];
      }
    } catch (error) {
      logger.error(
        $t('states.erreurLorsDeLaRechercheDesReferencesClients'),
        error,
        { query },
      );
      availableReferences = [];
    } finally {
      loadingReferences = false;
    }
  }

  function generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  function startEditing() {
    if (readonly) return;
    isEditing = true;
    showAddMenu = true;
  }

  function startEditingText(textItem?: CustomTextItem) {
    if (readonly) return;
    isEditing = true;
    if (textItem) {
      editingText = textItem.text;
      editingTextId = textItem.id;
    } else {
      editingText = "";
      editingTextId = null;
    }
    showAddMenu = false;
    isAddingOffering = false;
  }

  function startAddingOffering() {
    if (readonly) return;
    isEditing = true;
    showAddMenu = false;
    isAddingOffering = true;
    isAddingReference = false;
  }

  function startAddingReference() {
    if (readonly) return;
    isEditing = true;
    showAddMenu = false;
    isAddingOffering = false;
    isAddingReference = true;
    referenceSearchQuery = "";
    availableReferences = [];
  }

  function saveTextChanges() {
    if (editingText.trim() === "") {
      cancelEditing();
      return;
    }

    const updatedCustomTexts = [...(content?.customTexts || [])];

    if (editingTextId) {
      const index = updatedCustomTexts.findIndex(
        (item) => item.id === editingTextId,
      );
      if (index !== -1) {
        updatedCustomTexts[index] = {
          ...updatedCustomTexts[index],
          text: editingText.trim(),
        };
      }
    } else {
      const newTextItem: CustomTextItem = {
        id: generateId(),
        text: editingText.trim(),
        createdAt: new Date().toISOString(),
        createdBy: "current-user",
      };
      updatedCustomTexts.push(newTextItem);
    }

    const updatedContent: CellContent = {
      ...content,
      customTexts: updatedCustomTexts,
      lastUpdated: new Date().toISOString(),
      updatedBy: "current-user",
    };

    dispatch("update", {
      verticalIndex,
      horizontalIndex,
      content: updatedContent,
    });

    isEditing = false;
    showAddMenu = false;
    editingText = "";
    editingTextId = null;
  }

  function cancelEditing() {
    isEditing = false;
    editingText = "";
    showAddMenu = false;
    editingTextId = null;
    isAddingOffering = false;
    isAddingReference = false;
    referenceSearchQuery = "";
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      saveTextChanges();
    } else if (event.key === "Escape") {
      event.preventDefault();
      cancelEditing();
    }
  }

  function selectOffering(offering: PackagedOffering) {
    const isAlreadyAdded =
      content?.linkedOfferings?.some((linked) => linked.id === offering.id) ||
      false;
    if (isAlreadyAdded) {
      return;
    }

    const newOffering: LinkedEntity = {
      type: "packaged-offering",
      id: offering.id,
      displayName: offering.name,
      addedAt: new Date().toISOString(),
      addedBy: "current-user",
    };

    const updatedContent: CellContent = {
      ...content,
      linkedOfferings: [...(content?.linkedOfferings || []), newOffering],
      lastUpdated: new Date().toISOString(),
      updatedBy: "current-user",
    };

    dispatch("update", {
      verticalIndex,
      horizontalIndex,
      content: updatedContent,
    });

    isEditing = false;
    showAddMenu = false;
    isAddingOffering = false;
  }

  function selectReference(reference: CustomerReference) {
    const isAlreadyAdded =
      content?.linkedReferences?.some((linked) => linked.id === reference.id) ||
      false;
    if (isAlreadyAdded) {
      return;
    }

    const newReference: LinkedEntity = {
      type: "customer-reference",
      id: reference.id,
      displayName: `${reference.clientName} - ${reference.projectName}`,
      addedAt: new Date().toISOString(),
      addedBy: "current-user",
    };

    const updatedContent: CellContent = {
      ...content,
      linkedReferences: [...(content?.linkedReferences || []), newReference],
      lastUpdated: new Date().toISOString(),
      updatedBy: "current-user",
    };

    dispatch("update", {
      verticalIndex,
      horizontalIndex,
      content: updatedContent,
    });

    isEditing = false;
    showAddMenu = false;
    isAddingReference = false;
    referenceSearchQuery = "";
  }

  $: availableOfferingsFiltered = availableOfferings.filter(
    (offering) =>
      !(
        content?.linkedOfferings?.some((linked) => linked.id === offering.id) ||
        false
      ),
  );

  $: if (isAddingReference && referenceSearchQuery.trim().length >= 2) {
    searchCustomerReferences(referenceSearchQuery);
  } else if (isAddingReference && referenceSearchQuery.trim().length < 2) {
    availableReferences = [];
  }

  $: availableReferencesFiltered = availableReferences.filter((reference) => {
    const isAlreadyAdded =
      content?.linkedReferences?.some((linked) => linked.id === reference.id) ||
      false;
    return !isAlreadyAdded;
  });

  function removeCustomText(textId: string) {
    if (readonly) return;

    const updatedCustomTexts = (content?.customTexts || []).filter(
      (item) => item.id !== textId,
    );

    const updatedContent: CellContent = {
      ...content,
      customTexts: updatedCustomTexts,
      lastUpdated: new Date().toISOString(),
      updatedBy: "current-user",
    };

    dispatch("update", {
      verticalIndex,
      horizontalIndex,
      content: updatedContent,
    });
  }

  function removeLinkedEntity(
    type: "reference" | "offering",
    entityId: string,
  ) {
    if (readonly) return;

    const updatedContent: CellContent = { ...content };

    if (type === "reference") {
      updatedContent.linkedReferences = (
        content?.linkedReferences || []
      ).filter((ref) => ref.id !== entityId);
    } else {
      updatedContent.linkedOfferings = (content?.linkedOfferings || []).filter(
        (off) => off.id !== entityId,
      );
    }

    updatedContent.lastUpdated = new Date().toISOString();
    updatedContent.updatedBy = "current-user";

    dispatch("update", {
      verticalIndex,
      horizontalIndex,
      content: updatedContent,
    });
  }

  $: hasContent = !!(
    content?.customTexts?.length > 0 ||
    content?.linkedReferences?.length > 0 ||
    content?.linkedOfferings?.length > 0
  );
</script>

<div
  class="h-full min-h-[120px] flex flex-col relative group border-r border-b border-gray-100
            {readonly
    ? hasContent ? 'bg-transparent' : 'bg-transparent'
    : !hasContent
      ? 'hover:bg-white/10 cursor-pointer bg-transparent'
      : 'bg-transparent'}"
  on:click={hasContent || readonly ? null : startEditing}
  on:keydown={(e) =>
    (e.key === "Enter" || e.key === " ") &&
    !hasContent &&
    !readonly &&
    startEditing()}
  role={hasContent || readonly ? null : "button"}
  {...!hasContent && !readonly ? { tabindex: 0 } : {}}
>
  {#if isEditing}
    <div
      class="flex-1 p-3 flex flex-col gap-3"
      on:click|stopPropagation
      on:keydown|stopPropagation
      role="dialog"
      aria-label={$t('common.editionDuContenuDeLaCellule')}
      tabindex="-1"
    >
      {#if showAddMenu}
        <div class="flex flex-col gap-2">
          <h4 class="text-sm font-medium text-gray-700 mb-2">
            Ajouter un élément :
          </h4>

          <button
            type="button"
            class="w-full px-3 py-2 text-sm rounded border border-green-300 bg-green-50 text-green-700 hover:bg-green-100 transition-colors flex items-center gap-2"
            on:click|stopPropagation={startAddingReference}
          >
            <Icon name="users" size="sm" />
            Référence client
          </button>

          <button
            type="button"
            class="w-full px-3 py-2 text-sm rounded border border-purple-300 bg-purple-50 text-purple-700 hover:bg-purple-100 transition-colors flex items-center gap-2"
            on:click|stopPropagation={startAddingOffering}
          >
            <Icon name="cube" size="sm" />
            Offre packagée
          </button>

          <button
            type="button"
            class="w-full px-3 py-2 text-sm rounded border border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors flex items-center gap-2"
            on:click|stopPropagation={() => startEditingText()}
          >
            <Icon name="edit" size="sm" />
            Description libre
          </button>
        </div>

        <div class="flex gap-2 justify-end pt-2 border-t border-gray-200">
          <button
            type="button"
            on:click|stopPropagation={cancelEditing}
            class="px-3 py-1 bg-gray-600 text-white text-sm rounded hover:bg-gray-700 transition-colors"
          >
            Fermer
          </button>
        </div>
      {:else if isAddingOffering}
        <div class="flex flex-col gap-3">
          <h4 class="text-sm font-medium text-gray-700">
            Sélectionner une offre packagée :
          </h4>

          {#if loadingOfferings}
            <div class="text-center py-4 text-gray-500 text-sm">
              Chargement...
            </div>
          {:else if availableOfferingsFiltered.length > 0}
            <div class="max-h-48 overflow-y-auto space-y-2">
              {#each availableOfferingsFiltered as offering}
                <button
                  type="button"
                  class="w-full p-3 text-left border border-purple-200 rounded-lg hover:bg-purple-50 hover:border-purple-300 transition-colors"
                  on:click|stopPropagation={() => selectOffering(offering)}
                >
                  <div class="font-medium text-purple-900">{offering.name}</div>
                  <div class="text-xs text-purple-600">
                    {offering.description}
                  </div>
                </button>
              {/each}
            </div>
          {:else}
            <div class="text-center py-4 text-gray-500 text-sm">
              Aucune offre disponible
            </div>
          {/if}

          <div class="flex justify-end pt-2 border-t border-gray-200">
            <button
              type="button"
              on:click|stopPropagation={cancelEditing}
              class="px-3 py-1 bg-gray-600 text-white text-sm rounded hover:bg-gray-700 transition-colors"
            >
              Fermer
            </button>
          </div>
        </div>
      {:else if isAddingReference}
        <div class="flex flex-col gap-3">
          <h4 class="text-sm font-medium text-gray-700">
            Sélectionner une référence client :
          </h4>

          <div class="relative">
            <input
              type="text"
              bind:value={referenceSearchQuery}
              placeholder="Rechercher par client, projet, secteur..."
              class="w-full pl-8 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
            <Icon
              name="search"
              size="sm"
              className="absolute left-2.5 top-2.5 text-gray-400"
            />
          </div>

          {#if loadingReferences}
            <div class="text-center py-4 text-gray-500 text-sm">
              Chargement...
            </div>
          {:else if availableReferencesFiltered.length > 0}
            <div class="max-h-48 overflow-y-auto space-y-2">
              {#each availableReferencesFiltered as reference}
                <button
                  type="button"
                  class="w-full p-3 text-left border border-green-200 rounded-lg hover:bg-green-50 hover:border-green-300 transition-colors"
                  on:click|stopPropagation={() => selectReference(reference)}
                >
                  <div class="font-medium text-green-900">
                    {reference.clientName}
                  </div>
                  <div class="text-sm text-green-700">
                    {reference.projectName}
                  </div>
                  <div class="text-xs text-green-600 mt-1">
                    {reference.industry} • {reference.region}
                  </div>
                </button>
              {/each}
            </div>
          {:else}
            <div class="text-center py-4 text-gray-500 text-sm">
              {referenceSearchQuery.trim() !== ""
                ? $t('states.aucuneReferenceTrouvee')
                : $t('common.tapezAuMoins2CaracteresPourRechercher')}
            </div>
          {/if}

          <div class="flex justify-end pt-2 border-t border-gray-200">
            <button
              type="button"
              on:click|stopPropagation={cancelEditing}
              class="px-3 py-1 bg-gray-600 text-white text-sm rounded hover:bg-gray-700 transition-colors"
            >
              Fermer
            </button>
          </div>
        </div>
      {:else}
        <div class="flex flex-col gap-3">
          <h4 class="text-sm font-medium text-gray-700">
            {editingTextId
              ? $t('actions.modifierLaDescription')
              : "Nouvelle description :"}
          </h4>

          <textarea
            bind:value={editingText}
            on:keydown={handleKeydown}
            on:click|stopPropagation
            placeholder="Décrivez l'élément..."
            class="p-2 text-sm border border-gray-300 rounded resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            rows="4"
          ></textarea>

          <div class="flex gap-2 justify-end">
            <button
              type="button"
              on:click|stopPropagation={saveTextChanges}
              class="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
            >
              {editingTextId ? $t('common.actions.edit') : "Ajouter"}
            </button>
            <button
              type="button"
              on:click|stopPropagation={cancelEditing}
              class="px-3 py-1 bg-gray-600 text-white text-sm rounded hover:bg-gray-700 transition-colors"
            >
              Annuler
            </button>
          </div>
        </div>
      {/if}
    </div>
  {:else}
    <div class="flex-1 p-3 flex flex-col gap-2">
      {#each content?.customTexts || [] as textItem}
        <div class="relative">
          <div
            class="text-sm text-gray-800 whitespace-pre-wrap bg-yellow-100 p-3 rounded-lg border-l-4 border-yellow-400 shadow-sm transform rotate-1 hover:rotate-0 transition-transform"
          >
            <div class="flex items-start gap-2">
              <span class="flex-1 font-medium">{textItem.text}</span>
              {#if !readonly}
                <div class="flex gap-1">
                  <button
                    class="p-1 text-yellow-700 hover:bg-yellow-200 rounded transition-colors"
                    on:click|stopPropagation={() => startEditingText(textItem)}
                    title={translate('common.actions.edit')}
                    aria-label={translate('actions.modifierLeTexte')}
                  >
                    <Icon name="edit" size="xs" />
                  </button>
                  <button
                    class="p-1 text-yellow-700 hover:bg-yellow-200 rounded transition-colors"
                    on:click|stopPropagation={() =>
                      removeCustomText(textItem.id)}
                    title={$t('common.actions.delete')}
                    aria-label=$t('actions.supprimerLeTexte')
                  >
                    <Icon name="trash" size="xs" />
                  </button>
                </div>
              {/if}
            </div>
          </div>
        </div>
      {/each}

      {#each content?.linkedOfferings || [] as offering}
        <div class="relative">
          <div
            class="text-sm text-purple-900 whitespace-pre-wrap bg-purple-100 p-3 rounded-lg border-l-4 border-purple-400 shadow-sm transform -rotate-1 hover:rotate-0 transition-transform"
          >
            <div class="flex items-start gap-2">
              <Icon
                name="cube"
                size="sm"
                className="text-purple-600 flex-shrink-0 mt-0.5"
              />
              <span class="flex-1 font-medium">{offering.displayName}</span>
              {#if !readonly}
                <button
                  class="p-1 text-purple-700 hover:bg-purple-200 rounded transition-colors"
                  on:click|stopPropagation={() =>
                    removeLinkedEntity("offering", offering.id)}
                  title$t('common.actions.delete')
                  aria-label="Supprimer l'offre packagée"
                >
                  <Icon name="trash" size="xs" />
                </button>
              {/if}
            </div>
          </div>
        </div>
      {/each}

      {#each content?.linkedReferences || [] as reference}
        <div class="relative">
          <div
            class="text-sm text-green-900 whitespace-pre-wrap bg-green-100 p-3 rounded-lg border-l-4 border-green-400 shadow-sm transform rotate-1 hover:rotate-0 transition-transform"
          >
            <div class="flex items-start gap-2">
              <Icon
                name="company"
                size="sm"
                className="text-green-600 flex-shrink-0 mt-0.5"
              />
              <span class="flex-1 font-medium">{reference.displayName}</span>
              {#if !readonly}
                <button
                  class="p-1 text-green-700 hover:bg-green-200 rounded transition-colors"
                  on:click|stopPropagation={() =>
                    removeLinkedEntity("reference", reference.id)}
                  title={$t('actions.supprimer')}
                  aria-label=$t('actions.supprimerLaReferenceClient')
                >
                  <Icon name="trash" size="xs" />
                </button>
              {/if}
            </div>
          </div>
        </div>
      {/each}

      {#if !hasContent}
        <div
          class="flex-1 flex items-center justify-center text-sm bg-transparent"
        >
          {#if !readonly}
            <span class="text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
              Cliquez pour ajouter du contenu
            </span>
          {/if}
        </div>
      {:else if !readonly}
        <div class="mt-2">
          <button
            type="button"
            class="btn btn-ghost btn-sm shadow-none w-full text-gray-400 flex items-center justify-center gap-2 hover:text-gray-600"
            on:click|stopPropagation={startEditing}
          >
            <Icon name="plus" size="sm" />
            Ajouter un élément
          </button>
        </div>
      {/if}
    </div>
  {/if}
</div>
