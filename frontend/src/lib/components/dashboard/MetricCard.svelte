<script lang="ts">
  import Icon from '$lib/components/ui/Icon.svelte';
  
  export let title: string;
  export let description: string;
  export let icon: string;
  export let href: string;
  export let value: string | number;
  export let color: 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'error' | 'info' = 'primary';
  export let loading = false;
</script>

<div class="card bg-base-100 shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all duration-300 h-full">
  <div class="card-body p-6">
    {#if loading}
      <div class="flex justify-center py-8">
        <span class="loading loading-spinner loading-md text-{color}"></span>
      </div>
    {:else}
      <!-- Titre en haut -->
      <div class="text-sm font-medium text-gray-600 mb-4">{title}</div>
      
      <!-- Valeur principale et icône -->
      <div class="flex items-center justify-between mb-4">
        <div class="stat-value text-4xl font-bold text-{color}">{value}</div>
        <div class="flex-shrink-0">
          <Icon name={icon} size="2xl" className="text-{color}" />
        </div>
      </div>
      
      <!-- Description en bas -->
      <div class="text-xs text-gray-500 mb-4">{description}</div>
    {/if}

    <!-- Bouton d'accès -->
    <div class="card-actions justify-end mt-auto">
      <a href={href} class="btn btn-{color} btn-sm">
        Accéder
        <Icon name="chevron-right" size="sm" />
      </a>
    </div>
  </div>
</div>