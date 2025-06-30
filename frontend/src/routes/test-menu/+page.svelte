<script lang="ts">
  // Portfolio items (grouped under dropdown)
  const portfolioItems = [
    {
      href: "/dashboard/customer-references",
      label: "Références Clients",
      icon: "users",
    },
    {
      href: "/dashboard/packaged-offerings",
      label: "Offres Packagées",
      icon: "cube",
    },
    {
      href: "/dashboard/apn-designations",
      label: "Désignations APN",
      icon: "badge-check",
    },
  ];

  // Design items (grouped under dropdown)
  const designItems = [
    {
      href: "/dashboard/roadmap",
      label: "Roadmap",
      icon: "map",
    },
    {
      href: "/dashboard/offer",
      label: "Offre",
      icon: "arrow-left",
    },
  ];

  // Simulate current path for demo
  let currentPath = "/dashboard/customer-references";
  
  // Check if current path is within portfolio section
  $: isPortfolioActive = portfolioItems.some(item => currentPath.startsWith(item.href));
  
  // Check if current path is within design section
  $: isDesignActive = designItems.some(item => currentPath.startsWith(item.href));
</script>

<svelte:head>
  <title>Test Menu - Portfolio Dropdown</title>
</svelte:head>

<div class="min-h-screen bg-gray-100">
  <!-- Navigation Bar -->
  <nav class="bg-gray-800">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="flex h-16 items-center justify-between">
        <div class="flex items-center">
          <div class="shrink-0">
            <img
              class="size-8"
              src="https://tailwindcss.com/plus-assets/img/logos/mark.svg?color=orange&shade=500"
              alt="Churros machine"
            />
          </div>
          <span class="rounded-md px-3 py-2 text-sm font-medium text-white"
            >Churros Machine</span
          >
          <div class="hidden md:block">
            <div class="ml-10 flex items-baseline space-x-4">
              <!-- Tableau de bord -->
              <a
                href="/dashboard"
                class="rounded-md px-3 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 hover:text-white"
                class:bg-gray-900={currentPath === "/dashboard"}
                class:text-white={currentPath === "/dashboard"}
              >
                Tableau de bord
              </a>

              <!-- Portfolio Dropdown -->
              <div class="dropdown dropdown-hover">
                <div
                  tabindex="0"
                  role="button"
                  class="rounded-md px-3 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 hover:text-white cursor-pointer flex items-center gap-1"
                  class:bg-gray-900={isPortfolioActive}
                  class:text-white={isPortfolioActive}
                >
                  Portfolio
                  <svg class="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
                <ul role="menu" tabindex="0" class="dropdown-content menu bg-base-100 rounded-box z-[1] w-52 p-2 shadow-lg border border-gray-200">
                  {#each portfolioItems as item}
                    <li>
                      <button
                        on:click={() => currentPath = item.href}
                        class="text-gray-700 hover:bg-gray-100 rounded-md w-full text-left"
                        class:bg-blue-50={currentPath.startsWith(item.href)}
                        class:text-blue-700={currentPath.startsWith(item.href)}
                        class:font-medium={currentPath.startsWith(item.href)}
                      >
                        {item.label}
                      </button>
                    </li>
                  {/each}
                </ul>
              </div>

              <!-- Design Dropdown -->
              <div class="dropdown dropdown-hover">
                <div
                  tabindex="0"
                  role="button"
                  class="rounded-md px-3 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 hover:text-white cursor-pointer flex items-center gap-1"
                  class:bg-gray-900={isDesignActive}
                  class:text-white={isDesignActive}
                >
                  Design
                  <svg class="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
                <ul role="menu" tabindex="0" class="dropdown-content menu bg-base-100 rounded-box z-[1] w-52 p-2 shadow-lg border border-gray-200">
                  {#each designItems as item}
                    <li>
                      <button
                        on:click={() => currentPath = item.href}
                        class="text-gray-700 hover:bg-gray-100 rounded-md w-full text-left"
                        class:bg-blue-50={currentPath.startsWith(item.href)}
                        class:text-blue-700={currentPath.startsWith(item.href)}
                        class:font-medium={currentPath.startsWith(item.href)}
                      >
                        {item.label}
                      </button>
                    </li>
                  {/each}
                </ul>
              </div>
            </div>
          </div>
        </div>
        <div class="hidden md:block">
          <div class="avatar avatar-placeholder">
            <div class="bg-secondary text-neutral-content w-10 rounded-full">
              <span>U</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </nav>

  <!-- Content Area -->
  <div class="py-10">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="bg-white shadow rounded-lg p-6">
        <h1 class="text-2xl font-bold text-gray-900 mb-4">Test des Menus Déroulants</h1>
        <p class="text-gray-600 mb-6">
          Cette page démontre les nouveaux menus déroulants "Portfolio" et "Design" qui regroupent les différentes sections :
        </p>
        
        <!-- Portfolio Section -->
        <div class="mb-8">
          <h2 class="text-xl font-semibold text-gray-900 mb-4">Menu Portfolio</h2>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            {#each portfolioItems as item}
              <div class="border rounded-lg p-4 hover:shadow-md transition-shadow">
                <h3 class="font-semibold text-gray-900 mb-2">{item.label}</h3>
                <p class="text-sm text-gray-600">
                  {#if item.label === "Références Clients"}
                    Gestion des références clients et témoignages
                  {:else if item.label === "Offres Packagées"}
                    Catalogue des offres et solutions packagées
                  {:else}
                    Gestion des désignations et certifications APN
                  {/if}
                </p>
                <button
                  on:click={() => currentPath = item.href}
                  class="mt-3 text-blue-600 hover:text-blue-800 text-sm font-medium"
                >
                  Simuler la navigation →
                </button>
              </div>
            {/each}
          </div>
        </div>

        <!-- Design Section -->
        <div class="mb-8">
          <h2 class="text-xl font-semibold text-gray-900 mb-4">Menu Design</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            {#each designItems as item}
              <div class="border rounded-lg p-4 hover:shadow-md transition-shadow">
                <h3 class="font-semibold text-gray-900 mb-2">{item.label}</h3>
                <p class="text-sm text-gray-600">
                  {#if item.label === "Roadmap"}
                    Planification et feuille de route des développements
                  {:else}
                    Gestion des offres et propositions commerciales
                  {/if}
                </p>
                <button
                  on:click={() => currentPath = item.href}
                  class="mt-3 text-green-600 hover:text-green-800 text-sm font-medium"
                >
                  Simuler la navigation →
                </button>
              </div>
            {/each}
          </div>
        </div>

        <div class="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 class="font-semibold text-blue-900 mb-2">État actuel :</h3>
          <p class="text-blue-800">
            Page simulée : <code class="bg-blue-100 px-2 py-1 rounded">{currentPath}</code>
          </p>
          <div class="mt-2 space-y-1 text-sm">
            <p class="text-blue-700">
              Le menu "Portfolio" est {isPortfolioActive ? 'actif' : 'inactif'} selon la page courante.
            </p>
            <p class="text-blue-700">
              Le menu "Design" est {isDesignActive ? 'actif' : 'inactif'} selon la page courante.
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>