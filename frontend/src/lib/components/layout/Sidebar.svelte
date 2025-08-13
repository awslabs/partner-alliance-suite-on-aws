<script lang="ts">
  import { page } from '$app/stores';
  import Icon from '../ui/Icon.svelte';
  
  // Types pour les icônes
  type IconType = 'dashboard' | 'users' | 'package' | 'badge';
  
  // Navigation items
  const navigationItems: Array<{
    title: string;
    href: string;
    icon: IconType;
    description: string;
  }> = [
    {
      title: 'Tableau de bord',
      href: '/dashboard',
      icon: 'dashboard',
      description: 'Vue d\'ensemble'
    },
    {
      title: 'Customer References',
      href: '/dashboard/customer-references',
      icon: 'users',
      description: 'Références clients'
    },
    {
      title: 'Packaged Offerings',
      href: '/dashboard/packaged-offerings',
      icon: 'package',
      description: 'Offres packagées'
    },
    {
      title: 'APN Designations',
      href: '/dashboard/apn-designations',
      icon: 'badge',
      description: 'Désignations APN'
    }
  ];
  
  // Fonction pour vérifier si un lien est actif
  const isActive = (href: string, currentPath: string) => {
    if (href === '/dashboard') {
      return currentPath === '/dashboard';
    }
    return currentPath.startsWith(href);
  };
  
  // Icônes SVG
  const icons = {
    dashboard: `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 5v4M16 5v4" />`,
    users: `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />`,
    package: `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />`,
    badge: `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />`
  };
</script>

<aside class="w-70 h-[calc(100vh-80px)] bg-white border-r border-gray-200 flex flex-col fixed left-0 top-20 z-30 overflow-y-auto">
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
        <a href="/dashboard/customer-references/create" class="quick-action primary">
          <Icon name="plus-add-2" />
          <span>Nouvelle référence</span>
        </a>
        <a href="/dashboard/packaged-offerings/create" class="quick-action secondary">
          <Icon name="plus-add-2" />
          <span>Nouvelle offre</span>
        </a>
        <a href="/dashboard/apn-designations/create" class="quick-action accent">
          <Icon name="plus-add-2" />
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
          <span>En ligne</span>
        </div>
      </div>
    </div>
  </div>
</aside>

<!-- Tous les styles sont maintenant remplacés par les classes Tailwind et Daisy UI dans le template -->