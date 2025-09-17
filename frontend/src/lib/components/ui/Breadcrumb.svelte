<script lang="ts">
  export let items: Array<{
    label: string;
    href?: string;
  }> = [];


</script>

{#if items.length > 0}
  <div class="breadcrumbs text-sm">
    <ul>
      {#each items as item}
        <li>
          {#if item.href}
            <a href={item.href} class="hover:text-primary transition-colors">
              {item.label}
            </a>
          {:else}
            <span class="text-base-content/70">{item.label}</span>
          {/if}
        </li>
      {/each}
    </ul>
  </div>
{/if}