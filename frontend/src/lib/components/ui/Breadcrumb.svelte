<script lang="ts">
  import Icon from './Icon.svelte';
  import { _ } from '$lib/i18n';

  export let items: Array<{
    label: string;
    href?: string;
  }> = [];

  // Fonction pour vérifier si le label correspond à "Dashboard" dans les traductions
  function isDashboardLabel(label: string): boolean {
    const dashboardTranslations = [
      $_('navigation.breadcrumbs.dashboard'),
      $_('navigation.main.dashboard'),
      'Dashboard', // Fallback pour les cas où la traduction n'est pas utilisée
      $_("domains.common.general.tableauDeBord") // Fallback français
    ];
    return dashboardTranslations.includes(label);
  }
</script>

{#if items.length > 0}
  <div class="breadcrumbs text-sm">
    <ul>
      {#each items as item}
        <li>
          {#if item.href}
            <a href={item.href} class="hover:text-primary transition-colors flex items-center gap-1">
              {#if isDashboardLabel(item.label)}
                <Icon name="house" size="sm" />
              {:else}
                {item.label}
              {/if}
            </a>
          {:else}
            <span class="text-base-content/70 flex items-center gap-1">
              {#if isDashboardLabel(item.label)}
                <Icon name="house" size="sm" />
              {:else}
                {item.label}
              {/if}
            </span>
          {/if}
        </li>
      {/each}
    </ul>
  </div>
{/if}