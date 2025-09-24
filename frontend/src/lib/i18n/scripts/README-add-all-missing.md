# Script d'Ajout Automatique des Clés Manquantes

## Vue d'Ensemble

Le script `add-all-missing-keys.ts` automatise l'ajout de toutes les clés de traduction manquantes détectées par le système i18n. Il génère intelligemment des traductions par défaut basées sur les noms de clés et traite les ajouts par lots pour éviter la surcharge système.

## Utilisation

### Commande de Base
```bash
npm run i18n:add-all-missing
```

### Options Disponibles

| Option | Description | Défaut |
|--------|-------------|--------|
| `--dry-run` | Mode test sans modifications | `false` |
| `--verbose` | Affichage détaillé des opérations | `false` |
| `--batch-size <N>` | Nombre de clés traitées par lot | `10` |
| `--delay <N>` | Délai en millisecondes entre chaque clé | `1000` |
| `--no-confirm` | Pas de demande de confirmation | `false` |

### Exemples d'Utilisation

#### Test Préalable (Recommandé)
```bash
# Voir ce qui sera fait sans rien modifier
npm run i18n:add-all-missing -- --dry-run --verbose
```

#### Exécution Standard
```bash
# Traitement normal avec confirmation
npm run i18n:add-all-missing
```

#### Traitement Rapide
```bash
# Lots plus grands, délai réduit, pas de confirmation
npm run i18n:add-all-missing -- --batch-size 20 --delay 500 --no-confirm
```

#### Mode Verbose pour Débogage
```bash
# Affichage détaillé de toutes les opérations
npm run i18n:add-all-missing -- --verbose
```

## Fonctionnalités

### 🔍 Détection Intelligente
- **Analyse automatique** : Utilise `npm run i18n:find-missing` pour détecter les clés
- **Filtrage intelligent** : Ignore les clés invalides, de test ou corrompues
- **Déduplication** : Supprime automatiquement les doublons

### 🧠 Génération de Traductions
- **Dictionnaire intégré** : Plus de 60 traductions communes prédéfinies
- **Conversion intelligente** : camelCase → texte lisible
- **Normalisation automatique** : Convertit au format `domains.*` requis

### ⚡ Traitement Optimisé
- **Traitement par lots** : Évite la surcharge système
- **Délais configurables** : Contrôle de la charge sur les services
- **Barre de progression** : Suivi en temps réel
- **Gestion d'erreurs robuste** : Continue même en cas d'échecs partiels

### 🛡️ Sécurité et Contrôle
- **Mode Dry-Run** : Test complet sans modifications
- **Confirmation utilisateur** : Validation avant traitement
- **Sauvegardes automatiques** : Via le système i18n existant
- **Statistiques détaillées** : Rapport complet des opérations

## Dictionnaire de Traductions

Le script inclut un dictionnaire complet de traductions pour les termes les plus courants :

### Navigation
- `dashboard` → "Tableau de bord" / "Dashboard"
- `breadcrumbs` → "Fil d'Ariane" / "Breadcrumbs"
- `menu` → "Menu" / "Menu"

### Actions
- `create` → "Créer" / "Create"
- `edit` → "Modifier" / "Edit"
- `delete` → "Supprimer" / "Delete"
- `save` → "Enregistrer" / "Save"

### États
- `loading` → "Chargement..." / "Loading..."
- `error` → "Erreur" / "Error"
- `success` → "Succès" / "Success"

### Domaines Métier
- `businessPlans` → "Plans d'affaires" / "Business Plans"
- `customerReferences` → "Références clients" / "Customer References"
- `packagedOfferings` → "Offres packagées" / "Packaged Offerings"

*[Voir le code source pour la liste complète]*

## Normalisation des Clés

Le script normalise automatiquement les clés au format requis `domains.*` :

```typescript
// Mappings automatiques
'navigation.dashboard' → 'domains.navigation.dashboard'
'common.actions.save' → 'domains.common.actions.save'
'states.loading' → 'domains.common.states.loading'
'forms.validation' → 'domains.common.forms.validation'
'auth.login' → 'domains.auth.login'

// Fallback par défaut
'unknownKey' → 'domains.common.unknownKey'
```

