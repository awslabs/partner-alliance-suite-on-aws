<script lang="ts">
  import { onMount } from "svelte";
  // import { goto } from '$app/navigation'; // Not available in current setup
  import type { CustomerReference } from "$lib/types/domains.types";
  import Icon from "$lib/components/ui/Icon.svelte";
  import ActionBar from "$lib/components/ui/ActionBar/ActionBar.svelte";
  import type { ActionConfig } from "$lib/components/ui/ActionBar/types.js";
  import Pagination from "$lib/components/ui/Pagination.svelte";
  import { _ } from "$lib/i18n";

  // Props
  export let customerReferences: CustomerReference[] = [];
  export let loading: boolean = false;
  export let error: string | null = null;
  export let pagination = {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrevious: false,
  };

  // Events
  import { createEventDispatcher } from "svelte";
  import { t } from "$lib/i18n";
  const dispatch = createEventDispatcher<{
    refresh: void;
    delete: { id: string };
    edit: { id: string };
    pageChange: { page: number };
    limitChange: { limit: number };
  }>();

  let selectedItems: Set<string> = new Set();
  // Modales supprimées - utilisation de confirmations natives selon les règles UX

  const handleSelectAll = (event: Event) => {
    const target = event.target as HTMLInputElement;
    if (target.checked) {
      selectedItems = new Set(
        customerReferences.map((reference: any) => reference.id),
      );
    } else {
      selectedItems = new Set();
    }
  };

  const handleSelectItem = (id: string) => {
    if (selectedItems.has(id)) {
      selectedItems.delete(id);
    } else {
      selectedItems.add(id);
    }
    selectedItems = selectedItems;
  };

  const handleDelete = (item: CustomerReference) => {
    // Confirmation native selon les règles UX (pas de modale)
    const confirmed = confirm(
      $_("domains.customerReferences.messages.deleteConfirmWithName", {
        values: { name: item.clientName },
      }),
    );

    if (confirmed) {
      dispatch("delete", { id: item.id });
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR");
  };

  // Crée les actions inline pour chaque référence client
  const createReferenceActions = (
    reference: CustomerReference,
  ): ActionConfig[] => {
    return [
      {
        type: "edit",
        tooltip: $_("common.actions.edit"),
        onClick: () => {
          dispatch("edit", { id: reference.id });
        },
        ariaLabel: $_("common.actions.edit") + " " + reference.clientName,
        testId: `edit-reference-${reference.id}`,
      },
      {
        type: "delete",
        tooltip: $_("common.actions.delete"),
        onClick: () => handleDelete(reference),
        ariaLabel: $_("common.actions.delete") + " " + reference.clientName,
        testId: `delete-reference-${reference.id}`,
      },
    ];
  };

  export const className: string = "";
</script>

<div class="card bg-base-100 shadow">
  <div class="card-body">
    <!-- État de chargement -->
    {#if loading}
      <div class="flex flex-col items-center justify-center py-12">
        <span class="loading loading-spinner loading-lg"></span>
        <p class="mt-4 text-base-content/70">
          {$_("domains.customerReferences.messages.loadingReferences")}
        </p>
      </div>
    {:else if error}
      <div class="alert alert-error">
        <Icon name="error" size="lg" />
        <div>
          <h3 class="font-bold">
            {$_("domains.customerReferences.messages.loadingError")}
          </h3>
          <div class="text-xs">{error}</div>
        </div>
        <button
          class="btn btn-sm btn-outline"
          on:click={() => dispatch("refresh")}
          aria-label="Actualiser la liste"
        >
          <Icon name="refresh" size="sm" />
          {$_("domains.customerReferences.messages.retry")}
        </button>
      </div>
    {:else if !customerReferences || customerReferences.length === 0}
      <div class="hero min-h-96">
        <div class="hero-content text-center">
          <div class="max-w-md">
            <Icon
              name="users"
              size="xl"
              className="mx-auto text-base-content/30"
            />
            <h1 class="text-2xl font-bold">
              {$_("domains.customerReferences.messages.noReferences")}
            </h1>
            <p class="py-6 text-base-content/70">
              {$_(
                "forms.domainsCustomerreferencesMessagesNoreferencesdescription",
              )}
            </p>
            <a
              href="/dashboard/customer-references/create"
              class="btn btn-primary"
            >
              <Icon name="plus" size="sm" />
              {$_("domains.customerReferences.list.createReference")}
            </a>
          </div>
        </div>
      </div>
    {:else}
      <!-- Table des références -->
      <div class="overflow-x-auto">
        <table class="table table-zebra">
          <thead>
            <tr>
              <th
                >{$_(
                  "domains.customerReferences.list.headers.companyProject",
                )}</th
              >
              <th>{$_("domains.customerReferences.list.headers.contact")}</th>
              <th>{$_("domains.customerReferences.list.headers.industry")}</th>
              <th
                >{$_(
                  "common.domainsCustomerreferencesListHeadersAwsservices",
                )}</th
              >
              <th>{$_("domains.customerReferences.list.headers.status")}</th>
              <th>{$_("domains.customerReferences.list.headers.visibility")}</th
              >
              <th
                >{$_(
                  "forms.domainsCustomerreferencesListHeadersPublisheddate",
                )}</th
              >
              <th
                >{$_(
                  "forms.domainsCustomerreferencesListHeadersCreateddate",
                )}</th
              >
              <th>{$_("domains.customerReferences.list.headers.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {#each customerReferences as reference}
              <tr class="hover:bg-base-200">
                <td>
                  <div class="flex items-center gap-3">
                    <div>
                      <a
                        href="/dashboard/customer-references/{reference.id}"
                        class="font-bold text-primary hover:text-primary-focus hover:underline"
                      >
                        {reference.clientName}
                      </a>
                      {#if reference.projectName}
                        <div class="text-sm opacity-70 font-medium">
                          {reference.projectName}
                        </div>
                      {/if}
                    </div>
                  </div>
                </td>
                <td>
                  {#if reference.contactPerson && reference.contactPerson.name}
                    <div>
                      <div class="font-bold">
                        {reference.contactPerson.name}
                      </div>
                      <div class="text-sm opacity-50">
                        {reference.contactPerson.title ||
                          $_(
                            "domains.customerReferences.list.titleNotSpecified",
                          )}
                      </div>
                      <div class="text-xs opacity-40">
                        {reference.contactPerson.email}
                      </div>
                    </div>
                  {:else}
                    <div class="text-sm opacity-50">
                      {$_("common.domainsCustomerreferencesListNocontact")}
                    </div>
                  {/if}
                </td>
                <td>
                  <span class="badge badge-ghost badge-sm"
                    >{reference.industry}</span
                  >
                </td>
                <td>
                  <div class="flex flex-wrap gap-1">
                    {#each reference.services.slice(0, 2) as service}
                      <div class="badge badge-outline badge-xs">{service}</div>
                    {/each}
                    {#if reference.services.length > 2}
                      <div class="badge badge-neutral badge-xs">
                        {$_(
                          "common.domainsCustomerreferencesListMoreservices",
                          { values: { count: reference.services.length - 2 } },
                        )}
                      </div>
                    {/if}
                  </div>
                </td>
                <td>
                  <div
                    class="badge {reference.status === 'active'
                      ? 'badge-success'
                      : reference.status === 'inactive'
                        ? 'badge-error'
                        : reference.status === 'pending'
                          ? 'badge-warning'
                          : 'badge-neutral'} badge-sm"
                  >
                    {$_(
                      `domains.customerReferences.status.${reference.status}`,
                    )}
                  </div>
                </td>
                <td>
                  <div
                    class="badge {reference?.isPublic
                      ? 'badge-success'
                      : 'badge-warning'} badge-sm"
                  >
                    {reference?.isPublic
                      ? $_("domains.customerReferences.list.visibility.public")
                      : $_(
                          "domains.customerReferences.list.visibility.private",
                        )}
                  </div>
                </td>
                <td class="text-sm opacity-70">
                  {#if reference.publishedDate}
                    {formatDate(reference.publishedDate)}
                  {:else}
                    <span class="text-gray-400"
                      >{$_(
                        "domains.customerReferences.list.dateNotDefined",
                      )}</span
                    >
                  {/if}
                </td>
                <td class="text-sm opacity-70"
                  >{formatDate(reference.createdAt)}</td
                >
                <td>
                  <ActionBar
                    actions={createReferenceActions(reference)}
                    size="sm"
                  />
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div class="mt-6 border-t pt-4">
        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={pagination.limit}
          hasNext={pagination.hasNext}
          hasPrevious={pagination.hasPrevious}
          {loading}
          on:pageChange={(e: any) => dispatch("pageChange", e.detail)}
          on:limitChange={(e: any) => dispatch("limitChange", e.detail)}
        />
      </div>
    {/if}
  </div>
</div>

<!-- Modal de confirmation supprimé - utilisation de confirm() natif selon les règles UX -->
