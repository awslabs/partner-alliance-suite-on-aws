# Guide des Outils d'Audit et de Migration i18n

Ce document décrit les outils développés pour la migration du système temporaire `temp-i18n.ts` vers le système d'internationalisation complet basé sur svelte-i18n.

## Vue d'Ensemble

Les outils d'audit et de migration permettent de :
- **Auditer** l'état actuel du projet i18n
- **Synchroniser** les clés de traduction
- **Migrer** les fichiers par lots logiques
- **Ajouter** de nouvelles langues au système

## Outils Disponibles

### 1. 🔍 Outil d'Audit Global (`i18n-audit-migration.ts`)

**Commande :** `npm run i18n:audit-migration`

#### Fonctionnalités
- Scanne tout le projet pour identifier les fichiers liés à i18n
- Classifie les fichiers (à conserver, à migrer, à supprimer)
- Extrait et analyse toutes les clés utilisées dans temp-i18n
- Identifie les clés manquantes dans le système i18n
- Crée des sauvegardes sécurisées avant suppression
- Valide que le projet compile encore après nettoyage

#### Options
```bash
npm run i18n:audit-migration                    # Audit seul
npm run i18n:audit-migration -- --clean         # Audit + nettoyage
npm run i18n:audit-migration -- --backup-only   # Sauvegarde seule
```

#### Sorties
- `i18n-audit-report.json` - Rapport détaillé en JSON
- `i18n-audit-report.md` - Rapport lisible en Markdown
- `i18n-audit.log` - Log détaillé des opérations
- `.i18n-migration-backup/` - Dossier de sauvegarde

#### Classification des Fichiers
- **temp-i18n-usage** : Fichiers utilisant le système temporaire (207 fichiers identifiés)
- **obsolete-doc** : Documentation i18n obsolète (rapports, guides)
- **obsolete-script** : Scripts temporaires de migration
- **obsolete-report** : Rapports de migration obsolètes
- **to-keep** : Fichiers du système i18n à conserver
- **to-migrate** : Fichiers nécessitant une migration

### 2. 🔄 Service de Synchronisation des Clés (`i18n-key-sync.ts`)

**Commande :** `npm run i18n:sync-keys`

#### Fonctionnalités
- Extrait toutes les clés du fichier temp-i18n.ts
- Analyse les métadonnées contextuelles (catégorie, composant, contexte)
- Synchronise les clés avec fr.json et en.json
- Génère les traductions anglaises de base
- Valide la structure JSON après modification

#### Options
```bash
npm run i18n:sync-keys                    # Synchronisation normale
npm run i18n:sync-keys -- --dry-run       # Simulation sans modification
npm run i18n:sync-keys -- --force         # Forcer la mise à jour des clés existantes
```

#### Métadonnées Extraites
- **Catégorie** : `common`, `actions`, `forms`, `states`, `domains`, `navigation`
- **Contexte** : Contexte d'utilisation spécifique
- **Composant** : Composant source identifié
- **Source** : Toujours `temp-i18n` pour traçabilité

#### Traductions Automatiques
Le service génère des traductions anglaises de base pour :
- Actions courantes (Créer → Create, Modifier → Edit)
- États (Chargement → Loading, Erreur → Error)
- Messages types (Impossible de charger → Unable to load)

### 3. 🎯 Assistant de Migration par Lots (`i18n-migration-assistant.ts`)

**Commande :** `npm run i18n:migrate-batch`

#### Fonctionnalités
- Analyse les dépendances entre fichiers
- Crée des lots logiques par domaine métier
- Génère des instructions de migration détaillées
- Valide les prérequis avant migration
- Fournit des plans de rollback

#### Lots Définis
1. **ui-components** (20 fichiers) - Composants UI de base
2. **cvp-components** (50 fichiers) - Composants CVP
3. **swot-components** (40 fichiers) - Composants SWOT
4. **business-plan-components** (60 fichiers) - Composants Business Plan
5. **remaining-components** (37 fichiers) - Composants restants

#### Options
```bash
npm run i18n:migrate-batch                        # Afficher les lots disponibles
npm run i18n:migrate-batch ui-components          # Migrer un lot spécifique
npm run i18n:migrate-batch -- --analyze-only      # Analyse seule
```

#### Instructions Générées
- **Étapes détaillées** : Remplacement d'imports, validation, tests
- **Guide de test** : Procédures de validation spécifiques
- **Plan de rollback** : Restauration en cas de problème
- **Commandes utiles** : Scripts de validation et test

### 4. 🌍 Ajout de Nouvelles Langues (`i18n-add-locale.ts`)

**Commande :** `npm run i18n:add-locale`

#### Fonctionnalités
- Ajoute une nouvelle langue au système i18n
- Crée le fichier de traductions avec structure de base
- Met à jour la configuration i18n
- Supporte la copie depuis une langue existante
- Valide l'installation complète

