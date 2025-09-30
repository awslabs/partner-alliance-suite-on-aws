<script lang="ts">
  import { goto } from "$app/navigation";
  import Icon from "$lib/components/ui/Icon.svelte";
  import type { BusinessPlanWithRelations } from "$lib/types/business-plan";

  export let businessPlanId: string;
  export let activeSection: "swot" | "matrix" | "roadmap" | "narratives";
  export let businessPlan: BusinessPlanWithRelations;

  interface NavigationItem {
    id: "swot" | "matrix" | "roadmap" | "narratives";
    label: string;
    icon: string;
    description: string;
    isCompleted: boolean;
    route: string;
  }

  $: navigationItems = [
    {
      id: "swot",
      label: "SWOT",
      icon: "grid-3x3-gap",
      description: "Forces, faiblesses, opportunités et menaces",
      isCompleted: businessPlan?.hasSwot || false,
      route: `/dashboard/business-plan/${businessPlanId}/swot`
    },
    {
      id: "matrix",
      label: "Matrix",
      icon: "grid",
      description: "Positionnement concurrentiel et solutions",
      isCompleted: businessPlan?.hasMatrix || false,
      route: `/dashboard/business-plan/${businessPlanId}/matrix`
    },
    {
      id: "roadmap",
      label: "Roadmap",
      icon: "calendar-event",
      description: "Feuille de route et étapes clés",
      isCompleted: businessPlan?.hasRoadmap || false,
      route: `/dashboard/business-plan/${businessPlanId}/roadmap`
    },
    {
      id: "narratives",
      label: "Narratives",
      icon: "file-text",
      description: "Documents de synthèse stratégique",
      isCompleted: businessPlan?.hasSwot && businessPlan?.hasMatrix && businessPlan?.hasRoadmap,
      route: `/dashboard/business-plan/${businessPlanId}/narratives`
    }
  ] as NavigationItem[];

  const handleNavigation = (item: NavigationItem) => {
    if (item.id !== activeSection) {
      goto(item.route);
    }
  };

  const getButtonClasses = (item: NavigationItem) => {
    const baseClasses = "btn btn-ghost btn-sm gap-2 transition-all duration-200";
    
    if (item.id === activeSection) {
      return `${baseClasses} btn-active`;
    }
    
    return baseClasses;
  };

  const getIconClasses = (item: NavigationItem) => {
    if (item.id === activeSection) {
      return "text-primary";
    }
    return "text-base-content/60";
  };
</script>

<!-- Navigation compacte avec boutons plats -->
<div class="flex gap-2 mb-6">
  {#each navigationItems as item}
    <div class="tooltip tooltip-bottom" data-tip={item.description}>
      <button
        class={getButtonClasses(item)}
        on:click={() => handleNavigation(item)}
        disabled={item.id === activeSection}
      >
        <Icon 
          name={item.icon} 
          size="sm" 
          className={getIconClasses(item)} 
        />
        <span class="hidden sm:inline">{item.label}</span>
        
        <!-- Indicateur de completion -->
        {#if item.isCompleted}
          <Icon name="check-circle-fill" size="xs" className="text-success" />
        {:else if item.id === "narratives"}
          <Icon name="lock" size="xs" className="text-base-content/40" />
        {:else}
          <Icon name="circle" size="xs" className="text-base-content/30" />
        {/if}
      </button>
    </div>
  {/each}
</div>