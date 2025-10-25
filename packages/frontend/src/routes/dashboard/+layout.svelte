<script lang="ts">
  import { onMount } from "svelte";
  import { browser } from "$app/environment";
  import { requireAuth, authActions, currentUser } from "$lib/stores/auth";
  import { page } from "$app/stores";
  import { _, t } from "$lib/i18n";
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

  // Navigation items - using reactive statements to update with language changes
  $: navItems = [
    {
      href: "/dashboard/enterprise",
      label: $_("domains.enterprise.title"),
      icon: "building",
    },
  ];

  // Portfolio items (grouped under dropdown)
  $: portfolioItems = [
    {
      href: "/dashboard/customer-references",
      label: $_("navigation.portfolio.customerReferences"),
      icon: "document",
    },
    {
      href: "/dashboard/packaged-offerings",
      label: $_("navigation.portfolio.packagedOfferings"),
      icon: "cube",
    },
    {
      href: "/dashboard/apn-designations",
      label: $_("navigation.portfolio.apnDesignations"),
      icon: "boxes",
    },
  ];

  // Plan items (grouped under dropdown)
  $: planItems = [
    {
      href: "/dashboard/business-plan",
      label: $_("navigation.plan.businessPlans"),
      icon: "document",
    },
    {
      href: "/dashboard/cvp",
      label: $_("navigation.plan.cvp"),
      icon: "star",
    },
  ];

  // Check if current path is within portfolio section
  $: isPortfolioActive = portfolioItems.some((item) =>
    currentPath.startsWith(item.href),
  );

  // Check if current path is within plan section
  $: isPlanActive = planItems.some((item) => currentPath.startsWith(item.href));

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
          <a href="/dashboard" class="flex items-center hover:opacity-80 transition-opacity">
            <div class="shrink-0">
              <img
                class="size-8"
                src="/logo.png"
                alt={$t("common.domains.dashboard.hero.title")}
              />
            </div>
            <span class="rounded-md px-3 py-2 text-sm font-medium text-white">
              {$t("common.domains.dashboard.hero.title")}
            </span>
          </a>
          <div class="hidden md:block">
            <div class="ml-10 flex items-baseline space-x-4">
              <!-- Navigation items -->
              {#each navItems as item}
                <a
                  href={item.href}
                  class="rounded-md px-3 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 hover:text-white"
                  class:bg-gray-900={currentPath === item.href ||
                      currentPath.startsWith(item.href)}
                  class:text-white={currentPath === item.href ||
                      currentPath.startsWith(item.href)}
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
                  {$_("navigation.main.portfolio")}
                </div>
                <ul
                  role="menu"
                  tabindex="0"
                  class="dropdown-content menu bg-base-100 rounded-box z-[1] w-52 p-2 shadow-lg border border-gray-200"
                >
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
                  {$_("navigation.main.plan")}
                </div>
                <ul
                  role="menu"
                  tabindex="0"
                  class="dropdown-content menu bg-base-100 rounded-box z-[1] w-52 p-2 shadow-lg border border-gray-200"
                >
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
            <div class="avatar placeholder">
              <div class="bg-secondary text-neutral-content w-8 h-8 rounded-full flex items-center justify-center text-xs">
                {#if $currentUser}
                  <span>{$currentUser.email[0].toUpperCase()}</span>
                {/if}
              </div>
            </div>
            <NavbarLanguageSelector />
          </div>
        </div>

        <div class="hidden md:block">
          <div class="flex items-center space-x-4">
            <!-- Avatar utilisateur -->
            <div class="avatar placeholder">
              <div class="bg-secondary text-neutral-content w-8 h-8 rounded-full flex items-center justify-center text-sm">
                {#if $currentUser}
                  <span>{$currentUser.email[0].toUpperCase()}</span>
                {/if}
              </div>
            </div>

            <!-- Sélecteur de langue -->
            <NavbarLanguageSelector />

            <!-- Bouton de déconnexion -->
            <button
              on:click={() => authActions.signOut()}
              class="rounded-md px-3 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 hover:text-white cursor-pointer"
              aria-label="Déconnexion"
              role="menuitem"
              tabindex="-1"
              id="user-menu-item-2"
            >
              <i class="bi bi-box-arrow-right"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  </nav>

  <slot />
</div>