#### Usage
```bash
npm run i18n:add-locale es "Español"                    # Nouvelle langue
npm run i18n:add-locale de "Deutsch" --copy-from=en     # Copier depuis l'anglais
npm run i18n:add-locale pt-BR "Português" --native-name="Português (Brasil)"
```

#### Configuration Automatique
- **Format de date** : Adapté à la langue (dd/MM/yyyy, MM/dd/yyyy, etc.)
- **Format de nombre** : Séparateurs appropriés (1,234.56, 1.234,56, etc.)
- **Direction RTL** : Détection automatique pour arabe, hébreu, etc.
- **Nom natif** : Mapping automatique des noms courants

## Workflow de Migration Recommandé

### Phase 1 : Audit et Préparation
```bash
# 1. Audit complet du projet
npm run i18n:audit-migration

# 2. Analyser le rapport généré
cat i18n-audit-report.md

# 3. Synchroniser les clés manquantes
npm run i18n:sync-keys --dry-run    # Simulation
npm run i18n:sync-keys              # Application
```

### Phase 2 : Migration par Lots
```bash
# 1. Analyser les lots de migration
npm run i18n:migrate-batch -- --analyze-only

# 2. Migrer lot par lot (ordre recommandé)
npm run i18n:migrate-batch ui-components
npm run i18n:migrate-batch cvp-components
npm run i18n:migrate-batch swot-components
npm run i18n:migrate-batch business-plan-components
npm run i18n:migrate-batch remaining-components
```

### Phase 3 : Nettoyage Final
```bash
# 1. Nettoyer les fichiers obsolètes
npm run i18n:audit-migration -- --clean

# 2. Valider la compilation
npm run check

# 3. Tester l'application
npm run test
```

## Sécurité et Rollback

### Sauvegardes Automatiques
- **Audit** : `.i18n-migration-backup/` avec métadonnées
- **Synchronisation** : `.i18n-sync-backup/` avec timestamp
- **Migration** : `.i18n-migration-batches/<lot>/` par lot

### Validation Continue
- **Compilation TypeScript** : Vérifiée après chaque étape
- **Tests unitaires** : Exécutés pour valider les changements
- **Structure JSON** : Validée après modification des traductions

### Plans de Rollback
Chaque outil fournit des instructions de rollback :
1. **Restauration des fichiers** depuis les sauvegardes
2. **Validation de la restauration** avec compilation
3. **Tests de régression** pour confirmer le retour à l'état stable

## Monitoring et Rapports

### Métriques Suivies
- **Progression de migration** : Pourcentage de fichiers migrés
- **Qualité des traductions** : Clés manquantes, erreurs
- **Performance** : Temps de chargement, utilisation mémoire
- **Stabilité** : Erreurs runtime, tests en échec

### Rapports Générés
- **Audit complet** : État global du projet i18n
- **Synchronisation** : Clés ajoutées, mises à jour, erreurs
- **Migration** : Instructions détaillées par lot
- **Validation** : Résultats des tests et vérifications

## Dépannage

### Problèmes Courants

#### Erreurs de Compilation
```bash
# Vérifier la syntaxe TypeScript
npx tsc --noEmit scripts/i18n-audit-migration.ts

# Vérifier le projet complet
npm run check
```

#### Clés Manquantes
```bash
# Re-synchroniser les clés
npm run i18n:sync-keys --force

# Vérifier manuellement fr.json et en.json
```

#### Échec de Migration
```bash
# Restaurer depuis la sauvegarde
cp -r .i18n-migration-batches/<lot>/* src/

# Valider la restauration
npm run check
```

### Support et Maintenance

#### Validation des Outils
```bash
# Vérifier que tous les outils sont installés
node scripts/validate-audit-tools.js
```

#### Logs Détaillés
- `i18n-audit.log` - Audit global
- `i18n-sync.log` - Synchronisation des clés
- `i18n-migration.log` - Migration par lots

#### Commandes de Diagnostic
```bash
# État des traductions
npm run i18n:validate

# Audit des performances
npm run i18n:performance

# Tests complets
npm run test:i18n:complete
```

## Évolution Future

### Améliorations Prévues
- **Traduction automatique** : Intégration avec services de traduction
- **Validation sémantique** : Vérification de la cohérence des traductions
- **Interface graphique** : Dashboard web pour la gestion i18n
- **Intégration CI/CD** : Validation automatique dans les pipelines

### Extensibilité
- **Nouveaux formats** : Support d'autres formats de traduction
- **Plugins** : Architecture modulaire pour extensions
- **API** : Interface programmatique pour intégrations

---

**Note** : Ces outils sont conçus pour être sûrs et réversibles. Toujours tester sur une branche séparée avant application en production.