# Résumé des Scripts Disponibles

## 📋 Scripts de Génération

| Script | Commande | Description |
|--------|----------|-------------|
| **Génération Complète** | `npm run generate-demo-content` | Génère toutes les données de démonstration (113 clients, 14 offres, 8 Business Plans, ~98 SWOT, etc.) |
| **Génération Complète (Test)** | `npm run generate-demo-content:dry-run` | Mode test sans insertion en base |
| **Génération SWOT** | `npm run generate-business-plan-swot` | Génère uniquement Business Plans, SWOT et narratives (10 plans, ~111 SWOT) |
| **Génération SWOT (Test)** | `npm run generate-business-plan-swot:dry-run` | Mode test SWOT sans insertion |
| **Génération SWOT (Clean)** | `npm run generate-business-plan-swot:clean` | Avec nettoyage préalable |

## 🧹 Scripts de Nettoyage

| Script | Commande | Description |
|--------|----------|-------------|
| **Nettoyage Complet** | `npm run clean-tables-content` | Nettoie toutes les tables DynamoDB |
| **Nettoyage Complet (Force)** | `npm run clean-tables-content:force` | Sans confirmation |
| **Nettoyage SWOT** | `npm run clean-tables-content:business-plan` | Nettoie uniquement Business Plans, SWOT, Narratives |
| **Nettoyage SWOT (Force)** | `npm run clean-tables-content:business-plan:force` | Sans confirmation |

## 🔄 Scripts de Réinitialisation

| Script | Commande | Description |
|--------|----------|-------------|
| **Reset SWOT** | `npm run reset-business-plan-swot` | Nettoie et régénère les données SWOT |
| **Reset SWOT (Test)** | `npm run reset-business-plan-swot:dry-run` | Mode test sans modifications |
| **Reset SWOT (Force)** | `npm run reset-business-plan-swot:force` | Sans confirmation |

## 🔍 Scripts de Diagnostic

| Script | Commande | Description |
|--------|----------|-------------|
| **Statut Tables** | `npm run check-tables-status` | Vérifie l'existence et le contenu des tables |

## 🏗️ Scripts d'Infrastructure

| Script | Commande | Description |
|--------|----------|-------------|
| **Build** | `npm run build` | Compile TypeScript (Lambda + CDK) |
| **Deploy** | `npm run deploy` | Déploie l'infrastructure AWS |
| **Deploy (Hot)** | `npm run deploy:hot` | Déploiement rapide avec hotswap |
| **Destroy** | `npm run destroy` | Supprime l'infrastructure |

## 🧪 Scripts de Test

| Script | Commande | Description |
|--------|----------|-------------|
| **Tests** | `npm run test` | Exécute tous les tests |
| **Tests (Coverage)** | `npm run test:coverage` | Tests avec couverture |

## 📊 Flux de Travail Recommandés

### 🚀 Premier Déploiement
```bash
# 1. Déployer l'infrastructure
npm run deploy

# 2. Vérifier les tables
npm run check-tables-status

# 3. Générer toutes les données
npm run generate-demo-content
```

### 🎯 Développement SWOT
```bash
# 1. Vérifier l'état actuel
npm run check-tables-status

# 2. Tester la génération SWOT
npm run generate-business-plan-swot:dry-run

# 3. Générer les données SWOT
npm run generate-business-plan-swot
```

### 🔄 Mise à Jour des Données SWOT
```bash
# Option 1: Réinitialisation complète
npm run reset-business-plan-swot

# Option 2: Nettoyage puis génération
npm run clean-tables-content:business-plan
npm run generate-business-plan-swot
```

### 🧪 Tests et Validation
```bash
# 1. Tester sans impact
npm run generate-demo-content:dry-run

# 2. Vérifier l'état des tables
npm run check-tables-status

# 3. Nettoyer si nécessaire
npm run clean-tables-content:force
```

## ⚡ Raccourcis Utiles

### Développement Rapide
```bash
# Reset complet des données SWOT
npm run reset-business-plan-swot:force

# Vérification rapide
npm run check-tables-status
```

### Débogage
```bash
# Test de génération sans impact
npm run generate-business-plan-swot:dry-run

# Nettoyage forcé si problème
npm run clean-tables-content:business-plan:force
```

### Production
```bash
# Déploiement complet
npm run deploy && npm run generate-demo-content

# Vérification post-déploiement
npm run check-tables-status
```

## 📈 Données Générées

### Script Principal (`generate-demo-content`)
- **113** références clients
- **14** offres packagées  
- **9** désignations APN
- **2** matrices de solution
- **2** CVP + analyses Working Backwards
- **8** Business Plans
- **~98** éléments SWOT
- **4** narratives

### Script SWOT (`generate-business-plan-swot`)
- **10** Business Plans
- **~111** éléments SWOT (2-4 par catégorie)
- **10** narratives (100% couverture)

## 🔧 Dépannage Rapide

| Problème | Solution |
|----------|----------|
| Table manquante | `npm run deploy` |
| Données incohérentes | `npm run reset-business-plan-swot:force` |
| Erreur de compilation | `npm run build` |
| Permissions AWS | Vérifier `aws configure --profile dev` |
| Tests en échec | `npm run test:coverage` |

---

**Dernière mise à jour :** Décembre 2024  
**Scripts totaux :** 17  
**Catégories :** 5 (Génération, Nettoyage, Réinitialisation, Diagnostic, Infrastructure)