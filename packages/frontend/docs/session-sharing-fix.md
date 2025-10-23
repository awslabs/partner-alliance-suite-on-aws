# Fix du Partage de Session Entre Onglets

## Problème Résolu

**Symptôme** : Lorsqu'un utilisateur ouvre un nouvel onglet (clic droit > "Ouvrir dans un nouvel onglet"), il doit se réauthentifier même s'il est déjà connecté dans l'onglet principal.

**Cause** : OIDC Client utilisait `sessionStorage` par défaut, qui n'est pas partagé entre les onglets.

## Solution Implémentée

### 1. Configuration du Stockage Partagé

**Fichier modifié** : `frontend/src/lib/services/auth.service.ts`

```typescript
// Configuration du UserManager OIDC avec stockage partagé entre onglets
const createUserManagerConfig = () => {
  const config = { ...COGNITO_OIDC_CONFIG };
  
  // Configuration du stockage partagé entre onglets (localStorage au lieu de sessionStorage)
  if (typeof window !== 'undefined') {
    config.userStore = new WebStorageStateStore({ store: window.localStorage });
    config.stateStore = new WebStorageStateStore({ store: window.localStorage });
  }
  
  return config;
};
```

### 2. Synchronisation Entre Onglets

**Fichier modifié** : `frontend/src/lib/stores/auth.ts`

- **Écoute des événements** : `storage` event listener pour détecter les changements dans les autres onglets
- **Notification automatique** : Propagation des événements de connexion/déconnexion/refresh de tokens
- **Synchronisation en temps réel** : Les changements d'état sont immédiatement reflétés dans tous les onglets

### 3. Événements Synchronisés

- ✅ **Connexion** : Quand un utilisateur se connecte dans un onglet, tous les autres onglets sont automatiquement connectés
- ✅ **Déconnexion** : Quand un utilisateur se déconnecte, tous les onglets sont déconnectés
- ✅ **Refresh de tokens** : Les tokens rafraîchis sont partagés entre tous les onglets

## Test de la Solution

### 1. Test Manuel

1. **Ouvrir l'application** dans un onglet
2. **Se connecter** normalement
3. **Clic droit sur un lien** > "Ouvrir dans un nouvel onglet"
4. **Vérifier** que le nouvel onglet est automatiquement connecté

### 2. Test avec le Composant Debug

Ajouter temporairement le composant debug dans une page :

```svelte
<script>
  import AuthDebug from '$lib/components/debug/AuthDebug.svelte';
</script>

<AuthDebug />
```

Le composant affiche :
- État de l'authentification en temps réel
- Type de stockage utilisé (doit être `localStorage`)
- Boutons de test pour vérifier la synchronisation

### 3. Test de Déconnexion

1. **Ouvrir plusieurs onglets** de l'application
2. **Se déconnecter** dans un onglet
3. **Vérifier** que tous les autres onglets sont automatiquement déconnectés

## Avantages de la Solution

### ✅ Expérience Utilisateur Améliorée
- **Plus de réauthentification** nécessaire lors de l'ouverture de nouveaux onglets
- **Navigation fluide** entre les onglets
- **Cohérence** de l'état d'authentification

### ✅ Sécurité Maintenue
- **Tokens stockés de manière sécurisée** dans localStorage
- **Expiration automatique** des tokens respectée
- **Déconnexion globale** quand nécessaire

### ✅ Performance
- **Pas de requêtes supplémentaires** pour vérifier l'authentification
- **Synchronisation légère** via localStorage events
- **Initialisation rapide** des nouveaux onglets

## Considérations Techniques

### Stockage localStorage vs sessionStorage

| Aspect | sessionStorage (avant) | localStorage (après) |
|--------|----------------------|---------------------|
| **Partage entre onglets** | ❌ Non | ✅ Oui |
| **Persistance** | Session seulement | Jusqu'à expiration |
| **Sécurité** | ✅ Bon | ✅ Bon |
| **Performance** | ✅ Rapide | ✅ Rapide |

### Nettoyage Automatique

- **Expiration des tokens** : Respectée automatiquement par OIDC Client
- **Déconnexion** : Nettoie automatiquement le localStorage
- **Événements de sync** : Nettoyés après 100ms pour éviter l'accumulation

## Monitoring et Debug

### Logs à Surveiller

```typescript
// Connexion réussie avec session partagée
logger.debug('Session restaurée depuis le stockage partagé');

// Synchronisation entre onglets
logger.error('Erreur lors de la synchronisation entre onglets:', error);
```

### Vérification du Stockage

Dans les DevTools > Application > Local Storage :
- Rechercher les clés contenant `oidc`, `user`, ou `state`
- Vérifier que les tokens sont présents et valides

## Rollback si Nécessaire

Si des problèmes apparaissent, il suffit de :

1. **Retirer la configuration** `userStore` et `stateStore` dans `auth.service.ts`
2. **Supprimer** les fonctions de synchronisation dans `auth.ts`
3. **Redéployer** - le système reviendra au comportement précédent

## Conclusion

Cette solution résout définitivement le problème de réauthentification entre onglets tout en maintenant la sécurité et les performances. L'expérience utilisateur est considérablement améliorée sans compromis technique.