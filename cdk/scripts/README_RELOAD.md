# 🔄 Script de Rechargement - reload.ts

## 📋 Description

Le script `reload.ts` effectue un **rechargement complet de l'infrastructure AWS** en 6 étapes automatisées. Il remplace l'ancien script PowerShell `reload.ps1` avec une version TypeScript plus robuste et cross-platform.

## 🎯 Usage

### Commande de Base
```bash
cd cdk
npm run reload
```

### Options Disponibles
```bash
# Rechargement complet (par défaut)
npm run reload

# Ignorer la génération de contenu de démonstration
npx ts-node scripts/reload.ts --skip-demo

# Mode simulation (affiche les commandes sans les exécuter)
npx ts-node scripts/reload.ts --dry-run

# Combinaison d'options
npx ts-node scripts/reload.ts --dry-run --skip-demo
```

## 🔄 Étapes du Rechargement

### 1. **Destruction de l'Infrastructure**
- Exécute `npm run destroy`
- Supprime toutes les stacks CloudFormation existantes
- Gère automatiquement les ressources protégées

### 2. **Nettoyage des Ressources Persistantes**
- Exécute `npm run clean-retained-resources`
- Supprime les tables DynamoDB orphelines
- Nettoie les User Pools Cognito persistants

### 3. **Redéploiement de l'Infrastructure**
- Exécute `npm run deploy`
- Redéploie toutes les stacks dans l'ordre correct
- Crée une infrastructure complètement fraîche

### 4. **Génération de la Configuration Frontend**
- Exécute `npm run generate-frontend-config`
- Génère le fichier `frontend/src/aws-config.json`
- Extrait les outputs des stacks pour le frontend

### 5. **Création d'un Utilisateur de Test**
- Exécute `npm run create-test-user`
- Crée un utilisateur de test dans Cognito
- Configure les permissions appropriées

### 6. **Génération du Contenu de Démonstration** *(optionnel)*
- Exécute `npm run generate-demo-content`
- Peuple la base de données avec des données d'exemple
- Peut être ignoré avec `--skip-demo`

## ⚠️ Avertissements

### 🚨 **Script Destructif**
- **Supprime TOUTES les données existantes**
- **Détruit complètement l'infrastructure**
- **Irréversible** - aucune sauvegarde automatique

### 🕐 **Durée d'Exécution**
- **Temps estimé** : 10-15 minutes
- **Dépend de** : taille de l'infrastructure et vitesse réseau
- **Étapes les plus longues** : déploiement et génération de contenu

### 🔐 **Prérequis**
- **AWS CLI configuré** avec le profil approprié
- **Credentials AWS valides** avec permissions suffisantes
- **Node.js et npm** installés
- **Répertoire de travail** : `cdk/`

## 🛠️ Fonctionnalités Avancées

### Vérification des Prérequis
Le script vérifie automatiquement :
- Présence du `package.json`
- Existence des scripts TypeScript requis
- Accessibilité des fichiers de configuration

### Gestion d'Erreurs
- **Arrêt immédiat** en cas d'erreur
- **Messages d'erreur détaillés** avec contexte
- **Conseils de dépannage** automatiques

### Logging Coloré
- **Étapes clairement identifiées** avec numérotation
- **Couleurs différentes** par type de message
- **Durée d'exécution** affichée pour chaque commande

### Mode Dry Run
- **Simulation complète** sans exécution
- **Validation des commandes** et de la logique
- **Test de la configuration** avant exécution réelle

## 📊 Comparaison avec l'Ancien Script

| Aspect | reload.ps1 (Ancien) | reload.ts (Nouveau) |
|--------|---------------------|---------------------|
| **Platform** | Windows PowerShell uniquement | Cross-platform (Node.js) |
| **Gestion d'erreurs** | Basique | Robuste avec try/catch |
| **Logging** | Minimal | Coloré et détaillé |
| **Options** | Aucune | --skip-demo, --dry-run |
| **Vérifications** | Aucune | Prérequis automatiques |
| **Documentation** | Inline limitée | Complète avec JSDoc |

## 🎯 Cas d'Usage Recommandés

### 🚀 **Développement Initial**
```bash
# Premier déploiement complet
npm run reload
```

### 🔧 **Après Changements Majeurs**
```bash
# Rechargement après modifications CDK importantes
npm run reload --skip-demo  # Plus rapide sans données de démo
```

### 🧪 **Tests et Validation**
```bash
# Tester la séquence sans exécution
npm run reload --dry-run

# Environnement de test propre
npm run reload --skip-demo
```

### 🐛 **Résolution de Problèmes**
```bash
# Quand l'infrastructure est corrompue
npm run reload

# Diagnostic avant rechargement
npx ts-node scripts/reload.ts --dry-run
```

## 🔍 Dépannage

### Erreurs Communes

#### **Credentials AWS**
```
❌ Erreur: Unable to locate credentials
💡 Solution: aws configure --profile dev
```

#### **Permissions Insuffisantes**
```
❌ Erreur: Access Denied
💡 Solution: Vérifiez les permissions IAM du profil
```

#### **Ressources Bloquées**
```
❌ Erreur: Resource in use
💡 Solution: Attendez ou nettoyez manuellement les ressources
```

### Logs de Debug
Pour plus de détails, consultez :
- Logs CloudFormation dans la console AWS
- Logs des scripts individuels
- Variables d'environnement AWS

## 🚀 Évolutions Futures

### Fonctionnalités Prévues
- **Sauvegarde automatique** avant destruction
- **Rollback** en cas d'échec de déploiement
- **Profils d'environnement** (dev, staging, prod)
- **Notifications** de fin d'exécution
- **Métriques** de performance et durée

### Intégrations Possibles
- **CI/CD pipelines** pour automatisation
- **Monitoring** avec CloudWatch
- **Alertes** Slack/Teams en cas d'échec
- **Rapports** de déploiement automatiques

Ce script constitue la **base solide** pour la gestion automatisée de votre infrastructure AWS ! 🎉