# Requirements Document - Migration temp-i18n vers système i18n

## Introduction

Ce document définit les exigences pour migrer l'application de l'utilisation du fichier temporaire `temp-i18n.ts` vers le système d'internationalisation (i18n) complet basé sur svelte-i18n. L'objectif est de remplacer les 207 fichiers qui utilisent actuellement le système temporaire par le système i18n professionnel déjà développé, permettant ainsi le support multi-langue et une architecture plus robuste.

## Requirements

### Requirement 1 - Audit et Nettoyage Global de l'Existant

**User Story:** En tant que développeur, je veux faire le tri dans tous les fichiers et documentation générés pour les deux solutions i18n à travers tout le projet, afin de partir sur une base propre et avoir un système d'audit rejouable.

#### Acceptance Criteria

1. WHEN l'audit est lancé THEN le système SHALL identifier tous les fichiers important temp-i18n dans le projet entier
2. WHEN l'audit est lancé THEN le système SHALL lister toutes les clés utilisées dans temp-i18n
3. WHEN l'audit est lancé THEN le système SHALL vérifier la présence de ces clés dans fr.json
4. WHEN l'audit est lancé THEN le système SHALL identifier les clés manquantes à ajouter
5. WHEN l'audit global est fait THEN tous les fichiers de documentation i18n obsolètes SHALL être identifiés (racine, frontend/, docs/)
6. WHEN l'audit global est fait THEN tous les scripts temporaires i18n SHALL être identifiés (racine, frontend/, scripts/)
7. WHEN l'audit global est fait THEN tous les fichiers de rapport i18n SHALL être identifiés (*.md, *.ts, *.js liés à i18n)
8. WHEN le nettoyage est exécuté THEN tous les fichiers obsolètes identifiés SHALL être supprimés de façon sécurisée
9. WHEN le nettoyage est exécuté THEN une sauvegarde des fichiers supprimés SHALL être créée
10. WHEN l'audit est terminé THEN il SHALL être rejouable via `npm run i18n:audit-migration`
11. WHEN l'audit est terminé THEN un rapport détaillé des fichiers trouvés SHALL être généré

### Requirement 2 - Synchronisation des Clés de Traduction

**User Story:** En tant que développeur, je veux que toutes les clés utilisées dans temp-i18n soient disponibles dans le système i18n, afin d'éviter les traductions manquantes après migration.

#### Acceptance Criteria

1. WHEN les clés sont synchronisées THEN toutes les clés de temp-i18n SHALL exister dans fr.json
2. WHEN les clés sont synchronisées THEN toutes les clés SHALL avoir des traductions anglaises dans en.json
3. WHEN les clés sont ajoutées THEN elles SHALL respecter la structure hiérarchique existante
4. WHEN les clés sont ajoutées THEN elles SHALL inclure des métadonnées contextuelles
5. WHEN les clés sont validées THEN aucune clé orpheline ne SHALL être détectée
6. WHEN les fichiers JSON sont modifiés THEN ils SHALL rester valides syntaxiquement
7. WHEN les traductions sont testées THEN elles SHALL s'afficher correctement

### Requirement 3 - Migration Manuelle Assistée par l'IDE

**User Story:** En tant que développeur, je veux migrer manuellement les imports de temp-i18n vers le système i18n avec l'assistance de l'IDE, afin d'éviter les erreurs de scripts automatisés et garder le contrôle sur chaque modification.

#### Acceptance Criteria

1. WHEN je migre un fichier THEN je SHALL remplacer manuellement l'import temp-i18n par '$lib/i18n'
2. WHEN je migre un fichier THEN l'IDE SHALL m'assister avec l'auto-complétion et la validation
3. WHEN je migre un fichier THEN je SHALL vérifier que la syntaxe reste correcte
4. WHEN je migre un fichier THEN les alias (t, $t) SHALL être préservés
5. WHEN je migre par lots THEN je SHALL traiter les fichiers par domaine métier
6. WHEN je termine un lot THEN je SHALL tester que les fonctionnalités marchent
7. WHEN la migration est terminée THEN aucune référence à temp-i18n ne SHALL subsister

### Requirement 4 - Initialisation du Système i18n

