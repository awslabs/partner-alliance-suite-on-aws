<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";
  import { NavigationService } from "$lib/services/navigation.service";

  // Get the business plan ID from the URL
  $: businessPlanId = $page.params.id;
  $: returnTab = $page.url.searchParams.get("return") || "matrix";

  onMount(() => {
    if (businessPlanId) {
      // Rediriger vers la création/édition de matrice avec le contexte approprié
      const context = {
        businessPlanId,
        activeTab: returnTab,
        returnUrl: `/dashboard/business-plan/${businessPlanId}/${returnTab}`,
        timestamp: Date.now()
      };
      
      NavigationService.setBusinessPlanContext(context);
      
      // Rediriger vers la page de création de matrice
      goto(`/dashboard/matrix/create?returnTo=business-plan&businessPlanId=${businessPlanId}&tab=${returnTab}`);
    }
  });
</script>

<svelte:head>
  <title>Édition Matrix - Partner Alliance Suite on AWS</title>
</svelte:head>

<!-- Page de redirection automatique vers l'édition de matrice -->
<div class="flex flex-col items-center justify-center min-h-96">
  <span class="loading loading-spinner loading-lg"></span>
  <p class="mt-4 text-base-content/70">
    Redirection vers l'édition de matrice...
  </p>
</div>