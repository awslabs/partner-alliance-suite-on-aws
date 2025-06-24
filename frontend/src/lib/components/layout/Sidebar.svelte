<script lang="ts">
  import { page } from '$app/stores';
  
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

<aside class="sidebar">
  <nav class="sidebar-nav">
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
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          <span>Nouvelle référence</span>
        </a>
        <a href="/dashboard/packaged-offerings/create" class="quick-action secondary">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          <span>Nouvelle offre</span>
        </a>
        <a href="/dashboard/apn-designations/create" class="quick-action accent">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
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

<style>
  .sidebar {
    width: 280px;
    height: calc(100vh - 80px);
    background: white;
    border-right: 1px solid #e5e7eb;
    display: flex;
    flex-direction: column;
    position: fixed;
    left: 0;
    top: 80px;
    z-index: 30;
    overflow-y: auto;
  }
  
  .sidebar-nav {
    flex: 1;
    padding: 1.5rem 1rem;
    display: flex;
    flex-direction: column;
    gap: 2rem;
  }
  
  .nav-section-title {
    font-size: 0.75rem;
    font-weight: 600;
    color: #6b7280;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    margin: 0 0 1rem 0;
    padding: 0 0.75rem;
  }
  
  .nav-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }
  
  .nav-item {
    margin: 0;
  }
  
  .nav-link {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.75rem;
    border-radius: 0.5rem;
    text-decoration: none;
    color: #374151;
    transition: all 0.2s;
    position: relative;
  }
  
  .nav-link:hover {
    background: #f3f4f6;
    color: #1f2937;
  }
  
  .nav-link.active {
    background: #dbeafe;
    color: #1e40af;
    font-weight: 500;
  }
  
  .nav-link.active::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 3px;
    height: 1.5rem;
    background: #3b82f6;
    border-radius: 0 2px 2px 0;
  }
  
  .nav-icon {
    width: 1.25rem;
    height: 1.25rem;
    flex-shrink: 0;
  }
  
  .nav-icon svg {
    width: 100%;
    height: 100%;
  }
  
  .nav-content {
    flex: 1;
    min-width: 0;
  }
  
  .nav-title {
    display: block;
    font-size: 0.875rem;
    font-weight: 500;
    line-height: 1.2;
  }
  
  .nav-description {
    display: block;
    font-size: 0.75rem;
    color: #6b7280;
    line-height: 1;
    margin-top: 0.125rem;
  }
  
  .nav-link.active .nav-description {
    color: #3b82f6;
  }
  
  .quick-actions {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  
  .quick-action {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 0.75rem;
    border-radius: 0.375rem;
    text-decoration: none;
    font-size: 0.75rem;
    font-weight: 500;
    transition: all 0.2s;
  }
  
  .quick-action.primary {
    background: #eff6ff;
    color: #1e40af;
    border: 1px solid #bfdbfe;
  }
  
  .quick-action.primary:hover {
    background: #dbeafe;
    border-color: #93c5fd;
  }
  
  .quick-action.secondary {
    background: #f8fafc;
    color: #475569;
    border: 1px solid #e2e8f0;
  }
  
  .quick-action.secondary:hover {
    background: #f1f5f9;
    border-color: #cbd5e1;
  }
  
  .quick-action.accent {
    background: #ecfdf5;
    color: #065f46;
    border: 1px solid #a7f3d0;
  }
  
  .quick-action.accent:hover {
    background: #d1fae5;
    border-color: #6ee7b7;
  }
  
  .quick-action svg {
    width: 0.875rem;
    height: 0.875rem;
  }
  
  .sidebar-footer {
    border-top: 1px solid #e5e7eb;
    padding: 1rem;
  }
  
  .footer-content {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }
  
  .app-info {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  
  .app-version {
    font-size: 0.75rem;
    color: #6b7280;
    font-family: monospace;
  }
  
  .app-status {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    font-size: 0.75rem;
    color: #6b7280;
  }
  
  .status-indicator {
    width: 0.5rem;
    height: 0.5rem;
    background: #10b981;
    border-radius: 50%;
    animation: pulse 2s infinite;
  }
  
  @keyframes pulse {
    0%, 100% {
      opacity: 1;
    }
    50% {
      opacity: 0.5;
    }
  }
  
  /* Responsive - masquer la sidebar sur mobile */
  @media (max-width: 1024px) {
    .sidebar {
      transform: translateX(-100%);
      transition: transform 0.3s ease-in-out;
    }
    
    /* On pourrait ajouter une classe pour l'afficher sur mobile avec un toggle */
  }
</style>