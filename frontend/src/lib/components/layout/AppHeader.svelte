<!--
  En-tête d'application avec sélecteur de langue
  Affiche la navigation principale et les contrôles utilisateur
-->
<script lang="ts">
  import { page } from "$app/stores";
  import { authStore, authActions } from "$lib/stores/auth";
  import { _ } from "$lib/i18n";
  import Icon from "$lib/components/ui/Icon.svelte";
  import LanguageSelector from "$lib/components/i18n/LanguageSelector.svelte";
  import { isMultiLanguageReady } from "$lib/i18n/services/multi-language.service";

  // Props
  export let showLanguageSelector = true;
  export let showUserMenu = true;
  export let className = "";

  // État local
  let userMenuOpen = false;

  // Fermer le menu utilisateur quand on clique ailleurs
  function handleWindowClick(event: MouseEvent) {
    const target = event.target as Element;
    // Ne pas fermer si on clique à l'intérieur du dropdown
    if (target && target.closest(".dropdown-end")) {
      return;
    }
    userMenuOpen = false;
  }

  // Fermer le menu utilisateur (usage programmatique)
  function closeUserMenu() {
    userMenuOpen = false;
  }

  // Navigation items
  $: navigationItems = [
    {
      href: "/dashboard",
      label: $_("navigation.dashboard"),
      icon: "house",
      active: $page.url.pathname === "/dashboard",
    },
    {
      href: "/business-plans",
      label: $_("navigation.businessPlans"),
      icon: "briefcase",
      active: $page.url.pathname.startsWith("/business-plans"),
    },
    {
      href: "/customer-references",
      label: $_("navigation.customerReferences"),
      icon: "people",
      active: $page.url.pathname.startsWith("/customer-references"),
    },
    {
      href: "/packaged-offerings",
      label: $_("navigation.packagedOfferings"),
      icon: "box",
      active: $page.url.pathname.startsWith("/packaged-offerings"),
    },
  ];
</script>

<svelte:window on:click={handleWindowClick} />

<header
  class="navbar bg-base-100 shadow-sm border-b border-base-200 {className}"
