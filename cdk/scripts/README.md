# Scripts Partner Alliance Suite on AWS

## Vue d'ensemble

Ce répertoire contient tous les scripts utilitaires pour l'application Partner Alliance Suite on AWS.

## 🚀 Démarrage Rapide

### Configuration Initiale Complète
```bash
# Rechargement complet (recommandé pour démarrer)
npm run reload
```

### Configuration Étape par Étape
```bash
# 1. Déployer l'infrastructure
npm run deploy

# 2. Générer la configuration frontend
npm run generate-frontend-config

# 3. Créer un utilisateur de test
npm run create-test-user

# 4. Générer des données de démonstration
npm run generate-demo-content
```

## 📋 Scripts Disponibles

### 🏗️ Infrastructure
- `npm run reload` - Rechargement complet de l'infrastructure
- `npm run deploy` - Déploiement de l'infrastructure
- `npm run destroy` - Destruction de l'infrastructure
- `npm run clean-retained-resources` - Nettoyage des ressources AWS

### ⚙️ Configuration
- `npm run generate-frontend-config` - Configuration frontend depuis les stacks AWS
- `npm run create-test-user` - Création d'utilisateur de test Cognito

### 📊 Données de Démonstration
- `npm run generate-demo-content` - Génération complète des données (inclut Enterprise)
- `npm run generate-enterprise-demo` - Génération spécifique Enterprise
- `npm run generate-enterprise-demo:dry-run` - Test génération Enterprise
- `npm run clean-tables-content` - Nettoyage des tables DynamoDB
- `npm run check-tables-status` - Vérification de l'état des tables

### 🔧 Utilitaires de Développement
- `pptx-utils/` - Utilitaires pour génération et validation PPTX
  - `generate-swot-pptx.ts` - Générateur de référence SWOT PPTX
  - `test-pptx-validity.ts` - Validateur de fichiers PPTX

## 📖 Documentation Détaillée

Pour plus d'informations sur les scripts spécifiques :

- [Utilitaires PPTX](./pptx-utils/README.md) - Génération et validation PowerPoint
- [Scripts TypeScript](./README_TYPESCRIPT_SCRIPTS.md) - Guide des scripts TypeScript
- [Rechargement Infrastructure](./README_RELOAD.md) - Guide de rechargement complet

- **[SCRIPTS_SUMMARY.md](./SCRIPTS_SUMMARY.md)** - Résumé complet de tous les scripts disponibles
- **[README_TYPESCRIPT_SCRIPTS.md](./README_TYPESCRIPT_SCRIPTS.md)** - Scripts TypeScript (configuration, utilisateurs)
- **[README_RELOAD.md](./README_RELOAD.md)** - Script de rechargement complet

## 🔧 Dépannage Rapide

| Problème | Solution |
|----------|----------|
| Table manquante | `npm run deploy` |
| Données incohérentes | `npm run clean-tables-content:force` |
| Erreur de compilation | `npm run build` |
| Permissions AWS | `aws configure --profile dev` |

---

**Dernière mise à jour :** Décembre 2024