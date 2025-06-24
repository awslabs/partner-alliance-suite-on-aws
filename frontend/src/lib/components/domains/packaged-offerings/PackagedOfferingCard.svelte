<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import type { PackagedOffering } from "$lib/types/domains.types";
  import { PACKAGED_OFFERING_CATEGORIES } from "$lib/types/domains.types";
  import Icon from "$lib/components/ui/Icon.svelte";

  const dispatch = createEventDispatcher();

  // Props
  export let offering: PackagedOffering;
  export let showActions = true;

  const handleEdit = () => {
    dispatch("edit", offering.id);
  };

  const handleDelete = () => {
    dispatch("delete", { id: offering.id, name: offering.name });
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "active":
        return "alert-success";
      case "draft":
        return "alert-warning";
      case "deprecated":
        return "alert-error";
      case "archived":
        return "alert-info";
      default:
        return "bg-base-100";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "active":
        return "Actif";
      case "draft":
        return "Brouillon";
      case "deprecated":
        return "Déprécié";
      case "archived":
        return "Archivé";
      default:
        return status;
    }
  };

  const getCategoryLabel = (category: string) => {
    const categoryOption = PACKAGED_OFFERING_CATEGORIES.find(cat => cat.value === category);
    return categoryOption ? categoryOption.label : category;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatCurrency = (amount: number, currency: string = "EUR") => {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: currency,
    }).format(amount);
  };

  const formatDuration = (duration: any) => {
    if (!duration) return 'Non spécifiée';
    return `${duration.min}-${duration.max} ${duration.unit}`;
  };

  const formatPricing = (pricing: any) => {
    if (!pricing) return 'Non spécifiée';
    if (pricing.model === 'custom') return 'Sur mesure';
    if (pricing.amount) {
      return formatCurrency(pricing.amount, pricing.currency || 'EUR');
    }
    return pricing.model || 'Non spécifiée';
  };
</script>

