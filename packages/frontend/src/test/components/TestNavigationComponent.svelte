<script lang="ts">
  import { _, t } from '$lib/i18n';
  import { createEventDispatcher } from 'svelte';
  import { get } from 'svelte/store';
  
  // Helper function to get translation
  const getTranslation = (key: string) => get(t)(key);

  export let currentRoute = '/dashboard';
  export let breadcrumbs: Array<{key: string, href: string | null}> = [];
  export let showMainMenu: boolean = false;

  const dispatch = createEventDispatcher();

  // Navigation principale
  const mainMenuItems = [
    { key: 'navigation.main.dashboard', href: '/dashboard', icon: 'house' },
    { key: 'navigation.main.portfolio', href: '/dashboard/portfolio', icon: 'briefcase' },
    { key: 'navigation.main.plan', href: '/dashboard/plan', icon: 'clipboard' }
  ];

  // Sous-menus du portfolio
  const portfolioItems = [
    { key: 'domains.customerReferences.title', href: '/dashboard/customer-references' },
    { key: 'domains.packagedOfferings.title', href: '/dashboard/packaged-offerings' },
    { key: 'domains.apnDesignations.title', href: '/dashboard/apn-designations' }
  ];

  // Sous-menus du plan
  const planItems = [
    { key: 'domains.businessPlan.title', href: '/dashboard/business-plans' },
    { key: 'domains.cvp.title', href: '/dashboard/cvp' },
    { key: 'domains.swot.title', href: '/dashboard/swot' },
    { key: 'domains.solutionMatrix.title', href: '/dashboard/solution-matrix' }
  ];

  function getPageTitle(route: string): string {
    const routeMap: Record<string, string> = {
      '/dashboard': 'navigation.main.dashboard',
      '/dashboard/business-plans': 'domains.businessPlan.title',
      '/dashboard/cvp': 'domains.cvp.title',
      '/dashboard/solution-matrix': 'domains.solutionMatrix.title',
      '/dashboard/swot': 'domains.swot.title',
      '/dashboard/customer-references': 'domains.customerReferences.title',
      '/dashboard/packaged-offerings': 'domains.packagedOfferings.title',
      '/dashboard/apn-designations': 'domains.apnDesignations.title'
    };

    return routeMap[route] || 'navigation.main.dashboard';
  }

  function handleNavigation(targetHref: string): void {
    dispatch('navigate', { href: targetHref });
  }



  // Auto-generated variable declarations to fix TypeScript errors
  let actions: any[] = [];
</script>

