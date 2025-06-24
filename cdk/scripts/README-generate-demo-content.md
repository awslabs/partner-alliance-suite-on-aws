# Script de Génération de Contenu de Démonstration

## Description

Le script [`generate-demo-content.ts`](generate-demo-content.ts:1) génère automatiquement des données de démonstration cohérentes pour les tables DynamoDB du projet AWS Churros Machine.

## Données Générées

### Quantités
- **113 références clients** (Customer References)
- **14 package offerings** (Packaged Offerings)
- **9 APN designations** (APN Designations)

### Relations
- Les **Package Offerings** référencent entre 2 et 6 références clients chacun
- Les **APN Designations** référencent entre 2 et 4 références clients chacun
- Les **APN Designations** peuvent optionnellement référencer un Package Offering

## Structure des Données

### Customer References
- Entreprises fictives avec des noms réalistes
- Projets variés (Cloud Migration, Digital Transformation, etc.)
- Industries diversifiées (Technology, Finance, Healthcare, etc.)
- Régions géographiques multiples
- Services AWS utilisés (EC2, Lambda, S3, etc.)
- Contacts avec informations complètes
- Témoignages clients
- Statuts variés (active, inactive, pending, archived)

### Package Offerings
- 10 types d'offres différentes (Migration, Serverless, Data Analytics, etc.)
- Catégories organisées (Cloud Migration, DevOps & Automation, etc.)
- Durées réalistes (4-24 semaines)
- Modèles de pricing variés (fixed, hourly, custom)
- Relations avec les références clients
- Informations APN optionnelles

### APN Designations
- Types variés (Competency, Service Delivery, Service Ready, MSP)
- Désignations réelles AWS (Migration Competency, DevOps Competency, etc.)
- Statuts d'avancement (à démarrer, en cours, soumise, passée, archivée)
- Dates d'obtention et de renouvellement pour les désignations passées
- Relations avec références clients et package offerings

## Configuration

### Profil AWS
Le script utilise le profil AWS **"dev"** configuré dans `~/.aws/credentials`.

### Tables DynamoDB
- `CustomerReferences`
- `PackagedOfferings` 
- `APNDesignations`

## Usage

### Exécution
```bash
npm run generate-demo-content
```

### Prérequis
1. Profil AWS "dev" configuré
2. Tables DynamoDB déployées
3. Permissions DynamoDB appropriées

### Exemple de sortie
```
🚀 Génération du contenu de démonstration...

📊 Génération des données...
   ✅ 113 références clients générées
   ✅ 14 package offerings générés
   ✅ 9 APN designations générées

💾 Insertion dans DynamoDB...
📝 Insertion de 113 éléments dans CustomerReferences...
   ✅ Batch 1/5 inséré
   ✅ Batch 2/5 inséré
   ✅ Batch 3/5 inséré
   ✅ Batch 4/5 inséré
   ✅ Batch 5/5 inséré
📝 Insertion de 14 éléments dans PackagedOfferings...
   ✅ Batch 1/1 inséré
📝 Insertion de 9 éléments dans APNDesignations...
   ✅ Batch 1/1 inséré

🎉 Génération terminée avec succès !

📈 Résumé:
   • 113 références clients
   • 14 package offerings
   • 9 APN designations

🔗 Relations créées:
   • Package offerings → Customer references: 57 liens
   • APN designations → Customer references: 24 liens
   • APN designations → Package offerings: 8 liens
```

## Fonctionnalités

### Génération Intelligente
- **Cohérence des données** : Les relations entre entités sont logiques
- **Variété réaliste** : Utilisation de données diversifiées mais crédibles
- **Relations complexes** : Gestion des références croisées entre entités

### Insertion Optimisée
- **Batch processing** : Insertion par lots de 25 éléments
- **Gestion d'erreurs** : Retry et logging détaillé
- **Throttling protection** : Pauses entre les batches

### Données Réalistes
- **Noms d'entreprises** : 113+ noms d'entreprises fictives mais réalistes
- **Projets variés** : 15 types de projets différents
- **Services AWS** : Utilisation de vrais services AWS
- **Contacts complets** : Emails et téléphones générés automatiquement

## Sécurité

- Utilise le profil AWS configuré localement
- Pas de credentials hardcodés
- Données fictives uniquement
- Respect des bonnes pratiques AWS SDK

## Maintenance

### Modification des Données
Pour modifier les données générées, éditer les constantes dans le script :
- `COMPANY_NAMES` : Noms d'entreprises
- `PROJECT_TYPES` : Types de projets
- `INDUSTRIES` : Secteurs d'activité
- `PACKAGE_CATEGORIES` : Catégories d'offres

### Ajout de Nouvelles Relations
Les relations sont gérées dans les fonctions :
- `generatePackagedOfferings()` : Relations Package Offerings → Customer References
- `generateAPNDesignations()` : Relations APN → Customer References + Package Offerings

## Dépendances

- `@aws-sdk/client-dynamodb`
- `@aws-sdk/lib-dynamodb`
- `@aws-sdk/credential-providers`
- Types partagés du projet

## Voir Aussi

- [`clean-tables-content.ts`](clean-tables-content.ts:1) : Script de nettoyage des tables
- [`README.md`](README.md:1) : Documentation générale des scripts