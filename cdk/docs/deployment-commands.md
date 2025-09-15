# Guide des Commandes de Déploiement

## 🚀 Commandes de Déploiement

### Déploiement Normal (Recommandé)
```bash
npm run deploy
```
**Usage** : Déploiement standard pour les mises à jour et nouveaux déploiements
**Comportement** : Build + Deploy sans nettoyage
**Quand l'utiliser** : 
- Déploiements de routine
- Mises à jour de code
- Ajout de nouvelles fonctionnalités

### Déploiement avec Nettoyage (Dépannage)
```bash
npm run deploy:clean
```
**Usage** : Déploiement avec nettoyage préalable des ressources problématiques
**Comportement** : Cleanup + Build + Deploy
**Quand l'utiliser** :
- ❌ Erreurs de déploiement Cognito ou Bedrock
- 🔄 Après changement de nom de projet
- 🧹 Nettoyage de ressources orphelines

### Déploiement Rapide (Développement)
```bash
npm run deploy:hot
```
**Usage** : Déploiement avec hotswap pour les changements rapides
**Comportement** : Build + Deploy avec hotswap
**Quand l'utiliser** :
- Développement actif
- Changements de code Lambda uniquement
- Tests rapides

## 🧹 Commandes de Nettoyage

### Nettoyage Complet (Avant Redéploiement)
```bash
npm run pre-deploy-cleanup
```
**Usage** : Nettoie toutes les ressources problématiques
**Comportement** : Cognito + Bedrock cleanup
**Quand l'utiliser** :
- Avant un redéploiement complet
- Résolution de conflits multiples
- Changement majeur d'infrastructure

### Nettoyage Cognito (Spécifique)
```bash
npm run clean-cognito-domains
```
**Usage** : Nettoie uniquement les domaines Cognito orphelins
**Comportement** : Supprime les domaines non utilisés
**Quand l'utiliser** :
- Erreur `AWS::Cognito::UserPoolDomain`
- Conflits de noms de domaine
- Domaines orphelins après destruction

### Nettoyage Bedrock (Spécifique)
```bash
npm run clean-bedrock-profiles
```
**Usage** : Nettoie uniquement les profils Bedrock problématiques
**Comportement** : Supprime les profils d'inférence non supportés
**Quand l'utiliser** :
- Erreur `foundation model does not support On Demand inference`
- Profils d'inférence orphelins
- Erreurs Claude4 InferenceProfile

## 🗑️ Commandes de Destruction

### Destruction Sécurisée (Recommandé)
```bash
npm run destroy
```
**Usage** : Destruction complète avec protection DynamoDB automatique
**Comportement** : Remove DynamoDB protection + CDK destroy
**Quand l'utiliser** :
- Suppression complète de l'infrastructure
- Nettoyage d'environnement
- Redéploiement complet

### Suppression Protection DynamoDB (Manuel)
```bash
npm run remove-dynamodb-protection
```
**Usage** : Supprime uniquement les protections DynamoDB
**Comportement** : Désactive deletion protection sur toutes les tables
**Quand l'utiliser** :
- Avant destruction manuelle
- Dépannage de problèmes de suppression
- Préparation à la destruction

## 📋 Workflows Recommandés

### 🆕 Premier Déploiement
```bash
cd cdk
npm run deploy
```

### 🔄 Déploiement de Routine
```bash
cd cdk
npm run deploy
```

### ❌ Résolution d'Erreurs de Déploiement
```bash
cd cdk
npm run deploy:clean  # Nettoyage automatique + déploiement
```

### 🧹 Nettoyage Manuel (si nécessaire)
```bash
cd cdk
# Identifier le problème spécifique
npm run clean-cognito-domains    # Pour erreurs Cognito
# OU
npm run clean-bedrock-profiles   # Pour erreurs Bedrock
# OU
npm run pre-deploy-cleanup       # Pour nettoyage complet

# Puis redéployer
npm run deploy
```

### 🗑️ Destruction Complète
```bash
cd cdk
npm run destroy  # Nettoyage automatique + destruction
```

## ⚠️ Précautions Importantes

### ❌ À NE PAS Faire
- **Ne jamais** utiliser `deploy:clean` pour les déploiements de routine
- **Ne jamais** exécuter les scripts de nettoyage sur un environnement de production sans vérification
- **Ne jamais** supprimer manuellement des ressources AWS sans comprendre les dépendances

### ✅ Bonnes Pratiques
- **Toujours** utiliser `deploy` pour les déploiements normaux
- **Seulement** utiliser `deploy:clean` en cas d'erreurs spécifiques
- **Vérifier** les logs avant et après les opérations de nettoyage
- **Tester** sur un environnement de développement avant la production

## 🔍 Diagnostic d'Erreurs

### Erreurs Cognito
**Symptômes** :
- `Invalid request provided: AWS::Cognito::UserPoolDomain`
- `UserPoolDomain CREATE_FAILED`

**Solution** :
```bash
npm run deploy:clean
```

### Erreurs Bedrock
**Symptômes** :
- `foundation model does not support On Demand inference`
- `Claude4SonnetInferenceProfile CREATE_FAILED`

**Solution** :
```bash
npm run deploy:clean
```

### Erreurs DynamoDB
**Symptômes** :
- Tables ne peuvent pas être supprimées
- `DeletionProtectionEnabled`

**Solution** :
```bash
npm run destroy  # Gère automatiquement les protections
```

## 📞 Support

Si les commandes standard ne résolvent pas le problème :

1. **Vérifiez les logs** détaillés de l'erreur
2. **Consultez** la documentation de dépannage spécifique
3. **Exécutez** les scripts de diagnostic individuels
4. **Contactez** l'équipe de développement avec les logs complets

---

**Auteur** : Partner Alliance Suite on AWS Team  
**Version** : 1.0.0  
**Dernière mise à jour** : Janvier 2025