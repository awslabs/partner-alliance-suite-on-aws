<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import type { APNDesignation } from "$lib/types/domains.types";
  import Icon from "$lib/components/ui/Icon.svelte";

  const dispatch = createEventDispatcher();

  // Props
  export let designation: APNDesignation;
  export let showActions = true;

  const handleEdit = () => {
    dispatch("edit", designation.id);
  };

  const handleDelete = () => {
    dispatch("delete", { id: designation.id, name: designation.name });
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "active":
        return "alert-accent";
      case "expired":
        return "alert-error";
      case "suspended":
        return "alert-warning";
      case "in-progress":
        return "alert-info";
      default:
        return "bg-base-100";
    }
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      'active': 'Actif',
      'expired': 'Expiré',
      'suspended': 'Suspendu',
      'in-progress': 'En cours'
    };
    return labels[status] || status;
  };

  const getLevelLabel = (level: string) => {
    const labels: Record<string, string> = {
      'select': 'Select',
      'advanced': 'Advanced',
      'premier': 'Premier'
    };
    return labels[level] || level;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const isExpiringSoon = (expirationDate?: string) => {
    if (!expirationDate) return false;
    const expDate = new Date(expirationDate);
    const now = new Date();
    const diffTime = expDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= 30 && diffDays > 0;
  };

  const getValidationStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      'completed': 'Terminé',
      'in-progress': 'En cours',
      'pending': 'En attente'
    };
    return labels[status] || status;
  };

  const getValidationStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return "badge-success";
      case "in-progress":
        return "badge-warning";
      case "pending":
        return "badge-error";
      default:
        return "badge-ghost";
    }
  };
</script>

