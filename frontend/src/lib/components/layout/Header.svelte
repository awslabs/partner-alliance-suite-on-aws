<script lang="ts">
  import { currentUser, authActions } from '$lib/stores/auth';
  
  let showUserMenu = false;
  
  const toggleUserMenu = () => {
    showUserMenu = !showUserMenu;
  };
  
  const handleSignOut = async () => {
    showUserMenu = false;
    await authActions.signOut();
  };
  
  // Fermer le menu si on clique ailleurs
  const handleClickOutside = (event: MouseEvent) => {
    const target = event.target as Element;
    if (!target.closest('.user-menu-container')) {
      showUserMenu = false;
    }
  };
</script>

<svelte:window on:click={handleClickOutside} />

<header class="header">
  <div class="header-content">
    <!-- Logo et titre -->
    <div class="header-brand">
      <div class="logo">
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-4m-5 0H3m2 0h4M9 7h6m-6 4h6m-6 4h6" />
        </svg>
      </div>
      <div class="brand-text">
        <h1>Churros Machine</h1>
        <span>Gestion AWS DDD</span>
      </div>
    </div>
    
    <!-- Menu utilisateur -->
    {#if $currentUser}
      <div class="user-menu-container">
        <button 
          class="user-menu-trigger"
          on:click|stopPropagation={toggleUserMenu}
          aria-expanded={showUserMenu}
          aria-haspopup="true"
        >
          <div class="user-avatar">
            <span>{$currentUser.email.charAt(0).toUpperCase()}</span>
          </div>
          <div class="user-info">
            <span class="user-email">{$currentUser.email}</span>
            <span class="user-role">Utilisateur</span>
          </div>
          <svg class="chevron" class:rotated={showUserMenu} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        
        {#if showUserMenu}
          <div class="user-menu-dropdown">
            <div class="menu-header">
              <div class="user-avatar-large">
                <span>{$currentUser.email.charAt(0).toUpperCase()}</span>
              </div>
              <div class="user-details">
                <div class="user-email-full">{$currentUser.email}</div>
                <div class="user-id">ID: {$currentUser.id.substring(0, 8)}...</div>
              </div>
            </div>
            
            <div class="menu-divider"></div>
            
            <div class="menu-items">
              <a href="/dashboard" class="menu-item">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                        d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z" />
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 5v4M16 5v4" />
                </svg>
                Tableau de bord
              </a>
              
              <button class="menu-item danger" on:click={handleSignOut}>
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                        d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                </svg>
                Se déconnecter
              </button>
            </div>
          </div>
        {/if}
      </div>
    {/if}
  </div>
</header>

<style>
  .header {
    background: white;
    border-bottom: 1px solid #e5e7eb;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    position: sticky;
    top: 0;
    z-index: 50;
  }
  
  .header-content {
    max-width: 100%;
    margin: 0 auto;
    padding: 1rem 1.5rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  
  .header-brand {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
  
  .logo {
    width: 2.5rem;
    height: 2.5rem;
    background: #3b82f6;
    color: white;
    border-radius: 0.5rem;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  
  .logo svg {
    width: 1.5rem;
    height: 1.5rem;
  }
  
  .brand-text h1 {
    font-size: 1.25rem;
    font-weight: 700;
    color: #1f2937;
    margin: 0;
    line-height: 1.2;
  }
  
  .brand-text span {
    font-size: 0.75rem;
    color: #6b7280;
    display: block;
    line-height: 1;
  }
  
  .user-menu-container {
    position: relative;
  }
  
  .user-menu-trigger {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.5rem;
    background: none;
    border: none;
    border-radius: 0.5rem;
    cursor: pointer;
    transition: background-color 0.2s;
  }
  
  .user-menu-trigger:hover {
    background: #f9fafb;
  }
  
  .user-avatar {
    width: 2rem;
    height: 2rem;
    background: #3b82f6;
    color: white;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.875rem;
    font-weight: 600;
  }
  
  .user-info {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    text-align: left;
  }
  
  .user-email {
    font-size: 0.875rem;
    font-weight: 500;
    color: #1f2937;
    line-height: 1.2;
  }
  
  .user-role {
    font-size: 0.75rem;
    color: #6b7280;
    line-height: 1;
  }
  
  .chevron {
    width: 1rem;
    height: 1rem;
    color: #6b7280;
    transition: transform 0.2s;
  }
  
  .chevron.rotated {
    transform: rotate(180deg);
  }
  
  .user-menu-dropdown {
    position: absolute;
    top: 100%;
    right: 0;
    margin-top: 0.5rem;
    width: 280px;
    background: white;
    border: 1px solid #e5e7eb;
    border-radius: 0.75rem;
    box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
    z-index: 50;
    overflow: hidden;
  }
  
  .menu-header {
    padding: 1rem;
    background: #f9fafb;
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
  
  .user-avatar-large {
    width: 2.5rem;
    height: 2.5rem;
    background: #3b82f6;
    color: white;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1rem;
    font-weight: 600;
    flex-shrink: 0;
  }
  
  .user-details {
    flex: 1;
    min-width: 0;
  }
  
  .user-email-full {
    font-size: 0.875rem;
    font-weight: 500;
    color: #1f2937;
    margin-bottom: 0.25rem;
    word-break: break-all;
  }
  
  .user-id {
    font-size: 0.75rem;
    color: #6b7280;
    font-family: monospace;
  }
  
  .menu-divider {
    height: 1px;
    background: #e5e7eb;
  }
  
  .menu-items {
    padding: 0.5rem;
  }
  
  .menu-item {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    width: 100%;
    padding: 0.75rem;
    background: none;
    border: none;
    border-radius: 0.5rem;
    text-decoration: none;
    color: #374151;
    font-size: 0.875rem;
    cursor: pointer;
    transition: background-color 0.2s;
  }
  
  .menu-item:hover {
    background: #f3f4f6;
  }
  
  .menu-item.danger {
    color: #dc2626;
  }
  
  .menu-item.danger:hover {
    background: #fef2f2;
  }
  
  .menu-item svg {
    width: 1rem;
    height: 1rem;
    flex-shrink: 0;
  }
  
  /* Responsive */
  @media (max-width: 640px) {
    .header-content {
      padding: 0.75rem 1rem;
    }
    
    .user-info {
      display: none;
    }
    
    .user-menu-dropdown {
      width: 260px;
      right: -1rem;
    }
  }
</style>