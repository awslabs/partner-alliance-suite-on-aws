# Backend CDK

## 🚀 Quick Start

### 1. Configuration Initiale

```bash
# Copier le template de configuration
cp .env.example .env

# Modifier .env avec votre profil AWS
# AWS_PROFILE=dev
# AWS_REGION=us-east-1
```

### 2. Configurer AWS CLI

Assurez-vous que votre profil AWS est configuré dans `~/.aws/credentials` :

```ini
[dev]
aws_access_key_id = YOUR_ACCESS_KEY
aws_secret_access_key = YOUR_SECRET_KEY
region = us-east-1
```

### 3. Déployer

```bash
npm run deploy
```

**Note** : Tous les scripts utilisent automatiquement les variables définies dans `.env`. Voir [ENV_MIGRATION_GUIDE.md](./ENV_MIGRATION_GUIDE.md) pour plus de détails.

---

## Structure du Projet

- `src/` - Code source des fonctions Lambda
- `lib/` - Stacks CDK (infrastructure)
- `test/` - Tests unitaires et d'intégration
- `scripts/` - Scripts utilitaires
- `.env` - Configuration locale (non versionné)
- `.env.example` - Template de configuration (versionné)

## Commandes Principales

```bash
# Build et tests
npm run build
npm test

# Tests en mode développement
npm run test:watch

# Rapport HTML complet (génère + ouvre automatiquement)
npm run test:report

# Déploiement
npm run deploy                    # 🚀 Déploiement complet automatique (recommandé)
                                  #    1. Build
                                  #    2. Deploy Backend
                                  #    3. Generate frontend config
                                  #    4. Build frontend
                                  #    5. Deploy frontend
                                  #    6. Update Cognito callbacks
npm run deploy -- --verbose       # Mode verbose (affiche tous les détails)
npm run deploy:cdk-only           # Déploie uniquement CDK (sans post-config)
npm run deploy:hot                # Déploiement rapide avec hotswap (dev uniquement)

# Génération de données
npm run generate-demo-content     # Génère toutes les données de démo
npm run clean-tables-content      # Nettoie les tables DynamoDB

# Configuration frontend (dev local uniquement)
npm run generate-frontend-config  # Génère aws-config.json pour dev local

# Nettoyage
npm run clean:commit
npm run clean-retained-resources  # Nettoie User Pools, Identity Pools, tables
```

## 🧪 Tests

### Workflow Simplifié
```bash
# Développement actif
npm run test:watch    # Mode watch rapide (sans coverage)

# Vérification avant commit
npm test              # Tests + coverage + erreurs visibles

# Analyse détaillée
npm run test:report   # Génère rapport HTML + ouvre automatiquement
```

### Rapports HTML
- **Coverage détaillé** par fichier avec métriques
- **Erreurs TypeScript** avec suggestions de correction
- **Tests échoués** avec stack traces complets
- **Ouverture automatique** dans le navigateur

## 🌐 Configuration Frontend

### Génération Automatique (Production)

Le fichier `aws-config.json` est **généré automatiquement** lors du déploiement CDK :

```bash
cd cdk
npm run deploy
```

La **FrontendStack** génère le fichier avec toutes les valeurs nécessaires :
- User Pool ID et Client ID
- Identity Pool ID
- URL de l'API Gateway
- Domaine Cognito
- Configuration régionale

**Aucun script manuel nécessaire !** ✨

### Génération Manuelle (Développement Local)

Pour le développement local uniquement :

```bash
cd cdk
npm run generate-frontend-config
```

Ce script :
1. Récupère les outputs des stacks CDK déployées
2. Génère `frontend/src/aws-config.json`
3. Permet de tester le frontend localement avec les vraies APIs

**Documentation complète** : [docs/frontend-config-generation.md](../docs/frontend-config-generation.md)

## Scripts de Nettoyage

```bash
# Nettoyage complet avant commit
npm run clean:commit

# Nettoyage des fichiers de test
npm run test:clean

# Nettoyage de la documentation obsolète
npm run clean:docs
```

## Documentation

Pour la documentation technique complète, consultez les steering rules dans le répertoire racine :

- `tech.md` - Stack technique et architecture
- `structure.md` - Structure du projet  
- `release-preparation.md` - Procédures de release
- `pptx-export-standards.md` - Standards d'export
