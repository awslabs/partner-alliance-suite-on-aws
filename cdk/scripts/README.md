# Scripts de Déploiement et Debug

Ce dossier contient les scripts utilitaires pour le déploiement et le debugging de l'infrastructure AWS.

## 📁 Scripts Disponibles

### 🚀 Déploiement
- **`deploy.ps1`** - Script de déploiement pour Windows (PowerShell)
- **`deploy.sh`** - Script de déploiement pour Unix/Linux/macOS (Bash)

### 🧹 Maintenance
- **`clean-retained-resources.ps1`** - Nettoyage des ressources AWS en mode RETAIN
- **`create-test-user.ps1`** - Création d'utilisateur de test Cognito

### ⚙️ Configuration Frontend
- **`generate-frontend-config.ps1`** - Génération automatique de la configuration frontend depuis les stacks CDK
- **`test-config-generation.ps1`** - Test du script de génération de configuration

### 🔍 Debug
- **`debug-token.ps1`** - Utilitaire pour débugger les tokens JWT Cognito

## ⚠️ Scripts de Test Supprimés

Les anciens scripts de test PowerShell ont été **remplacés par des tests TypeScript** plus portables et maintenables :

### ❌ Scripts Supprimés (Obsolètes)
- `test-end-to-end-simple.ps1` → `npm run test:e2e`
- `test-end-to-end.ps1` → `npm run test:e2e`
- `test-integration-simple.ps1` → `npm run test:integration:simple`
- `test-integration-technique.ps1` → `npm run test:integration:technical`
- `test-api-real.ps1` → `npm run test:e2e`
- `test-api-with-auth.ps1` → `npm run test:e2e`
- `test-api.ps1` → `npm run test:integration:simple`
- `test-api.sh` → `npm run test:integration:simple`

## 🧪 Nouveaux Tests TypeScript

Utilisez maintenant les commandes npm pour les tests :

```bash
# Tests rapides (recommandé pour le développement)
npm run test:integration:simple

# Tests d'intégration technique
npm run test:integration:technical

# Tests end-to-end complets
npm run test:e2e

# Tous les tests d'intégration
npm run test:integration

# Tests unitaires + intégration
npm run test:all
```

## 🧹 Scripts de Maintenance

### Nettoyage des Ressources RETAIN

```powershell
# Nettoyer toutes les ressources en mode RETAIN
.\scripts\clean-retained-resources.ps1

# Avec un profil AWS spécifique
.\scripts\clean-retained-resources.ps1 -AwsProfile production
```

**⚠️ ATTENTION :** Ce script supprime définitivement :
- Tous les User Pools Cognito
- Tous les domaines Cognito associés
- Toutes les tables DynamoDB de l'application

### Création d'Utilisateur de Test

```powershell
# Créer un utilisateur de test avec les valeurs par défaut
.\scripts\create-test-user.ps1

# Personnaliser l'utilisateur
.\scripts\create-test-user.ps1 -Username "admin" -Email "admin@example.com" -Password "AdminPass123!"

# Avec un profil AWS spécifique
.\scripts\create-test-user.ps1 -AwsProfile production -Username "testuser"
```

**Valeurs par défaut :**
- Username: `testuser`
- Email: `testuser@example.com`
- Password: `TestPassword123!`
- Profil AWS: `dev`

## ⚙️ Configuration Frontend

### Génération de Configuration Automatique

Le script [`generate-frontend-config.ps1`](generate-frontend-config.ps1:1) extrait automatiquement la configuration des stacks CDK déployées et génère un fichier JSON pour le frontend.

```powershell
# Génération avec les paramètres par défaut
.\scripts\generate-frontend-config.ps1

# Avec un profil AWS spécifique
.\scripts\generate-frontend-config.ps1 -AwsProfile production

# Avec environnement personnalisé
.\scripts\generate-frontend-config.ps1 -AwsProfile dev -Environment staging
```

**Paramètres :**
- `AwsProfile` : Profil AWS à utiliser (défaut: `dev`)
- `Environment` : Environnement cible (défaut: `dev`)

**Fichier généré :** [`frontend/src/aws-config.json`](../../frontend/src/aws-config.json:1)

**Contenu extrait :**
- Configuration Cognito (User Pool, Client, Identity Pool)
- URL de l'API Gateway
- Région AWS et métadonnées
- Endpoints API disponibles

### Test de Génération

```powershell
# Tester la génération de configuration
.\scripts\test-config-generation.ps1

# Avec un profil spécifique
.\scripts\test-config-generation.ps1 -AwsProfile production
```

### Utilisation dans le Frontend

Le fichier [`frontend/src/lib/utils/aws-config.ts`](../../frontend/src/lib/utils/aws-config.ts:1) charge automatiquement la configuration :

```typescript
import { awsConfig, getApiEndpoint } from '$lib/utils/aws-config';

// Utilisation de la configuration
const apiUrl = getApiEndpoint('customerReferences');
const userPoolId = awsConfig.aws.userPoolId;
```

**Avantages :**
- ✅ **Automatisation** : Plus de configuration manuelle
- ✅ **Synchronisation** : Configuration toujours à jour avec les stacks
- ✅ **Validation** : Vérification automatique des valeurs
- ✅ **Fallback** : Configuration par défaut si le fichier n'existe pas

## 📖 Documentation

- **`../TEST_GUIDE.md`** - Guide complet des nouveaux tests TypeScript
- **`../MIGRATION_POWERSHELL_TO_TYPESCRIPT.md`** - Documentation de la migration

## 🎯 Avantages de la Migration

- ✅ **Portabilité** : Fonctionne sur Windows, macOS, Linux
- ✅ **Performance** : 3x plus rapide que les anciens scripts
- ✅ **Maintenabilité** : Code TypeScript avec types et intellisense
- ✅ **Intégration** : Jest natif avec reporting avancé