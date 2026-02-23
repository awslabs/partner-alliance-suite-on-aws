# Requirements Document - Système de Gestion des Traductions i18n

## Introduction

Ce document définit les exigences pour un système simple et robuste de gestion des traductions i18n. Le système fournit des scripts TypeScript qui garantissent la cohérence et la sécurité des opérations sur les fichiers de traduction.

## Requirements

### Requirement 1 - Scripts TypeScript pour Manipulation des Traductions

**User Story:** En tant que développeur, je veux utiliser des scripts TypeScript dédiés pour toutes les opérations sur les traductions, afin de garantir la cohérence et éviter les erreurs manuelles.

#### Acceptance Criteria

1. WHEN je veux ajouter une traduction THEN je SHALL utiliser le script `npm run i18n:add-key`
2. WHEN je veux modifier une traduction THEN je SHALL utiliser le script `npm run i18n:update-key`
3. WHEN je veux supprimer une traduction THEN je SHALL utiliser le script `npm run i18n:remove-key`
4. WHEN j'utilise les scripts THEN ils SHALL garantir automatiquement la validité JSON et l'encodage UTF-8
5. WHEN j'utilise les scripts THEN ils SHALL fonctionner sur tous les fichiers de langue simultanément

### Requirement 2 - Architecture Modulaire par Domaine

**User Story:** En tant que développeur, je veux que les traductions soient organisées par domaine métier dans des fichiers séparés, afin de simplifier la maintenance et réduire les risques.

#### Acceptance Criteria

1. WHEN j'organise les traductions THEN elles SHALL être dans des fichiers par domaine : `locales/fr/customerReferences.json`, `locales/fr/businessPlans.json`, etc.
2. WHEN l'application démarre THEN le système SHALL assembler automatiquement tous les modules en mémoire
3. WHEN j'ajoute un nouveau domaine THEN les scripts SHALL créer automatiquement les fichiers pour toutes les langues
4. WHEN je modifie un domaine THEN seuls les fichiers de ce domaine SHALL être affectés
5. WHEN j'utilise les traductions THEN l'API existante SHALL continuer à fonctionner sans changement

### Requirement 3 - Interface CLI Simple et Intuitive

**User Story:** En tant que développeur, je veux utiliser des commandes simples et intuitives pour gérer les traductions, afin d'intégrer facilement la gestion dans mon workflow quotidien.

#### Acceptance Criteria

1. WHEN je veux ajouter une clé THEN je SHALL utiliser : `npm run i18n:add domains.customerReferences.card.newField "Nouveau champ" "New field"`
2. WHEN je veux modifier une clé THEN je SHALL utiliser : `npm run i18n:update domains.customerReferences.card.title "Nouveau titre" "New title"`
3. WHEN je veux supprimer une clé THEN je SHALL utiliser : `npm run i18n:remove domains.customerReferences.card.oldField`
4. WHEN je veux lister les clés THEN je SHALL utiliser : `npm run i18n:list [domaine]`
5. WHEN je veux détecter les clés manquantes THEN je SHALL utiliser : `npm run i18n:find-missing`
6. WHEN je veux détecter les textes en dur THEN je SHALL utiliser : `npm run i18n:find-hardcoded`
7. WHEN je veux voir la couverture THEN je SHALL utiliser : `npm run i18n:coverage [--lang=fr] [--domain=customerReferences]`
8. WHEN j'utilise une commande THEN elle SHALL fonctionner sur tous les fichiers de langue automatiquement

### Requirement 4 - Détection des Clés "MISSING" dans l'Application

**User Story:** En tant que développeur, je veux détecter automatiquement toutes les clés qui affichent "MISSING" dans l'application, afin de les corriger rapidement.

#### Acceptance Criteria

1. WHEN je lance la détection THEN je SHALL utiliser : `npm run i18n:find-missing`
2. WHEN je détecte les clés manquantes THEN le script SHALL scanner tous les fichiers source (.svelte, .ts, .js)
3. WHEN je trouve des clés manquantes THEN le script SHALL lister leur localisation exacte (fichier:ligne)
4. WHEN je trouve des clés manquantes THEN le script SHALL proposer de les créer automatiquement
5. WHEN je crée les clés manquantes THEN le script SHALL demander les traductions pour toutes les langues

### Requirement 5 - Rapport de Coverage des Traductions

**User Story:** En tant que développeur, je veux visualiser la couverture des traductions entre domaines et langues, afin d'identifier rapidement les clés manquantes ou incohérentes.

#### Acceptance Criteria

1. WHEN je lance le rapport THEN je SHALL utiliser : `npm run i18n:coverage`
2. WHEN je génère le rapport THEN il SHALL afficher un tableau avec domaines en lignes et langues en colonnes
3. WHEN je veux filtrer THEN je SHALL pouvoir utiliser : `npm run i18n:coverage --lang=fr` ou `npm run i18n:coverage --domain=customerReferences`
4. WHEN je vois le rapport THEN il SHALL indiquer le nombre de clés par domaine/langue et les pourcentages de completion
5. WHEN il y a des clés manquantes THEN le rapport SHALL les lister clairement avec leur chemin complet

### Requirement 6 - Clés en Anglais comme Standard

**User Story:** En tant que développeur, je veux utiliser des clés de traduction en anglais plutôt qu'en français, afin d'éviter les problèmes d'encodage et améliorer la lisibilité du code.

#### Acceptance Criteria

1. WHEN je crée une nouvelle clé THEN elle SHALL utiliser des termes anglais (ex: `domains.customerReferences.card.title` au lieu de `domains.referencesClients.carte.titre`)
2. WHEN je migre les clés existantes THEN le script SHALL proposer de convertir les clés françaises en anglais
3. WHEN je convertis les clés THEN le script SHALL mettre à jour automatiquement toutes les références dans le code
4. WHEN j'utilise des clés anglaises THEN elles SHALL rester lisibles et cohérentes avec la structure des domaines
5. WHEN je liste les clés THEN le script SHALL identifier les clés avec des termes français à convertir

### Requirement 7 - Détection des Textes en Dur

**User Story:** En tant que développeur, je veux détecter automatiquement tous les textes en dur dans l'application, afin de les remplacer par des clés de traduction.

#### Acceptance Criteria

1. WHEN je lance la détection THEN je SHALL utiliser : `npm run i18n:find-hardcoded`
2. WHEN je détecte les textes en dur THEN le script SHALL scanner tous les fichiers source (.svelte, .ts, .js)
3. WHEN je trouve des textes en dur THEN le script SHALL ignorer les textes techniques (console.log, erreurs, etc.)
4. WHEN je trouve des textes utilisateur THEN le script SHALL proposer de créer des clés de traduction
5. WHEN je crée les clés THEN le script SHALL remplacer automatiquement le texte en dur par l'appel à la traduction

### Requirement 8 - Migration Automatique

**User Story:** En tant que développeur, je veux migrer automatiquement vers l'architecture modulaire, afin de bénéficier immédiatement des avantages sans effort manuel.

#### Acceptance Criteria

1. WHEN je lance la migration THEN le script SHALL convertir automatiquement tous les domaines existants
2. WHEN je migre THEN le système SHALL préserver 100% des traductions existantes
3. WHEN je migre THEN l'API existante SHALL continuer à fonctionner sans modification du code
4. WHEN la migration est terminée THEN les anciens fichiers monolithiques SHALL être archivés automatiquement
5. WHEN j'utilise l'application THEN elle SHALL fonctionner exactement comme avant mais avec la nouvelle architecture