>
  <!-- Logo et titre -->
  <div class="navbar-start">
    <div class="dropdown lg:hidden">
      <div
        tabindex="0"
        role="button"
        class="btn btn-ghost"
        on:keydown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            e.currentTarget.click();
          }
        }}
        aria-label={$_("domains.common.general.menuDeNavigation")}
        aria-expanded="false"
        aria-haspopup="true"
      >
        <Icon name="list" size="md" />
      </div>
      <ul
        class="menu menu-sm dropdown-content mt-3 z-[1] p-2 shadow bg-base-100 rounded-box w-52"
      >
        {#each navigationItems as item}
          <li>
            <a
              href={item.href}
              class="flex items-center gap-2 {item.active ? 'active' : ''}"
              aria-current={item.active ? "page" : undefined}
            >
              <Icon name={item.icon} size="sm" />
              {item.label}
            </a>
          </li>
        {/each}
      </ul>
    </div>

    <a href="/dashboard" class="btn btn-ghost text-xl font-bold">
      <Icon name="aws" size="lg" className="text-orange-500" />
      <span class="hidden sm:inline">Partner Alliance Suite</span>
      <span class="sm:hidden">PAS</span>
    </a>
  </div>

  <!-- Navigation principale (desktop) -->
  <div class="navbar-center hidden lg:flex">
    <ul class="menu menu-horizontal px-1">
      {#each navigationItems as item}
        <li>
          <a
            href={item.href}
            class="flex items-center gap-2 {item.active ? 'active' : ''}"
            aria-current={item.active ? "page" : undefined}
          >
            <Icon name={item.icon} size="sm" />
            {item.label}
          </a>
        </li>
      {/each}
    </ul>
  </div>

  <!-- Actions utilisateur -->
  <div class="navbar-end gap-2">
    <!-- Sélecteur de langue -->
    {#if showLanguageSelector && $isMultiLanguageReady}
      <div class="hidden sm:block">
        <LanguageSelector
          variant="dropdown"
          size="sm"
          showFlags={true}
          showNames={false}
          className="language-selector-header"
        />
      </div>

      <!-- Version mobile compacte -->
      <div class="sm:hidden">
        <LanguageSelector
          variant="compact"
          size="sm"
          showFlags={true}
          showNames={false}
          className="language-selector-mobile"
        />
      </div>
    {/if}

    <!-- Menu utilisateur -->
    {#if showUserMenu && $authStore.isAuthenticated}
      <div class="dropdown dropdown-end">
        <div
          tabindex="0"
          role="button"
          class="btn btn-ghost btn-circle avatar"
          on:click|stopPropagation={() => (userMenuOpen = !userMenuOpen)}
          on:keydown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              userMenuOpen = !userMenuOpen;
            }
          }}
          aria-expanded={userMenuOpen}
          aria-haspopup="true"
          aria-label={$_("domains.common.general.menuUtilisateur")}
        >
          <div
            class="w-8 rounded-full bg-primary text-primary-content flex items-center justify-center"
          >
            <Icon name="person" size="sm" />
          </div>
        </div>

        {#if userMenuOpen}
          <ul
            class="menu menu-sm dropdown-content mt-3 z-[1] p-2 shadow bg-base-100 rounded-box w-52"
          >
            <li class="menu-title">
              <span>{$authStore.user?.email || $_("common.user")}</span>
            </li>
            <li>
              <a href="/profile" class="flex items-center gap-2">
                <Icon name="person-gear" size="sm" />
                {$_("navigation.profile")}
              </a>
            </li>
            <li>
              <a href="/settings" class="flex items-center gap-2">
                <Icon name="gear" size="sm" />
                {$_("navigation.settings")}
              </a>
            </li>
            <div class="divider my-1"></div>
            <li>
              <button
                type="button"
                class="flex items-center gap-2 text-error"
                on:click={() => {
                  authActions.signOut();
                  closeUserMenu();
                }}
                on:keydown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    authActions.signOut();
                    closeUserMenu();
                  }
                }}
                aria-label={$_("domains.common.general.seDConnecter")}
              >
                <Icon name="box-arrow-right" size="sm" />
                {$_("common.actions.logout")}
              </button>
            </li>
          </ul>
        {/if}
      </div>
    {:else if showUserMenu && !$authStore.isAuthenticated}
      <!-- Bouton de connexion -->
      <a href="/login" class="btn btn-primary btn-sm">
        <Icon name="box-arrow-in-right" size="sm" />
        <span class="hidden sm:inline">{$_("common.actions.login")}</span>
      </a>
    {/if}

    <!-- Indicateur de statut i18n (développement uniquement) -->
    {#if import.meta.env.DEV && !$isMultiLanguageReady}
      <div
        class="tooltip tooltip-bottom"
        data-tip={$_("domains.common.general.systMeI18nEnCoursDInitia")}
      >
        <div class="btn btn-ghost btn-circle btn-sm">
          <span class="loading loading-spinner loading-xs text-warning"></span>
        </div>
      </div>
    {/if}
  </div>
</header>

<style>
  /* Amélioration de l'accessibilité */
  .navbar a:focus-visible {
    outline: 2px solid hsl(var(--primary));
    outline-offset: 2px;
  }

  /* Animation pour le menu utilisateur */
  .dropdown-content {
    animation: fadeIn 0.2s ease-out;
  }

  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: translateY(-10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  /* Styles pour le sélecteur de langue */
  :global(.language-selector-header) {
    border: 1px solid hsl(var(--border-color, var(--fallback-bc)) / 0.2);
  }

  :global(.language-selector-mobile) {
    border: none;
  }

  /* Responsive design */
  @media (max-width: 640px) {
    .navbar {
      padding: 0.5rem;
    }

    .navbar-start .btn {
      padding: 0.5rem;
    }
  }

  /* Indicateur d'élément actif */
  .menu li > .active {
    background-color: hsl(var(--primary) / 0.1);
    color: hsl(var(--primary));
  }

  /* Amélioration du contraste */
  .menu li > a:hover {
    background-color: hsl(var(--base-200));
  }

  /* Animation pour les changements de langue */
  :global(.language-selector) {
    transition: opacity 0.2s ease-in-out;
  }

  :global(.language-selector.loading) {
    opacity: 0.7;
    pointer-events: none;
  }
</style>
