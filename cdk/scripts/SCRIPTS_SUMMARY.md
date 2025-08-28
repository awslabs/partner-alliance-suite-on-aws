# Résumé des Scripts Disponibles

## 📋 Scripts de Génération

| Script | Commande | Description |
|--------|----------|-------------|
| **Génération Complète** | `npm run generate-demo-content` | Génère toutes les données de démonstration (113 clients, 14 offres, 8 Business Plans, ~98 SWOT, etc.) - Narratives exclues |
| **Génération Complète (Test)** | `npm run generate-demo-content:dry-run` | Mode test sans insertion en base |


## 🧹 Scripts de Nettoyage

| Script | Commande | Description |
|--------|----------|-------------|
| **Nettoyage Complet** | `npm run clean-tables-content` | Nettoie toutes les tables DynamoDB |
| **Nettoyage Complet (Force)** | `npm run clean-tables-content:force` | Sans confirmation |


## 🔄 Scripts de Réinitialisation

| Script | Commande | Description |
|--------|----------|-------------|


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

### 🔄 Mise à Jour des Données
```bash
# Nettoyage puis génération
npm run clean-tables-content:force
npm run generate-demo-content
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
# Rechargement complet
npm run reload

# Vérification rapide
npm run check-tables-status
```

### Débogage
```bash
# Test de génération sans impact
npm run generate-demo-content:dry-run

# Nettoyage forcé si problème
npm run clean-tables-content:force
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
- **0** narratives (génération désactivée)



## 🔧 Dépannage Rapide

| Problème | Solution |
|----------|----------|
| Table manquante | `npm run deploy` |
| Données incohérentes | `npm run clean-tables-content:force && npm run generate-demo-content` |
| Erreur de compilation | `npm run build` |
| Permissions AWS | Vérifier `aws configure --profile dev` |
| Tests en échec | `npm run test:coverage` |

---

**Dernière mise à jour :** Décembre 2024  
**Scripts totaux :** 12  
**Catégories :** 4 (Génération, Nettoyage, Diagnostic, Infrastructure)