<script lang="ts">
  import { onMount } from "svelte";
  import { browser } from "$app/environment";
  import { requireAuth, authActions, currentUser } from "$lib/stores/auth";
  import { page } from "$app/stores";
  import NavbarLanguageSelector from "$lib/components/ui/NavbarLanguageSelector.svelte";

  let unsubscribe: (() => void) | undefined;

  onMount(() => {
    if (browser) {
      // Vérifier l'authentification pour les pages protégées
      unsubscribe = requireAuth();
    }

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  });

  // Navigation items
  const navItems = [
    {
      href: "/dashboard",
      label: "Tableau de bord",
      icon: "home",
    },
    {
      href: "/dashboard/enterprise",
      label: "Mon Entreprise",
      icon: "building",
    },
  ];

  // Portfolio items (grouped under dropdown)
  const portfolioItems = [
    {
      href: "/dashboard/customer-references",
      label: "Références Clients",
      icon: "document",
    },
    {
      href: "/dashboard/packaged-offerings",
      label: "Offres Packagées",
      icon: "cube",
    },
    {
      href: "/dashboard/apn-designations",
      label: "Désignations APN",
      icon: "boxes",
    },
  ];

  // Plan items (grouped under dropdown)
  const planItems = [
    {
      href: "/dashboard/business-plan",
      label: "Business Plans",
      icon: "document",
    },
    {
      href: "/dashboard/cvp",
      label: "CVP",
      icon: "star",
    },
  ];

  // Check if current path is within portfolio section
  $: isPortfolioActive = portfolioItems.some(item => currentPath.startsWith(item.href));
  
  // Check if current path is within plan section
  $: isPlanActive = planItems.some(item => currentPath.startsWith(item.href));

  $: currentPath = $page.url.pathname;
</script>

<svelte:head>
  <title>Dashboard - Partner Alliance Suite on AWS</title>
</svelte:head>

<!--
  This example requires updating your template:

  ```
  <html class="h-full bg-gray-100">
  <body class="h-full">
  ```
-->
<div class="min-h-full">
  <nav class="bg-gray-800">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="flex h-16 items-center justify-between">
        <div class="flex items-center">
          <div class="shrink-0">
            <img
              class="size-8"
              src="/logo.png"
              alt="Partner Alliance Suite on AWS"
            />
          </div>
          <span class="rounded-md px-3 py-2 text-sm font-medium text-white"
            >Partner Alliance Suite on AWS</span
          >
          <div class="hidden md:block">
            <div class="ml-10 flex items-baseline space-x-4">
              <!-- Navigation items -->
              {#each navItems as item}
                <a
                  href={item.href}
                  class="rounded-md px-3 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 hover:text-white"
                  class:bg-gray-900={currentPath === item.href || (item.href !== '/dashboard' && currentPath.startsWith(item.href))}
                  class:text-white={currentPath === item.href || (item.href !== '/dashboard' && currentPath.startsWith(item.href))}
                >
                  {item.label}
                </a>
              {/each}

              <!-- Portfolio Dropdown -->
              <div class="dropdown dropdown-hover">
                <div
                  tabindex="0"
                  role="button"
                  class="rounded-md px-3 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 hover:text-white cursor-pointer"
                  class:bg-gray-900={isPortfolioActive}
                  class:text-white={isPortfolioActive}
                >
                  Portfolio
                </div>
                <ul role="menu" tabindex="0" class="dropdown-content menu bg-base-100 rounded-box z-[1] w-52 p-2 shadow-lg border border-gray-200">
                  {#each portfolioItems as item}
                    <li>
                      <a
                        href={item.href}
                        class="text-gray-700 hover:bg-gray-100 rounded-md"
                        class:bg-blue-50={currentPath.startsWith(item.href)}
                        class:text-blue-700={currentPath.startsWith(item.href)}
                        class:font-medium={currentPath.startsWith(item.href)}
                      >
                        {item.label}
                      </a>
                    </li>
                  {/each}
                </ul>
              </div>

              <!-- Plan Dropdown -->
              <div class="dropdown dropdown-hover">
                <div
                  tabindex="0"
                  role="button"
                  class="rounded-md px-3 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 hover:text-white cursor-pointer"
                  class:bg-gray-900={isPlanActive}
                  class:text-white={isPlanActive}
                >
                  Plan
                </div>
                <ul role="menu" tabindex="0" class="dropdown-content menu bg-base-100 rounded-box z-[1] w-52 p-2 shadow-lg border border-gray-200">
                  {#each planItems as item}
                    <li>
                      <a
                        href={item.href}
                        class="text-gray-700 hover:bg-gray-100 rounded-md"
                        class:bg-blue-50={currentPath.startsWith(item.href)}
                        class:text-blue-700={currentPath.startsWith(item.href)}
                        class:font-medium={currentPath.startsWith(item.href)}
                      >
                        {item.label}
                      </a>
                    </li>
                  {/each}
                </ul>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Version mobile -->
        <div class="md:hidden">
          <div class="flex items-center space-x-2">
            <div class="avatar avatar-placeholder">
              <div class="bg-secondary text-neutral-content w-8 rounded-full">
                {#if $currentUser}
                  {$currentUser.email[0].toUpperCase()}
                {/if}
              </div>
            </div>
            <NavbarLanguageSelector />
          </div>
        </div>
        
        <div class="hidden md:block">
          <div class="flex items-center space-x-4">
            <!-- Avatar utilisateur -->
            <div class="avatar avatar-placeholder">
              <div class="bg-secondary text-neutral-content w-10 rounded-full">
                {#if $currentUser}
                  {$currentUser.email[0].toUpperCase()}
                {/if}
              </div>
            </div>
            
            <!-- Sélecteur de langue -->
            <NavbarLanguageSelector />
            
            <!-- Bouton de déconnexion -->
            <button
              on:click={() => authActions.signOut()}
              class="rounded-md px-3 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 hover:text-white cursor-pointer"
              role="menuitem"
              tabindex="-1"
              id="user-menu-item-2">Sign out</button
            >
          </div>
        </div>
      </div>
    </div>
  </nav>

  <slot />
</div>