<!-- Header avec icône et informations principales -->
<div class="flex mx-auto w-1/3">
  <div class="avatar bg-primary rounded text-white mr-8 shadow-sm">
    <div class="p-8">
      <Icon name="cube" size="xl" />
    </div>
  </div>

  <div class="grow">
    <h2 class="card-title">{offering.name}</h2>
    <p class="text-base-content/70">{getCategoryLabel(offering.category)}</p>
    {#if offering.subcategory}
      <p class="text-sm text-base-content/50">{offering.subcategory}</p>
    {/if}
    {#if offering.documentationUrl}
      <a
        href={offering.documentationUrl}
        target="_blank"
        rel="noopener noreferrer"
        class="text-sm"
      >
        <Icon name="share" className="inline" />
        Voir la documentation
      </a>
    {/if}
  </div>
  <div class="justify-end flex gap-2">
    <div class="badge badge-secondary">
      {getStatusLabel(offering.status)}
    </div>
  </div>
</div>

<!-- Statut de l'offre -->
<div role="alert" class="mt-8 mx-auto w-1/3 alert {getStatusBadgeClass(offering.status)}">
  <span>{getStatusLabel(offering.status)}</span>
</div>

<!-- Description -->
<div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
  <div class="card-body">
    <h3 class="card-title">Description</h3>
    <p class="border-l-2 border-primary pl-2">{offering.description}</p>
  </div>
</div>

<!-- Services AWS -->
<div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
  <div class="card-body">
    <h3 class="card-title">Services AWS inclus</h3>
    <div class="flex flex-wrap gap-2">
      {#each (offering.services || []) as service}
        <span class="badge badge-outline badge-sm">{service}</span>
      {/each}
    </div>
  </div>
</div>

<!-- Fonctionnalités -->
<div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
  <div class="card-body">
    <h3 class="card-title">Fonctionnalités clés</h3>
    <ul class="list-disc list-inside space-y-1">
      {#each (offering.features || []) as feature}
        <li class="text-sm">{feature}</li>
      {/each}
    </ul>
  </div>
</div>

<!-- Bénéfices -->
<div class="card bg-primary mt-8 mx-auto shadow-sm w-1/3">
  <div class="card-body text-white">
    <h3 class="card-title">Bénéfices</h3>
    <ul class="list-disc list-inside space-y-1">
      {#each (offering.benefits || []) as benefit}
        <li class="text-sm">{benefit}</li>
      {/each}
    </ul>
  </div>
</div>

<!-- Public cible -->
<div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
  <div class="card-body">
    <h3 class="card-title">Public cible</h3>
    <div class="flex flex-wrap gap-2">
      {#each (offering.targetAudience || []) as audience}
        <span class="badge badge-secondary badge-sm">{audience}</span>
      {/each}
    </div>
  </div>
</div>

<!-- Prérequis -->
<div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
  <div class="card-body">
    <h3 class="card-title">Prérequis</h3>
    <ul class="list-disc list-inside space-y-1">
      {#each (offering.prerequisites || []) as prerequisite}
        <li class="text-sm">{prerequisite}</li>
      {/each}
    </ul>
  </div>
</div>

<!-- Livrables -->
<div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
  <div class="card-body">
    <h3 class="card-title">Livrables</h3>
    <ul class="list-disc list-inside space-y-1">
      {#each (offering.deliverables || []) as deliverable}
        <li class="text-sm">{deliverable}</li>
      {/each}
    </ul>
  </div>
</div>

<!-- Informations du projet -->
<div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
  <div class="card-body">
    <h3 class="card-title">Informations détaillées</h3>

    <div class="overflow-x-auto">
      <table class="table table-sm border-1 border-primary/10">
        <tbody>
          <tr>
            <td class="w-1/3">Durée</td>
            <td>{formatDuration(offering.duration)}</td>
          </tr>
          <tr>
            <td>Tarification</td>
            <td>{formatPricing(offering.pricing)}</td>
          </tr>
          <tr>
            <td>Catégorie</td>
            <td>{getCategoryLabel(offering.category)}</td>
          </tr>
          {#if offering.subcategory}
            <tr>
              <td>Sous-catégorie</td>
              <td>{offering.subcategory}</td>
            </tr>
          {/if}
          <tr>
            <td>Tags</td>
            <td>{(offering.tags || []).join(", ")}</td>
          </tr>
          <tr>
            <td>Date de création</td>
            <td>{formatDate(offering.createdAt)}</td>
          </tr>
          {#if offering.updatedAt !== offering.createdAt}
            <tr>
              <td>Date de modification</td>
              <td>{formatDate(offering.updatedAt)}</td>
            </tr>
          {/if}
          {#if offering.createdBy}
            <tr>
              <td>Créé par</td>
              <td>{offering.createdBy}</td>
            </tr>
          {/if}
          {#if offering.updatedBy && offering.updatedBy !== offering.createdBy}
            <tr>
              <td>Modifié par</td>
              <td>{offering.updatedBy}</td>
            </tr>
          {/if}
        </tbody>
      </table>
    </div>
  </div>
</div>

<!-- Liens utiles -->
{#if offering.documentationUrl || offering.salesSheetUrl}
  <div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
    <div class="card-body">
      <h3 class="card-title">Liens utiles</h3>
      <div class="flex flex-col gap-2">
        {#if offering.documentationUrl}
          <a
            href={offering.documentationUrl}
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn-outline btn-sm"
          >
            <Icon name="document" size="sm" />
            Documentation
          </a>
        {/if}
        {#if offering.salesSheetUrl}
          <a
            href={offering.salesSheetUrl}
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn-outline btn-sm"
          >
            <Icon name="document" size="sm" />
            Fiche commerciale
          </a>
        {/if}
      </div>
    </div>
  </div>
{/if}

<!-- Actions -->
{#if showActions}
  <div class="mt-8 mx-auto w-1/3">
    <div class="flex justify-end gap-2">
      <button class="btn btn-sm btn-outline btn-primary" on:click={handleEdit}>
        <Icon name="pencil" />
        Modifier
      </button>

      <button class="btn btn-sm btn-outline btn-error" on:click={handleDelete}>
        <Icon name="trash" />
        Supprimer
      </button>
    </div>
  </div>
{/if}