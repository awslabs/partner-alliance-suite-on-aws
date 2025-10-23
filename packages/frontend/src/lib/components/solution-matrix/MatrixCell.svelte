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
  import { _ } from "$lib/i18n";
  import {
    AddMenu,
    OfferingSelector,
    ReferenceSelector,
    TextEditor,
    ContentDisplay,
  } from "./cell-components";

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
      logger.error($_("states.erreurLorsDuChargementDesOffresPackagees"), {
        error,
      });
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
        $_("states.erreurLorsDeLaRechercheDesReferencesClients"),
        error,
        { query },
      );
      availableReferences = [];
    } finally {
      loadingReferences = false;
    }
  }

  function generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substring(2);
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

  function saveTextChanges(text?: string) {
    const textToSave = text || editingText;
    if (textToSave.trim() === "") {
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
          text: textToSave.trim(),
        };
      }
    } else {
      const newTextItem: CustomTextItem = {
        id: generateId(),
        text: textToSave.trim(),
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
    ? hasContent
      ? 'bg-transparent'
      : 'bg-transparent'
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
      aria-label={$_("common.editionDuContenuDeLaCellule")}
      tabindex="-1"
    >
      {#if showAddMenu}
        <AddMenu
          on:addReference={startAddingReference}
          on:addOffering={startAddingOffering}
          on:addText={() => startEditingText()}
          on:cancel={cancelEditing}
        />
      {:else if isAddingOffering}
        <OfferingSelector
          availableOfferings={availableOfferingsFiltered}
          loading={loadingOfferings}
          on:select={(e) => selectOffering(e.detail)}
          on:cancel={cancelEditing}
        />
      {:else if isAddingReference}
        <ReferenceSelector
          availableReferences={availableReferencesFiltered}
          loading={loadingReferences}
          bind:searchQuery={referenceSearchQuery}
          on:select={(e: any) => selectReference(e.detail)}
          on:search={(e: any) => searchCustomerReferences(e.detail)}
          on:cancel={cancelEditing}
        />
      {:else}
        <TextEditor
          bind:text={editingText}
          isEditing={!!editingTextId}
          on:save={(e: any) => saveTextChanges(e.detail)}
          on:cancel={cancelEditing}
        />
      {/if}
    </div>
  {:else}
    <ContentDisplay
      {content}
      {readonly}
      on:editText={(e: any) => startEditingText(e.detail)}
      on:removeText={(e: any) => removeCustomText(e.detail)}
      on:removeEntity={(e: any) => removeLinkedEntity(e.detail.type, e.detail.id)}
      on:addContent={startEditing}
    />
  {/if}
</div>
