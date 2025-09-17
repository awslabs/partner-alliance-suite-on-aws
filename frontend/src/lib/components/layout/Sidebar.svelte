<script lang="ts">
  import { _ } from '$lib/i18n';

  import { page } from "$app/stores";
  import Icon from "../ui/Icon.svelte";

  // Types pour les icônes
  type IconType = "dashboard" | "document-text" | "package" | "boxes" | "file-text" | "box";

  // Navigation items
  const navigationItems: Array<{
    title: string;
    href: string;
    icon: IconType;
    description: string;
  }> = [
    {
      title: $_("navigation.main.dashboard"),
      href: "/dashboard",
      icon: "dashboard",
      description: $t('common.vueDEnsemble'),
    },
    {
      title: "Customer References",
      href: "/dashboard/customer-references",
      icon: "file-text",
      description: $t('common.referencesClients'),
    },
    {
      title: "Packaged Offerings",
      href: "/dashboard/packaged-offerings",
      icon: "box",
      description: "Offres packagées",
    },
    {
      title: "APN Designations",
      href: "/dashboard/apn-designations",
      icon: "boxes",
      description: $t('common.designationsApn'),
    },
  ];

  // Fonction pour vérifier si un lien est actif
  const isActive = (href: string, currentPath: string) => {
    if (href === "/dashboard") {
      return currentPath === "/dashboard";
    }
    return currentPath.startsWith(href);
  };

  // Icônes SVG
  const icons = {
    dashboard: `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 5v4M16 5v4" />`,
    "document-text": `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />`,
    "file-text": `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />`,
    package: `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />`,
    box: `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />`,
    boxes: `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 4V2a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v2h4a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-4v4a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-4H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h4zM9 2v2h6V2H9zM3 6v3h4V6H3zm6 0v7h6V6H9zm8 0v3h4V6h-4z" />`,
  };
</script>

<aside
  class="w-70 h-[calc(100vh-80px)] bg-white border-r border-gray-200 flex flex-col fixed left-0 top-20 z-30 overflow-y-auto"
>
  <nav class="flex-1 p-6 flex flex-col gap-8">
    <div class="nav-section">
      <h3 class="nav-section-title">Navigation</h3>
      <ul class="nav-list">
        {#each navigationItems as item}
          <li class="nav-item">
            <a
              href={item.href}
              class="nav-link"
              class:active={isActive(item.href, $page.url.pathname)}
              data-sveltekit-preload-data="hover"
            >
              <div class="nav-icon">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {@html icons[item.icon]}
                </svg>
              </div>
              <div class="nav-content">
                <span class="nav-title">{item.title}</span>
                <span class="nav-description">{item.description}</span>
              </div>
            </a>
          </li>
        {/each}
      </ul>
    </div>

    <!-- Actions rapides -->
    <div class="nav-section">
      <h3 class="nav-section-title">Actions rapides</h3>
      <div class="quick-actions">
        <a
          href="/dashboard/customer-references/create"
          class="quick-action primary"
        >
          <Icon name="new-item" />
          <span>Nouvelle référence</span>
        </a>
        <a
          href="/dashboard/packaged-offerings/create"
          class="quick-action secondary"
        >
          <Icon name="new-item" />
          <span>Nouvelle offre</span>
        </a>
        <a
          href="/dashboard/apn-designations/create"
          class="quick-action accent"
        >
          <Icon name="new-item" />
          <span>Nouvelle désignation</span>
        </a>
      </div>
    </div>
  </nav>

  <!-- Footer de la sidebar -->
  <div class="sidebar-footer">
    <div class="footer-content">
      <div class="app-info">
        <div class="app-version">v1.0.0</div>
        <div class="app-status">
          <div class="status-indicator"></div>
          <span>{$t('common.states.online')}</span>
        </div>
      </div>
    </div>
  </div>
</aside>

<!-- Tous les styles sont maintenant remplacés par les classes Tailwind et Daisy UI dans le template -->