## Workflow Typique

### 1. Détection
```bash
🔍 Détection des clés manquantes...
📊 Trouvé 556 clés manquantes uniques
```

### 2. Aperçu
```bash
📋 Échantillon des clés à ajouter:
  • domains.navigation.dashboard -> FR: 'Tableau de bord' | EN: 'Dashboard'
  • domains.common.actions.save -> FR: 'Enregistrer' | EN: 'Save'
  • domains.businessPlans.title -> FR: 'Titre' | EN: 'Title'
  ... et 553 autres clés
```

### 3. Confirmation
```bash
⚠️  Voulez-vous continuer et ajouter toutes ces clés ? (y/N):
```

### 4. Traitement par Lots
```bash
📦 Lot 1/56 - Clés 1 à 10 sur 556
  [████████████████████████████████████████████████████] 100% (10/556)
  ✅ Ajouté: domains.navigation.dashboard
  ✅ Ajouté: domains.common.actions.save
  📊 Lot 1 terminé - Succès: 10 | Échecs: 0
  ⏸️  Pause de 2 secondes entre les lots...
```

### 5. Résumé Final
```bash
🎉 Traitement terminé !
📊 Résumé:
  • Total des clés traitées: 556
  • Succès: 548
  • Échecs: 8
  • Taux de réussite: 99%

✅ Toutes les clés ont été traitées !
🔄 Vous pouvez maintenant exécuter 'npm run i18n:coverage' pour vérifier la couverture
```

## Gestion d'Erreurs

### Types d'Erreurs Gérées
- **Clés invalides** : Ignorées automatiquement
- **Échecs d'ajout** : Comptabilisés mais n'arrêtent pas le processus
- **Erreurs système** : Affichage détaillé avec option verbose

### Récupération
- **Sauvegardes automatiques** : Chaque ajout crée une sauvegarde
- **Rollback possible** : Via `npm run i18n:rollback`
- **Reprise possible** : Relancer le script ignore les clés déjà ajoutées

## Intégration avec l'Écosystème i18n

### Scripts Complémentaires
```bash
# Workflow complet
npm run i18n:find-missing          # 1. Détecter les clés manquantes
npm run i18n:add-all-missing       # 2. Ajouter automatiquement
npm run i18n:coverage              # 3. Vérifier la couverture
npm run i18n:find-hardcoded        # 4. Détecter les textes en dur restants
```

### Fichiers Générés
- **Sauvegardes** : `frontend/src/lib/i18n/backups/`
- **Logs** : Affichage console avec niveaux de détail
- **Fichiers de traduction** : Mise à jour automatique des JSON par domaine

## Bonnes Pratiques

### ✅ Recommandations
1. **Toujours tester d'abord** avec `--dry-run`
2. **Utiliser des lots raisonnables** (10-20 clés)
3. **Vérifier la couverture** après traitement
4. **Réviser les traductions générées** pour les termes métier spécifiques
5. **Faire des sauvegardes** avant traitement massif

### ⚠️ Précautions
- **Éviter les lots trop grands** (>50) pour éviter la surcharge
- **Ne pas réduire le délai** en dessous de 500ms
- **Vérifier les traductions** générées automatiquement
- **Tester en mode dry-run** avant production

## Dépannage

### Problèmes Courants

#### Script ne trouve pas de clés manquantes
```bash
# Vérifier que find-missing fonctionne
npm run i18n:find-missing
```

#### Échecs d'ajout répétés
```bash
# Mode verbose pour diagnostiquer
npm run i18n:add-all-missing -- --verbose --dry-run
```

#### Performance lente
```bash
# Augmenter la taille des lots, réduire le délai
npm run i18n:add-all-missing -- --batch-size 20 --delay 500
```

### Support et Maintenance

Ce script fait partie intégrante du système i18n et est maintenu avec les autres outils de traduction. Pour des problèmes spécifiques, consulter les logs détaillés avec l'option `--verbose`.