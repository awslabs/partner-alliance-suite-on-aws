# Scripts de Démonstration Enterprise

## Vue d'ensemble

Les scripts de démonstration Enterprise permettent de générer des données d'entreprise réalistes pour tester et démontrer la fonctionnalité Enterprise de l'application Partner Alliance Suite on AWS.

## 🏢 Fonctionnalité Enterprise

La fonctionnalité Enterprise introduit un nouveau domaine central dans l'application : l'Entreprise. Cette fonctionnalité permet à l'utilisateur de configurer et gérer les informations détaillées de son entreprise qui seront utilisées comme référence dans l'ensemble des autres fonctionnalités de l'application.

### Caractéristiques
- **Une entreprise unique par utilisateur** dans le système
- **Données complètes** : nom, secteur, taille, CA, employés, siège, site web, description
- **Pré-peuplement IA** : possibilité de générer automatiquement certains champs
- **Validation robuste** : vérification de cohérence des données
- **Intégration transversale** : utilisée dans Business Plans, CVP, Solution Matrix, etc.

## 📋 Scripts Disponibles

### Script Principal
```bash
# Génération standard (entreprise par défaut)
npm run generate-enterprise-demo

# Mode test (pas d'insertion en base)
npm run generate-enterprise-demo:dry-run

# Génération avec variante spécifique
npm run generate-enterprise-demo -- --variant=1

# Affichage des statistiques seulement
npm run generate-enterprise-demo -- --stats
```

### Intégration avec le Système de Démo Global
```bash
# Génération complète incluant Enterprise (recommandé)
npm run generate-demo-content

# Mode test complet
npm run generate-demo-content:dry-run
```

## 🎯 Entreprises de Démonstration

Le système propose 3 entreprises de démonstration réalistes :

### 1. TechnoSolutions France (Défaut)
- **Secteur** : Technologies de l'information
- **Taille** : PME (85 employés)
- **CA** : 12,5M€
- **Localisation** : Paris, France
- **Spécialité** : Conseil en transformation digitale et solutions cloud AWS

### 2. CloudFirst Consulting
- **Secteur** : Conseil et services professionnels
- **Taille** : ETI (320 employés)
- **CA** : 45M€
- **Localisation** : Lyon, France
- **Spécialité** : Accompagnement cloud-native et architecture serverless

### 3. DataFlow Analytics
- **Secteur** : Intelligence artificielle
- **Taille** : PME (45 employés)
- **CA** : 8,2M€
- **Localisation** : Paris, France
- **Spécialité** : Solutions d'analytics et IA sur AWS

## 🔧 Variantes de Génération

### Variante 0 : Entreprise Complète (Défaut)
```bash
npm run generate-enterprise-demo -- --variant=0
```
- Toutes les données renseignées
- Pas de génération IA
- Données cohérentes et réalistes

### Variante 1 : Entreprise avec IA
```bash
npm run generate-enterprise-demo -- --variant=1
```
- Données marquées comme générées par IA
- Champs IA : secteur, description, site web
- Simule l'utilisation du pré-peuplement IA

### Variante 2 : Entreprise Minimale
```bash
npm run generate-enterprise-demo -- --variant=2
```
- Nom seulement
- Autres champs vides
- Teste les cas d'usage minimalistes

## 📊 Statistiques et Validation

### Affichage des Statistiques
```bash
npm run generate-enterprise-demo -- --stats
```

Affiche :
- Nombre total d'entreprises disponibles
- Répartition par secteur et taille
- Métriques financières (CA total/moyen)
- Métriques RH (employés total/moyen)
- Variantes disponibles

### Validation Automatique

Le système valide automatiquement :
- **Nom** : obligatoire, 2-200 caractères
- **Site web** : format URL valide (http/https)
- **Chiffre d'affaires** : 0 à 999 milliards
- **Nombre d'employés** : 1 à 10 millions
- **Cohérence taille/CA/employés** : warning si incohérent

## 🏗️ Architecture Technique

### Structure des Fichiers
```
cdk/scripts/demo-generation/
├── wave0-enterprise.ts          # Génération Enterprise (nouvelle vague)
├── config.ts                    # Configuration mise à jour avec table Enterprise
└── ...autres vagues...

cdk/scripts/
├── generate-enterprise-demo.ts  # Script dédié Enterprise
└── generate-demo-content-unified.ts  # Script global mis à jour
```

### Ordre de Génération
```
VAGUE 0 : Enterprise (pré-requis)
├── 1 entreprise de démonstration
│
VAGUE 1 : Données de base
├── 113 références clients
├── 14 package offerings
└── 9 APN designations
│
VAGUE 2-4 : Autres données...
```

