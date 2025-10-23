<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { get } from "svelte/store";
  import type { CustomerReference } from "$lib/types/domains.types";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { _, t } from "$lib/i18n";

  const dispatch = createEventDispatcher();

  // Props
  export let reference: CustomerReference;
  export let showActions: boolean = true;

  const handleEdit = () => {
    dispatch("edit", reference.id);
  };

  const handleDelete = () => {
    dispatch("delete", { id: reference.id, name: reference.clientName });
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "active":
        return "alert-accent";
      case "inactive":
        return "alert-error";
      case "pending":
        return "alert-warning";
      case "archived":
        return "alert-disabled";
      default:
        return "bg-base-100";
    }
  };

  const getStatusLabel = (status: string) => {
    const translate = get(t);
    switch (status) {
      case "active":
        return translate("common.states.active");
      case "inactive":
        return translate("common.states.inactive");
      case "pending":
        return translate("common.states.pending");
      case "archived":
        return translate("common.states.archived");
      default:
        return status;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "EUR",
    }).format(amount);
  };

  // Auto-generated variable declarations to fix TypeScript errors
  let error: string | null = null;
  export const className: string = "";
</script>

<!-- Header avec logo et informations principales -->
<div class="flex mx-auto w-1/3">
  <div class="avatar bg-accent rounded text-white mr-8 shadow-sm">
    <div class="p-8">
      {#if reference.logoUrl}
        <img
          src={reference.logoUrl}
          alt={$_("domains.customerReferences.card.referenceClientnameLogo")}
          width="24"
          height="24"
        />
      {:else}
        <Icon name="company" size="xl" />
      {/if}
    </div>
  </div>

  <div class="grow">
    <h2 class="card-title">{reference.clientName}</h2>
    <p class="industry">{reference.industry}</p>
    {#if reference.caseStudyUrl}
      <a
        href={reference.caseStudyUrl}
        target="_blank"
        rel="noopener noreferrer"
        class="text-sm"
      >
        <Icon name="share" className="inline" />
        Voir l'étude de cas
      </a>
    {/if}
  </div>
  <div class="justify-end flex gap-2">
    <div class="badge bg-accent">
      {reference?.isPublic ? "Public" : $t("common.prive")}
    </div>
  </div>
</div>

<!-- Statut de la reference -->
<div
  role="alert"
  class="mt-8 mx-auto w-1/3 alert {getStatusBadgeClass(reference.status)}"
>
  <span>{getStatusLabel(reference.status)}</span>
</div>

<!-- Informations de contact -->
<div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
  <div class="card-body">
    {#if reference.contactPerson}
      <div>
        <h3 class="card-title">Contact principal</h3>
        <div>
          <Icon name="user" className="inline" />
          {reference.contactPerson.name} - {reference.contactPerson.title}
        </div>

        <div>
          <Icon name="mail" className="inline" />
          <a
            href="mailto:{reference.contactPerson.email}"
            class="contact-email"
          >
            {reference.contactPerson.email}
          </a>
        </div>

        {#if reference.contactPerson.phone}
          <div>
            <Icon name="phone" className="inline" />
            <a href="tel:{reference.contactPerson.phone}">
              {reference.contactPerson.phone}
            </a>
          </div>
        {/if}
      </div>
    {/if}
  </div>
</div>

<!-- Description du projet -->
<div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
  <div class="card-body">
    <h3 class="card-title">Projet: {reference.projectName}</h3>

    <span class="italic">Le client a réalisé le projet :</span>
    <p class="border-l-2 border-accent pl-2">{reference.description}</p>

    <span class="italic">Afin de répondre aux enjeux suivants :</span>
    <p class="border-l-2 border-accent pl-2">{reference.description}</p>
  </div>
</div>

<!-- Services AWS -->
<div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
  <div class="card-body">
    <h3 class="card-title">Services AWS utilisés</h3>
    <div>
      {#each reference.services as service}
        <span class="badge badge-outline badge-sm mx-1">{service}</span>
      {/each}
    </div>
  </div>
</div>

<!-- Témoignage -->
<div class="card bg-primary mt-8 mx-auto shadow-sm w-1/3">
  <div class="card-body text-white">
    <h3 class="card-title">Témoignage</h3>
    {#if reference.testimonial}
      <p class="border-l-2 border-accent pl-2 italic text-lg text-justify">
        {reference.testimonial}
      </p>
    {/if}
  </div>
</div>

<!-- Informations du projet -->
<div class="card mt-8 mx-auto bg-base-100 shadow-sm w-1/3">
  <div class="card-body">
    <h3 class="card-title">Informations du projet</h3>

    <div class="overflow-x-auto">
      <table class="table table-sm border-1 border-primary/10">
        <tbody>
          <tr>
            <td class="w-1/3">Région</td>
            <td>{reference.region}</td>
          </tr>
          {#if reference.publishedDate}
            <tr>
              <td>Date de publication</td>
              <td>{formatDate(reference.publishedDate)}</td>
            </tr>
          {/if}

          <tr>
            <td class="w-1/3">Tags</td>
            <td>{reference.tags.join(", ")}</td>
          </tr>

          <tr>
            <td>Date de création</td>
            <td>{formatDate(reference.createdAt)}</td>
          </tr>
          {#if reference.updatedAt !== reference.createdAt}
            <tr>
              <td>Date de modification</td>
              <td>{formatDate(reference.updatedAt)}</td>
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
      <button
        class="btn btn-sm btn-outline btn-primary"
        on:click={handleEdit}
        aria-label={$_("domains.customerReferences.card.modifierLaRFRenceClient")}
      >
        <Icon name="edit" />
        Modifier
      </button>

      <button
        class="btn btn-sm btn-outline btn-error"
        on:click={handleDelete}
        aria-label={$_("domains.customerReferences.card.supprimerLaRFRenceClient")}
      >
        <Icon name="trash" />
        Supprimer
      </button>
    </div>
  </div>
{/if}