<nav class="test-navigation" aria-label="Navigation principale">
  <!-- Titre de la page -->
  <div class="page-header">
    <h1 data-testid="page-title">
      {$_(getPageTitle(currentRoute))}
    </h1>
  </div>

  <!-- Breadcrumbs -->
  {#if breadcrumbs.length > 0}
    <nav class="breadcrumbs" aria-label={getTranslation('common.filDAriane')}>
      <ol>
        {#each breadcrumbs as crumb, index}
          <li>
            {#if crumb.href && index < breadcrumbs.length - 1}
              <a 
                href={crumb.href} 
                on:click|preventDefault={() => handleNavigation(crumb.href || '#')}
              >
                {$_(crumb.key)}
              </a>
            {:else}
              <span class="current" aria-current="page">
                {$_(crumb.key)}
              </span>
            {/if}
            {#if index < breadcrumbs.length - 1}
              <span class="separator" aria-hidden="true">/</span>
            {/if}
          </li>
        {/each}
      </ol>
    </nav>
  {/if}

  <!-- Menu principal -->
  {#if showMainMenu}
    <div class="main-menu">
      <h2>{$_('navigation.mainMenu', { default: 'Menu Principal' })}</h2>
      
      <ul class="menu-list" role="menubar">
        {#each mainMenuItems as item}
          <li role="none">
            <a 
              href={item.href}
              role="menuitem"
              class:active={currentRoute === item.href}
              on:click|preventDefault={() => handleNavigation(item.href)}
            >
              <span class="menu-icon" aria-hidden="true">
                {#if item.icon === 'house'}📊{:else if item.icon === 'briefcase'}💼{:else}📋{/if}
              </span>
              {$_(item.key)}
            </a>
          </li>
        {/each}
      </ul>

      <!-- Sous-menu Portfolio -->
      {#if currentRoute.startsWith('/dashboard/portfolio') || currentRoute.includes('customer-references') || currentRoute.includes('packaged-offerings') || currentRoute.includes('apn-designations')}
        <div class="submenu">
          <h3>{$_('navigation.main.portfolio')}</h3>
          <ul role="menu">
            {#each portfolioItems as item}
              <li role="none">
                <a 
                  href={item.href}
                  role="menuitem"
                  class:active={currentRoute === item.href}
                  on:click|preventDefault={() => handleNavigation(item.href)}
                >
                  {$_(item.key)}
                </a>
              </li>
            {/each}
          </ul>
        </div>
      {/if}

      <!-- Sous-menu Plan -->
      {#if currentRoute.startsWith('/dashboard/plan') || currentRoute.includes('business-plan') || currentRoute.includes('cvp') || currentRoute.includes('swot') || currentRoute.includes('solution-matrix')}
        <div class="submenu">
          <h3>{$_('navigation.main.plan')}</h3>
          <ul role="menu">
            {#each planItems as item}
              <li role="none">
                <a 
                  href={item.href}
                  role="menuitem"
                  class:active={currentRoute === item.href}
                  on:click|preventDefault={() => handleNavigation(item.href)}
                >
                  {$_(item.key)}
                </a>
              </li>
            {/each}
          </ul>
        </div>
      {/if}
    </div>
  {/if}

  <!-- Informations de contexte -->
  <div class="context-info">
    <p>
      <strong>{$_('navigation.currentPage', { default: getTranslation('navigation.currentPage') })}:</strong>
      {$_(getPageTitle(currentRoute))}
    </p>
    <p>
      <strong>{$_('navigation.currentRoute', { default: 'Route' })}:</strong>
      {currentRoute}
    </p>
  </div>

  <!-- Actions de navigation -->
  <div class="navigation-actions">
    <button aria-label="Action" 
      type="button"
      on:click={() => handleNavigation('/dashboard')}
      class="nav-button"
    >
      {$_('common.actions.back')} {$_('navigation.main.dashboard')}
    </button>
    
    <button aria-label="Action" 
      type="button"
      on:click={() => dispatch('refresh')}
      class="nav-button"
    >
      {$_('common.actions.refresh')}
    </button>
  </div>
</nav>

<style>
  .test-navigation {
    padding: 1rem;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    background-color: #f7fafc;
  }

  .page-header h1 {
    margin: 0 0 1rem 0;
    font-size: 1.5rem;
    color: #2d3748;
  }

  .breadcrumbs {
    margin-bottom: 1.5rem;
  }

  .breadcrumbs ol {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }

  .breadcrumbs li {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .breadcrumbs a {
    color: #3182ce;
    text-decoration: none;
    padding: 0.25rem 0.5rem;
    border-radius: 4px;
    transition: background-color 0.2s;
  }

  .breadcrumbs a:hover {
    background-color: #e2e8f0;
    text-decoration: underline;
  }

  .breadcrumbs .current {
    color: #4a5568;
    font-weight: 600;
  }

  .breadcrumbs .separator {
    color: #a0aec0;
    margin: 0 0.25rem;
  }

  .main-menu {
    margin-bottom: 1.5rem;
  }

  .main-menu h2 {
    margin: 0 0 1rem 0;
    font-size: 1.25rem;
    color: #2d3748;
  }

  .menu-list {
    list-style: none;
    padding: 0;
    margin: 0 0 1rem 0;
    display: flex;
    gap: 1rem;
  }

  .menu-list a {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem 1rem;
    color: #4a5568;
    text-decoration: none;
    border-radius: 6px;
    transition: all 0.2s;
    border: 1px solid transparent;
  }

  .menu-list a:hover {
    background-color: #e2e8f0;
    color: #2d3748;
  }

  .menu-list a.active {
    background-color: #3182ce;
    color: white;
    border-color: #2c5aa0;
  }

  .menu-icon {
    font-size: 1.2rem;
  }

  .submenu {
    margin-left: 1rem;
    padding: 1rem;
    background-color: white;
    border-radius: 6px;
    border: 1px solid #e2e8f0;
  }

  .submenu h3 {
    margin: 0 0 0.75rem 0;
    font-size: 1rem;
    color: #4a5568;
  }

  .submenu ul {
    list-style: none;
    padding: 0;
    margin: 0;
  }

  .submenu li {
    margin-bottom: 0.5rem;
  }

  .submenu a {
    display: block;
    padding: 0.5rem 0.75rem;
    color: #4a5568;
    text-decoration: none;
    border-radius: 4px;
    transition: background-color 0.2s;
  }

  .submenu a:hover {
    background-color: #f7fafc;
    color: #2d3748;
  }

  .submenu a.active {
    background-color: #e6fffa;
    color: #234e52;
    font-weight: 600;
  }

  .context-info {
    margin-bottom: 1.5rem;
    padding: 1rem;
    background-color: white;
    border-radius: 6px;
    border: 1px solid #e2e8f0;
  }

  .context-info p {
    margin: 0 0 0.5rem 0;
    font-size: 0.875rem;
    color: #4a5568;
  }

  .context-info p:last-child {
    margin-bottom: 0;
  }

  .navigation-actions {
    display: flex;
    gap: 1rem;
  }

  .nav-button {
    padding: 0.75rem 1rem;
    background-color: #3182ce;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 0.875rem;
    transition: background-color 0.2s;
  }

  .nav-button:hover {
    background-color: #2c5aa0;
  }

  .nav-button:focus {
    outline: 2px solid #63b3ed;
    outline-offset: 2px;
  }
</style>