<script lang="ts">
  import { onMount } from 'svelte';
  import { testAuthService } from '$lib/services/test-auth.service';
  import { apiService } from '$lib/services/api.service';

  let authStatus = 'En cours de vérification...';
  let testResult = '';
  let isLoading = false;

  onMount(async () => {
    await checkAuthStatus();
  });

  async function checkAuthStatus() {
    try {
      if (testAuthService.hasValidToken()) {
        authStatus = '✅ Token de test valide trouvé';
        await testApiCall();
      } else {
        authStatus = '❌ Aucun token de test valide';
      }
    } catch (error: any) {
      authStatus = `❌ Erreur: ${error?.message || error}`;
    }
  }

  async function setupTestAuth() {
    isLoading = true;
    testResult = 'Configuration de l\'authentification de test...';
    
    try {
      const result = await testAuthService.testDirectAuth();
      if (result.success) {
        testResult = '✅ Authentification de test configurée avec succès!';
        authStatus = '✅ Token de test valide';
        await testApiCall();
      } else {
        testResult = `❌ Échec de l'authentification: ${result.message}`;
      }
    } catch (error: any) {
      testResult = `❌ Erreur: ${error?.message || error}`;
    } finally {
      isLoading = false;
    }
  }

  async function testApiCall() {
    try {
      testResult += '\n\n🔄 Test d\'appel API...';
      
      // Test simple avec les désignations APN
      const response = await apiService.get('/apn-designations');
      testResult += '\n✅ Appel API réussi!';
      testResult += `\nNombre d'éléments: ${response.data?.length || 0}`;
      
    } catch (error: any) {
      testResult += `\n❌ Échec de l'appel API: ${error?.message || error}`;
    }
  }

  async function testBatchEndpoint() {
    isLoading = true;
    try {
      testResult = '🔄 Test de l\'endpoint batch...';
      
      // Test avec des IDs fictifs
      const response = await apiService.post('/customer-references/batch', {
        ids: ['test-id-1', 'test-id-2']
      });
      
      testResult += '\n✅ Endpoint batch fonctionne!';
      testResult += `\nRéponse: ${JSON.stringify(response, null, 2)}`;
      
    } catch (error: any) {
      testResult += `\n❌ Erreur endpoint batch: ${error?.message || error}`;
    } finally {
      isLoading = false;
    }
  }
</script>

<div class="container mx-auto p-6">
  <h1 class="text-3xl font-bold mb-6">Test d'Authentification</h1>
  
  <div class="bg-white rounded-lg shadow-md p-6 mb-6">
    <h2 class="text-xl font-semibold mb-4">Statut d'Authentification</h2>
    <p class="mb-4">{authStatus}</p>
    
    <button 
      on:click={setupTestAuth}
      disabled={isLoading}
      class="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded disabled:opacity-50"
    >
      {isLoading ? 'Configuration...' : 'Configurer l\'authentification de test'}
    </button>
  </div>

  <div class="bg-white rounded-lg shadow-md p-6 mb-6">
    <h2 class="text-xl font-semibold mb-4">Test des Endpoints</h2>
    
    <button 
      on:click={testBatchEndpoint}
      disabled={isLoading}
      class="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded disabled:opacity-50 mr-4"
    >
      {isLoading ? 'Test...' : 'Tester l\'endpoint batch'}
    </button>
  </div>

  {#if testResult}
    <div class="bg-gray-100 rounded-lg p-6">
      <h2 class="text-xl font-semibold mb-4">Résultats</h2>
      <pre class="whitespace-pre-wrap text-sm">{testResult}</pre>
    </div>
  {/if}

  <div class="mt-6 p-4 bg-blue-50 rounded-lg">
    <h3 class="font-semibold mb-2">Instructions:</h3>
    <ol class="list-decimal list-inside space-y-1 text-sm">
      <li>Cliquez sur "Configurer l'authentification de test" pour obtenir un token</li>
      <li>Une fois authentifié, testez l'endpoint batch</li>
      <li>Si tout fonctionne, allez sur <a href="/dashboard/apn-designations" class="text-blue-600 underline">/dashboard/apn-designations</a></li>
    </ol>
  </div>
</div>