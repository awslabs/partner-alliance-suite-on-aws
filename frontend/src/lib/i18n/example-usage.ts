/**
 * Exemple d'utilisation du système d'initialisation robuste i18n
 * Démontre comment utiliser les nouvelles fonctionnalités
 */

import { 
  initializeI18nRobust, 
  waitForI18nReady, 
  isI18nReady, 
  isInFallbackMode,
  initializationState,
  InitializationState,
  useTranslationValidation,
  validateTranslationKeys
} from '$lib/i18n';

/**
 * Exemple 1: Initialisation basique avec configuration personnalisée
 */
export async function basicInitializationExample() {
  console.log('🚀 Exemple d\'initialisation basique');
  
  try {
    await initializeI18nRobust({
      essentialKeys: [
        'common.actions.save',
        'common.actions.cancel',
        'navigation.main.dashboard'
      ],
      initTimeout: 10000,
      maxRetries: 2,
      strictValidation: false
    });
    
    console.log('✅ Initialisation réussie');
  } catch (error) {
    console.error('❌ Erreur d\'initialisation:', error);
  }
}

/**
 * Exemple 2: Attendre que l'i18n soit prêt
 */
export async function waitForReadyExample() {
  console.log('⏳ Attente que l\'i18n soit prêt...');
  
  try {
    await waitForI18nReady();
    console.log('✅ i18n est maintenant prêt !');
  } catch (error) {
    console.error('❌ Timeout ou erreur:', error);
  }
}

/**
 * Exemple 3: Vérification de l'état d'initialisation
 */
export function checkInitializationStatus() {
  console.log('🔍 Vérification de l\'état d\'initialisation');
  
  // Vérifier si l'i18n est prêt
  isI18nReady.subscribe(ready => {
    console.log(`i18n prêt: ${ready}`);
  });
  
  // Vérifier si on est en mode fallback
  isInFallbackMode.subscribe(fallback => {
    if (fallback) {
      console.warn('⚠️ Mode fallback activé - certaines traductions peuvent être indisponibles');
    }
  });
  
  // Suivre l'état d'initialisation
  initializationState.subscribe(state => {
    console.log(`État d'initialisation: ${state}`);
    
    switch (state) {
      case InitializationState.INITIALIZING:
        console.log('🔄 Initialisation en cours...');
        break;
      case InitializationState.PRELOADING_ESSENTIALS:
        console.log('📦 Chargement des traductions essentielles...');
        break;
      case InitializationState.VALIDATING:
        console.log('🔍 Validation de l\'initialisation...');
        break;
      case InitializationState.READY:
        console.log('✅ Système i18n prêt !');
        break;
      case InitializationState.FALLBACK_MODE:
        console.log('🆘 Mode fallback activé');
        break;
      case InitializationState.ERROR:
        console.log('❌ Erreur d\'initialisation');
        break;
    }
  });
}

/**
 * Exemple 4: Validation des traductions pour un composant
 */
export function componentValidationExample() {
  console.log('🔍 Exemple de validation de composant');
  
  // Créer un validateur pour un composant spécifique
  const validator = useTranslationValidation('MyComponent', [
    'common.actions.save',
    'common.actions.cancel',
    'myComponent.title',
    'myComponent.description'
  ]);
  
  // Vérifier si toutes les traductions sont disponibles
  const isReady = validator.isReady();
  console.log(`Composant prêt: ${isReady}`);
  
  // Obtenir les clés manquantes
  const missingKeys = validator.getMissingKeys();
  if (missingKeys.length > 0) {
    console.warn('⚠️ Clés manquantes:', missingKeys);
  }
  
  // Validation asynchrone
  validator.validateAsync().then(result => {
    console.log('Résultat de validation:', result);
  });
}

/**
 * Exemple 5: Validation rapide de clés
 */
export function quickValidationExample() {
  console.log('⚡ Exemple de validation rapide');
  
  const keysToCheck = [
    'common.actions.save',
    'common.actions.delete',
    'navigation.main.dashboard'
  ];
  
  const result = validateTranslationKeys(keysToCheck, {
    strict: false,
    includeFallback: true
  });
  
  console.log('Résultat de validation:', {
    valid: result.isValid,
    available: result.availableKeys.length,
    missing: result.missingKeys.length,
    locale: result.locale
  });
  
  if (!result.isValid) {
    console.warn('⚠️ Clés manquantes:', result.missingKeys);
  }
}

/**
 * Exemple 6: Utilisation dans un composant Svelte
 */
export const svelteComponentExample = `
<script lang="ts">
  import { onMount } from 'svelte';
  import { 
    isI18nReady, 
    isInFallbackMode, 
    waitForI18nReady,
    useTranslationValidation 
  } from '$lib/i18n';
  
  // Validation des traductions pour ce composant
  const validator = useTranslationValidation('MyComponent', [
    'common.actions.save',
    'common.actions.cancel',
    'myComponent.title'
  ]);
  
  let componentReady = false;
  
  onMount(async () => {
    // Attendre que l'i18n soit prêt
    await waitForI18nReady();
    
    // Valider que nos traductions sont disponibles
    const validation = await validator.validateAsync();
    
    if (validation.isValid) {
      componentReady = true;
    } else {
      console.warn('Traductions manquantes:', validation.missingKeys);
      // Continuer quand même si on accepte le mode dégradé
      componentReady = true;
    }
  });
</script>

{#if !componentReady}
  <div class="loading">
    <span class="loading loading-spinner"></span>
    Chargement des traductions...
  </div>
{:else}
  <!-- Contenu du composant -->
  <div class="component-content">
    {#if $isInFallbackMode}
      <div class="alert alert-warning">
        Mode de compatibilité activé
      </div>
    {/if}
    
    <!-- Utilisation normale des traductions -->
    <h1>{$_('myComponent.title')}</h1>
    <button class="btn btn-primary">
      {$_('common.actions.save')}
    </button>
  </div>
{/if}
`;

/**
 * Exemple 7: Gestion d'erreur avancée
 */
export async function advancedErrorHandlingExample() {
  console.log('🛡️ Exemple de gestion d\'erreur avancée');
  
  try {
    // Initialisation avec configuration stricte
    await initializeI18nRobust({
      strictValidation: true,
      initTimeout: 5000,
      maxRetries: 1
    });
    
    console.log('✅ Initialisation stricte réussie');
    
  } catch (error) {
    console.error('❌ Initialisation stricte échouée:', error);
    
    // Fallback vers une initialisation permissive
    try {
      await initializeI18nRobust({
        strictValidation: false,
        initTimeout: 10000,
        maxRetries: 3
      });
      
      console.log('✅ Initialisation permissive réussie');
      
    } catch (fallbackError) {
      console.error('❌ Échec complet de l\'initialisation:', fallbackError);
      
      // Ici, l'application devrait afficher une erreur à l'utilisateur
      // ou utiliser des traductions hardcodées en dernier recours
    }
  }
}

/**
 * Fonction utilitaire pour exécuter tous les exemples
 */
export async function runAllExamples() {
  console.log('🎯 Exécution de tous les exemples d\'utilisation');
  
  // Exemple 1: Initialisation basique
  await basicInitializationExample();
  
  // Exemple 2: Attendre que l'i18n soit prêt
  await waitForReadyExample();
  
  // Exemple 3: Vérification de l'état
  checkInitializationStatus();
  
  // Exemple 4: Validation de composant
  componentValidationExample();
  
  // Exemple 5: Validation rapide
  quickValidationExample();
  
  // Exemple 7: Gestion d'erreur avancée
  await advancedErrorHandlingExample();
  
  console.log('✅ Tous les exemples terminés');
}