### Types TypeScript
```typescript
interface Enterprise extends BaseEntity {
  name: string;                    // Obligatoire
  sector?: string;                 // Secteur d'activité
  size?: EnterpriseSize;          // TPE|PME|ETI|Grande Entreprise
  revenue?: number;               // CA en euros
  employeeCount?: number;         // Nombre d'employés
  headquarters?: string;          // Siège social
  website?: string;               // Site web
  description?: string;           // Description
  isAIGenerated?: boolean;        // Marqueur IA
  aiGeneratedFields?: string[];   // Champs générés par IA
}
```

## 🧪 Tests

### Tests Automatisés
```bash
# Exécution des tests Enterprise
npx jest test/domains/shared/enterprise-demo.test.ts
```

### Couverture de Tests
- ✅ Génération d'entreprises par défaut et variantes
- ✅ Validation des données (nom, URL, CA, employés)
- ✅ Cohérence des classifications de taille
- ✅ Sérialisation JSON et compatibilité BaseEntity
- ✅ Statistiques et métriques
- ✅ Intégration avec le système de démo

### Tests Manuels
```bash
# Test de génération sans insertion
npm run generate-enterprise-demo:dry-run

# Test des différentes variantes
npm run generate-enterprise-demo:dry-run -- --variant=0
npm run generate-enterprise-demo:dry-run -- --variant=1
npm run generate-enterprise-demo:dry-run -- --variant=2

# Test des statistiques
npm run generate-enterprise-demo -- --stats
```

## 🔄 Intégration avec les Autres Fonctionnalités

### Utilisation dans l'Application
L'entreprise générée sera automatiquement utilisée comme contexte dans :
- **Business Plans** : informations d'entreprise dans les narratives
- **CVP** : contexte entreprise pour les propositions de valeur
- **Solution Matrix** : référence entreprise dans les analyses
- **Exports PPTX** : données entreprise dans les présentations

### Middleware de Vérification
Le système vérifie automatiquement l'existence de l'entreprise avant :
- Création de Business Plans
- Création de CVP
- Création de Solution Matrix
- Redirection forcée vers configuration si nécessaire

## 📝 Exemples d'Utilisation

### Génération Standard
```bash
# Génère TechnoSolutions France par défaut
npm run generate-enterprise-demo
```

### Génération pour Tests
```bash
# Test sans insertion en base
npm run generate-enterprise-demo:dry-run

# Test avec entreprise IA
npm run generate-enterprise-demo:dry-run -- --variant=1
```

### Génération Complète du Système
```bash
# Génère tout le système de démo (recommandé)
npm run generate-demo-content
```

### Consultation des Statistiques
```bash
# Affiche toutes les statistiques disponibles
npm run generate-enterprise-demo -- --stats
```

## 🚨 Dépannage

### Problèmes Courants

#### Erreur d'Authentification AWS
```
⚠️  Problème d'authentification AWS détecté.
Pour insérer les données en base, authentifiez-vous d'abord :
mwinit -o
```
**Solution** : Authentifiez-vous avec votre profil AWS dev

#### Table Enterprise Manquante
```
❌ Table 'Enterprise' not found
```
**Solution** : Déployez l'infrastructure avec `npm run deploy`

#### Données Incohérentes
```
⚠️  Incohérence détectée entre taille, CA et nombre d'employés
```
**Solution** : C'est un warning normal, les données restent valides

### Validation des Données

#### Vérification de la Génération
```bash
# Vérifiez que les données sont correctes
npm run generate-enterprise-demo:dry-run -- --variant=0
```

#### Vérification de l'Insertion
```bash
# Vérifiez l'insertion en base (nécessite AWS)
npm run generate-enterprise-demo
```

## 🔮 Évolution Future

### Améliorations Prévues
- **Secteurs supplémentaires** : ajout de nouveaux secteurs d'activité
- **Entreprises internationales** : support multi-pays
- **Données historiques** : évolution temporelle des entreprises
- **Intégration IA avancée** : génération plus sophistiquée

### Extensibilité
- **Nouveaux templates** : ajout facile de nouvelles entreprises
- **Validation personnalisée** : règles métier spécifiques
- **Export/Import** : sauvegarde et restauration des données
- **API dédiée** : accès programmatique aux données

## 📚 Références

### Documentation Technique
- [Types Enterprise](../../src/shared/types/index.ts) - Définitions TypeScript
- [Tests Enterprise](../../test/domains/shared/enterprise-demo.test.ts) - Suite de tests
- [Configuration Demo](./demo-generation/config.ts) - Configuration système

### Documentation Fonctionnelle
- [Spécifications Enterprise](../../.kiro/specs/enterprise-management/) - Spécifications complètes
- [Guide Utilisateur](../../../docs/user/) - Documentation utilisateur
- [Architecture](../../../docs/api/) - Documentation API

---

**Dernière mise à jour :** Septembre 2025  
**Version :** 1.0.0  
**Statut :** ✅ Implémenté et testé