<!-- Header avec icône et informations principales -->
<div class="flex mx-auto w-1/3">
  <div class="avatar bg-accent rounded text-white mr-8 shadow-sm">
    <div class="p-8">
      <Icon name="badge-check" size="xl" />
    </div>
  </div>

  <div class="grow">
    <h2 class="card-title">{designation.name}</h2>
    <p class="text-base-content/70">{designation.category}</p>
    {#if designation.subcategory}
      <p class="text-sm text-base-content/50">{designation.subcategory}</p>
    {/if}
  </div>
  <div class="justify-end flex gap-2">
    <div class="badge bg-accent">
      {getLevelLabel(designation.level)}
    </div>
    {#if designation.expirationDate && isExpiringSoon(designation.expirationDate)}
      <div class="badge badge-warning">
        Expire bientôt
      </div>
    {/if}
  </div>
</div>

<!-- Statut de la désignation -->
<div role="alert" class="mt-8 mx-auto w-1/3 alert {getStatusBadgeClass(designation.status)}">
  <span>{getStatusLabel(designation.status)}</span>
  {#if designation.expirationDate && isExpiringSoon(designation.expirationDate)}
    <span class="text-sm">• Expire le {formatDate(designation.expirationDate)}</span>
  {/if}
</div>

<!-- Niveau et catégorie -->
<div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
  <div class="card-body">
    <h3 class="card-title">Informations générales</h3>
    <div>
      <Icon name="badge-check" className="inline" />
      Niveau: {getLevelLabel(designation.level)}
    </div>
    <div>
      <Icon name="category" className="inline" />
      Catégorie: {designation.category}
    </div>
    {#if designation.subcategory}
      <div>
        <Icon name="tag" className="inline" />
        Sous-catégorie: {designation.subcategory}
      </div>
    {/if}
  </div>
</div>

<!-- Description -->
<div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
  <div class="card-body">
    <h3 class="card-title">Description</h3>
    
    <span class="italic">Cette désignation APN concerne :</span>
    <p class="border-l-2 border-accent pl-2">{designation.description}</p>
  </div>
</div>

<!-- Compétences -->
<div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
  <div class="card-body">
    <h3 class="card-title">Compétences</h3>
    <div>
      {#each (designation.competencies || []) as competency}
        <span class="badge badge-outline badge-sm mx-1">{competency}</span>
      {/each}
      {#if !designation.competencies || designation.competencies.length === 0}
        <span class="text-base-content/50 italic">Aucune compétence spécifiée</span>
      {/if}
    </div>
  </div>
</div>

<!-- Bénéfices -->
<div class="card bg-primary mt-8 mx-auto shadow-sm w-1/3">
  <div class="card-body text-white">
    <h3 class="card-title">Bénéfices</h3>
    <ul class="list-disc list-inside">
      {#each (designation.benefits || []) as benefit}
        <li class="text-sm">{benefit}</li>
      {/each}
      {#if !designation.benefits || designation.benefits.length === 0}
        <li class="text-sm italic">Aucun bénéfice spécifié</li>
      {/if}
    </ul>
  </div>
</div>

<!-- Validations techniques -->
{#if designation.technicalValidations && designation.technicalValidations.length > 0}
  <div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
    <div class="card-body">
      <h3 class="card-title">Validations techniques</h3>
      <div class="space-y-2">
        {#each designation.technicalValidations as validation}
          <div class="flex justify-between items-center">
            <span>{validation.name}</span>
            <div class="badge {getValidationStatusBadge(validation.status)}">
              {getValidationStatusLabel(validation.status)}
            </div>
          </div>
        {/each}
      </div>
    </div>
  </div>
{/if}

<!-- Validations business -->
{#if designation.businessValidations && designation.businessValidations.length > 0}
  <div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
    <div class="card-body">
      <h3 class="card-title">Validations business</h3>
      <div class="space-y-2">
        {#each designation.businessValidations as validation}
          <div class="flex justify-between items-center">
            <span>{validation.name}</span>
            <div class="badge {getValidationStatusBadge(validation.status)}">
              {getValidationStatusLabel(validation.status)}
            </div>
          </div>
        {/each}
      </div>
    </div>
  </div>
{/if}

<!-- Informations détaillées -->
<div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
  <div class="card-body">
    <h3 class="card-title">Informations détaillées</h3>

    <div class="overflow-x-auto">
      <table class="table table-sm border-1 border-primary/10">
        <tbody>
          <tr>
            <td class="w-1/3">Niveau</td>
            <td>{getLevelLabel(designation.level)}</td>
          </tr>
          <tr>
            <td>Catégorie</td>
            <td>{designation.category}</td>
          </tr>
          {#if designation.subcategory}
            <tr>
              <td>Sous-catégorie</td>
              <td>{designation.subcategory}</td>
            </tr>
          {/if}
          <tr>
            <td>Compétences</td>
            <td>
              {#if designation.competencies && designation.competencies.length > 0}
                {designation.competencies.join(", ")}
              {:else}
                <span class="text-base-content/50 italic">Aucune compétence spécifiée</span>
              {/if}
            </td>
          </tr>
          <tr>
            <td>Programmes de livraison</td>
            <td>
              {#if designation.serviceDeliveryPrograms && designation.serviceDeliveryPrograms.length > 0}
                {designation.serviceDeliveryPrograms.join(", ")}
              {:else}
                <span class="text-base-content/50 italic">Aucun programme spécifié</span>
              {/if}
            </td>
          </tr>
          <tr>
            <td>Date d'obtention</td>
            <td>{formatDate(designation.obtainedDate)}</td>
          </tr>
          <tr>
            <td>Date d'expiration</td>
            <td class:text-warning={designation.expirationDate && isExpiringSoon(designation.expirationDate)}>
              {designation.expirationDate ? formatDate(designation.expirationDate) : 'Non définie'}
              {#if designation.expirationDate && isExpiringSoon(designation.expirationDate)}
                <span class="badge badge-warning badge-xs ml-2">Expire bientôt</span>
              {/if}
            </td>
          </tr>
          {#if designation.renewalDate}
            <tr>
              <td>Date de renouvellement</td>
              <td>{formatDate(designation.renewalDate)}</td>
            </tr>
          {/if}
          <tr>
            <td>Tags</td>
            <td>
              {#if designation.tags && designation.tags.length > 0}
                {designation.tags.join(", ")}
              {:else}
                <span class="text-base-content/50 italic">Aucun tag</span>
              {/if}
            </td>
          </tr>
          <tr>
            <td>Date de création</td>
            <td>{formatDate(designation.createdAt)}</td>
          </tr>
          {#if designation.updatedAt !== designation.createdAt}
            <tr>
              <td>Date de modification</td>
              <td>{formatDate(designation.updatedAt)}</td>
            </tr>
          {/if}
        </tbody>
      </table>
    </div>
  </div>
</div>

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