<!--
  Composant de debug pour tester le partage de session entre onglets
  À utiliser temporairement pour vérifier que la synchronisation fonctionne
-->
<script lang="ts">
  import { authStore, authActions } from '$lib/stores/auth';
  import { onMount } from 'svelte';
  
  let debugInfo = {
    currentTab: `Tab-${Math.random().toString(36).substr(2, 9)}`,
    storageType: '',
    sessionShared: false
  };
  
  onMount(() => {
    // Vérifier le type de stockage utilisé
    if (typeof window !== 'undefined') {
      try {
        // Tester si localStorage est utilisé pour OIDC
        const oidcKeys = Object.keys(localStorage).filter(key => 
          key.includes('oidc') || key.includes('user') || key.includes('state')
        );
        debugInfo.storageType = oidcKeys.length > 0 ? 'localStorage' : 'sessionStorage';
        debugInfo.sessionShared = oidcKeys.length > 0;
      } catch (error) {
        debugInfo.storageType = 'unknown';
      }
    }
  });
  
  const testTabSync = () => {
    // Simuler un événement de synchronisation
    const testData = {
      action: 'test',
      timestamp: Date.now(),
      tabId: debugInfo.currentTab
    };
    
    localStorage.setItem('aws-partner-alliance-auth-sync', JSON.stringify(testData));
    setTimeout(() => {
      localStorage.removeItem('aws-partner-alliance-auth-sync');
    }, 100);
  };
  
  const clearAuthStorage = () => {
    if (typeof window !== 'undefined') {
      // Nettoyer tout le stockage d'authentification
      Object.keys(localStorage).forEach(key => {
        if (key.includes('oidc') || key.includes('user') || key.includes('state') || key.includes('auth')) {
          localStorage.removeItem(key);
        }
      });
      
      Object.keys(sessionStorage).forEach(key => {
        if (key.includes('oidc') || key.includes('user') || key.includes('state') || key.includes('auth')) {
          sessionStorage.removeItem(key);
        }
      });
      
      console.log('Stockage d\'authentification nettoyé');
    }
  };
</script>

<div class="card bg-base-200 shadow-xl p-4 m-4">
  <h3 class="card-title text-sm">🔧 Debug Authentification</h3>
  
  <div class="grid grid-cols-2 gap-4 text-xs">
    <div>
      <strong>État Auth:</strong>
      <div class="ml-2">
        <div>Connecté: {$authStore.isAuthenticated ? '✅' : '❌'}</div>
        <div>Chargement: {$authStore.isLoading ? '⏳' : '✅'}</div>
        <div>Utilisateur: {$authStore.user?.email || 'Aucun'}</div>
      </div>
    </div>
    
    <div>
      <strong>Stockage:</strong>
      <div class="ml-2">
        <div>Type: {debugInfo.storageType}</div>
        <div>Partagé: {debugInfo.sessionShared ? '✅' : '❌'}</div>
        <div>Tab ID: {debugInfo.currentTab}</div>
      </div>
    </div>
  </div>
  
  <div class="card-actions justify-end mt-4">
    <button class="btn btn-xs btn-primary" on:click={testTabSync}>
      Test Sync
    </button>
    <button class="btn btn-xs btn-warning" on:click={clearAuthStorage}>
      Clear Storage
    </button>
    <button class="btn btn-xs btn-secondary" on:click={() => authActions.initialize()}>
      Re-init
    </button>
  </div>
  
  <div class="text-xs mt-2 opacity-70">
    💡 Ouvrez un nouvel onglet pour tester le partage de session
  </div>
</div>
</div>