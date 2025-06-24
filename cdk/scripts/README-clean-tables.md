# Script de Nettoyage des Tables DynamoDB

## Description

Le script `clean-tables-content` permet de vider complètement le contenu de toutes les tables DynamoDB du projet Churros Machine.

## Tables concernées

- **CustomerReferences** - Références clients
- **PackagedOfferings** - Offres packagées
- **APNDesignations** - Désignations APN

## Utilisation

### Depuis la racine du projet

```bash
# Avec confirmation interactive
npm run clean-tables-content

# Sans confirmation (mode force)
npm run clean-tables-content:force
```

### Depuis le dossier CDK

```bash
cd cdk

# Avec confirmation interactive
npm run clean-tables-content

# Sans confirmation (mode force)
npm run clean-tables-content:force
```

### Exécution directe

```bash
cd cdk
cross-env AWS_PROFILE=dev npx ts-node scripts/clean-tables-content.ts

# Mode force (sans confirmation)
cross-env AWS_PROFILE=dev npx ts-node scripts/clean-tables-content.ts --force
```

## Fonctionnalités

- ✅ **Confirmation de sécurité** : Demande une confirmation avant suppression (sauf en mode `--force`)
- ✅ **Traitement par batch** : Traite les éléments par groupes de 25 pour éviter les timeouts
- ✅ **Gestion des clés composites** : Support des tables avec partition key et sort key
- ✅ **Logs détaillés** : Affichage du progrès et du nombre d'éléments supprimés
- ✅ **Gestion d'erreurs** : Arrêt propre en cas d'erreur avec code de sortie approprié
- ✅ **Mesure de performance** : Affichage du temps d'exécution total

## Variables d'environnement

- `AWS_PROFILE` : Profil AWS à utiliser (par défaut : `dev`)
- `AWS_REGION` : Région AWS (par défaut : `us-east-1`)

## Sécurité

⚠️ **ATTENTION** : Ce script supprime **DÉFINITIVEMENT** tout le contenu des tables DynamoDB. Cette action est **IRRÉVERSIBLE**.

- Utilisez toujours le mode interactif en développement
- Le mode `--force` est recommandé uniquement pour les scripts automatisés
- Assurez-vous d'avoir des sauvegardes si nécessaire

## Exemple de sortie

```
🚀 Démarrage du nettoyage des tables DynamoDB...

🧹 Nettoyage de la table CustomerReferences...
  ✅ 25 éléments supprimés jusqu'à présent...
  ✅ 42 éléments supprimés jusqu'à présent...
✨ Table CustomerReferences nettoyée avec succès ! 42 éléments supprimés au total.

🧹 Nettoyage de la table PackagedOfferings...
✨ Table PackagedOfferings nettoyée avec succès ! 15 éléments supprimés au total.

🧹 Nettoyage de la table APNDesignations...
✨ Table APNDesignations nettoyée avec succès ! 8 éléments supprimés au total.

🎉 Nettoyage terminé avec succès !
⏱️  Durée totale: 3.45 secondes
```

## Dépendances

Le script utilise les dépendances suivantes :

- `@aws-sdk/client-dynamodb` - Client AWS DynamoDB
- `@aws-sdk/lib-dynamodb` - Utilitaires DynamoDB
- `ts-node` - Exécution TypeScript
- `cross-env` - Gestion des variables d'environnement multi-plateforme

## Intégration

Le script peut être facilement intégré dans des pipelines CI/CD ou des scripts de réinitialisation d'environnement en utilisant le mode `--force`.