**User Story:** En tant qu'utilisateur, je veux que le système i18n soit correctement initialisé au démarrage de l'application, afin que les traductions soient disponibles immédiatement.

#### Acceptance Criteria

1. WHEN l'application démarre THEN le système i18n SHALL être initialisé automatiquement
2. WHEN l'initialisation se fait THEN la langue par défaut (français) SHALL être chargée
3. WHEN l'initialisation se fait THEN les traductions essentielles SHALL être préchargées
4. WHEN l'utilisateur a une langue sauvegardée THEN elle SHALL être restaurée
5. WHEN l'initialisation échoue THEN un fallback vers français SHALL être activé
6. WHEN l'initialisation est terminée THEN les composants SHALL pouvoir utiliser les traductions
7. WHEN l'application est prête THEN aucune erreur de traduction ne SHALL apparaître

### Requirement 5 - Tests de Non-Régression

**User Story:** En tant que développeur, je veux valider que la migration n'introduit aucune régression fonctionnelle, afin de maintenir la qualité de l'application.

#### Acceptance Criteria

1. WHEN les tests sont exécutés THEN tous les tests existants SHALL continuer à passer
2. WHEN les tests sont exécutés THEN aucune nouvelle erreur TypeScript ne SHALL apparaître
3. WHEN l'application est testée THEN tous les textes SHALL s'afficher correctement
4. WHEN l'application est testée THEN les fonctionnalités SHALL fonctionner normalement
5. WHEN les tests de build sont exécutés THEN la compilation SHALL réussir
6. WHEN les tests E2E sont exécutés THEN les scénarios utilisateur SHALL fonctionner
7. WHEN la validation est terminée THEN un rapport de non-régression SHALL être généré

### Requirement 6 - Support Multi-Langue

**User Story:** En tant qu'utilisateur, je veux pouvoir changer la langue de l'interface entre français et anglais, afin d'utiliser l'application dans ma langue préférée.

#### Acceptance Criteria

1. WHEN je change la langue THEN tous les textes visibles SHALL être traduits
2. WHEN je change la langue THEN ma préférence SHALL être sauvegardée
3. WHEN je recharge la page THEN ma langue préférée SHALL être restaurée
4. WHEN je navigue dans l'application THEN la langue SHALL rester cohérente
5. WHEN une traduction est manquante THEN le texte français SHALL être affiché
6. WHEN je change la langue THEN les formulaires SHALL être traduits
7. WHEN je change la langue THEN les messages d'erreur SHALL être traduits

### Requirement 7 - Performance et Optimisation

**User Story:** En tant qu'utilisateur, je veux que la migration vers le système i18n n'impacte pas négativement les performances de l'application.

#### Acceptance Criteria

1. WHEN l'application charge THEN le temps de chargement ne SHALL pas augmenter significativement
2. WHEN les traductions sont chargées THEN elles SHALL être mises en cache
3. WHEN je change de page THEN les traductions SHALL être disponibles instantanément
4. WHEN je change de langue THEN la transition SHALL être fluide (< 200ms)
5. WHEN l'application est utilisée THEN la mémoire utilisée ne SHALL pas augmenter excessivement
6. WHEN les traductions sont chargées THEN seules les traductions nécessaires SHALL être téléchargées
7. WHEN l'application est buildée THEN la taille du bundle ne SHALL pas augmenter de plus de 10%

### Requirement 8 - Scripts NPM et Documentation

**User Story:** En tant que développeur, je veux avoir accès à tous les scripts nécessaires via `npm run` et une documentation claire, afin de pouvoir maintenir et étendre le système i18n facilement.

#### Acceptance Criteria

1. WHEN je veux auditer THEN `npm run i18n:audit-migration` SHALL être disponible
2. WHEN je veux valider THEN `npm run i18n:validate` SHALL être disponible  
3. WHEN je veux ajouter une langue THEN `npm run i18n:add-locale` SHALL être disponible
4. WHEN je veux extraire de nouvelles clés THEN `npm run i18n:extract` SHALL être disponible
5. WHEN je veux compresser THEN `npm run i18n:compress` SHALL être disponible
6. WHEN la documentation est créée THEN elle SHALL expliquer l'utilisation du système i18n
7. WHEN la documentation est créée THEN elle SHALL inclure la liste complète des commandes npm