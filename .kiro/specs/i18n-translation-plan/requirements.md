# Requirements Document - Plan de Traduction i18n

## Introduction

Ce document définit les exigences pour la traduction complète de l'application Partner Alliance Suite on AWS en utilisant le système d'internationalisation (i18n) existant basé sur svelte-i18n. L'objectif est de remplacer tous les textes codés en dur par des clés de traduction dynamiques, permettant un support multilingue complet (français/anglais).

## Requirements

### Requirement 1 - Audit et Inventaire des Textes

**User Story:** En tant que développeur, je veux avoir un inventaire complet de tous les textes codés en dur dans l'application, afin de planifier efficacement leur traduction.

#### Acceptance Criteria

1. WHEN l'audit est lancé THEN le système SHALL identifier tous les textes français codés en dur dans les composants Svelte
2. WHEN l'audit est lancé THEN le système SHALL identifier tous les textes français codés en dur dans les fichiers TypeScript
3. WHEN l'audit est lancé THEN le système SHALL identifier tous les textes français dans les attributs HTML (placeholder, alt, title, etc.)
4. WHEN l'audit est lancé THEN le système SHALL identifier tous les textes français dans les breadcrumbs et navigation
5. WHEN l'audit est lancé THEN le système SHALL identifier tous les textes français dans les messages d'erreur et notifications
6. WHEN l'audit est lancé THEN le système SHALL générer un rapport structuré par domaine/module
7. WHEN l'audit est lancé THEN le système SHALL estimer le nombre total de clés de traduction nécessaires

### Requirement 2 - Extension des Fichiers de Traduction

**User Story:** En tant que développeur, je veux étendre les fichiers de traduction existants avec toutes les nouvelles clés nécessaires, afin de couvrir l'ensemble de l'application.

#### Acceptance Criteria

1. WHEN les nouvelles clés sont ajoutées THEN le système SHALL maintenir la structure hiérarchique existante (dashboard, common, navigation)
2. WHEN les nouvelles clés sont ajoutées THEN le système SHALL créer de nouvelles sections pour chaque domaine métier (businessPlan, cvp, swot, matrix, etc.)
3. WHEN les nouvelles clés sont ajoutées THEN le système SHALL inclure les traductions pour tous les formulaires et leurs validations
4. WHEN les nouvelles clés sont ajoutées THEN le système SHALL inclure les traductions pour tous les messages d'état (loading, error, success)
5. WHEN les nouvelles clés sont ajoutées THEN le système SHALL inclure les traductions pour toutes les actions utilisateur (create, edit, delete, export, etc.)
6. WHEN les nouvelles clés sont ajoutées THEN le système SHALL maintenir la cohérence entre fr.json et en.json
7. WHEN les nouvelles clés sont ajoutées THEN le système SHALL valider la structure JSON et la syntaxe

### Requirement 3 - Remplacement des Textes Codés en Dur

**User Story:** En tant que développeur, je veux remplacer tous les textes codés en dur par des appels à la fonction de traduction, afin de rendre l'application multilingue.

#### Acceptance Criteria

1. WHEN un texte codé en dur est remplacé THEN le système SHALL utiliser la fonction `$_()` de svelte-i18n
2. WHEN un texte dans un attribut HTML est remplacé THEN le système SHALL utiliser la syntaxe `{$_('key')}`
3. WHEN un texte dans un script est remplacé THEN le système SHALL importer et utiliser la fonction `_` ou `t`
4. WHEN un texte avec interpolation est remplacé THEN le système SHALL utiliser les paramètres de svelte-i18n
5. WHEN un texte pluriel est remplacé THEN le système SHALL utiliser les règles de pluralisation de svelte-i18n
6. WHEN un texte est remplacé THEN le système SHALL préserver la logique conditionnelle existante
7. WHEN un texte est remplacé THEN le système SHALL maintenir l'accessibilité (aria-label, etc.)

### Requirement 4 - Traduction des Composants de Navigation

**User Story:** En tant qu'utilisateur, je veux que tous les éléments de navigation (menus, breadcrumbs, liens) soient traduits selon ma langue préférée.

#### Acceptance Criteria

1. WHEN la langue est changée THEN le menu principal SHALL afficher les labels traduits
2. WHEN la langue est changée THEN les breadcrumbs SHALL afficher les labels traduits
3. WHEN la langue est changée THEN les dropdowns de navigation SHALL afficher les options traduites
4. WHEN la langue est changée THEN les tooltips de navigation SHALL afficher le texte traduit
5. WHEN la langue est changée THEN les titres de page SHALL être traduits dynamiquement
6. WHEN la langue est changée THEN les URLs SHALL rester inchangées (pas de traduction d'URL)

### Requirement 5 - Traduction des Formulaires et Validations

**User Story:** En tant qu'utilisateur, je veux que tous les formulaires, leurs labels, placeholders et messages de validation soient traduits selon ma langue préférée.

#### Acceptance Criteria

1. WHEN un formulaire est affiché THEN tous les labels SHALL être traduits
2. WHEN un formulaire est affiché THEN tous les placeholders SHALL être traduits
3. WHEN une validation échoue THEN les messages d'erreur SHALL être traduits
4. WHEN un formulaire est soumis THEN les messages de succès SHALL être traduits
5. WHEN un formulaire contient des options THEN les options SHALL être traduites
6. WHEN un formulaire contient des descriptions d'aide THEN elles SHALL être traduites

### Requirement 6 - Traduction des Messages et Notifications

**User Story:** En tant qu'utilisateur, je veux que tous les messages système, notifications et alertes soient traduits selon ma langue préférée.

#### Acceptance Criteria

1. WHEN une erreur survient THEN le message d'erreur SHALL être traduit
2. WHEN une action réussit THEN le message de succès SHALL être traduit
3. WHEN le système charge THEN les indicateurs de chargement SHALL être traduits
4. WHEN une confirmation est demandée THEN le message SHALL être traduit
5. WHEN une notification toast apparaît THEN le contenu SHALL être traduit
6. WHEN un état vide est affiché THEN le message SHALL être traduit

### Requirement 7 - Traduction des Domaines Métier

**User Story:** En tant qu'utilisateur, je veux que tous les termes spécifiques aux domaines métier (SWOT, CVP, Business Plan, etc.) soient traduits de manière cohérente.

#### Acceptance Criteria

1. WHEN le module Business Plan est utilisé THEN tous les termes SHALL être traduits
2. WHEN le module SWOT est utilisé THEN tous les termes SHALL être traduits
3. WHEN le module CVP est utilisé THEN tous les termes SHALL être traduits
4. WHEN le module Solution Matrix est utilisé THEN tous les termes SHALL être traduits
5. WHEN le module Customer References est utilisé THEN tous les termes SHALL être traduits
6. WHEN le module APN Designations est utilisé THEN tous les termes SHALL être traduits
7. WHEN les exports PPTX sont générés THEN les titres et contenus SHALL être traduits

### Requirement 8 - Tests et Validation

**User Story:** En tant que développeur, je veux valider que toutes les traductions fonctionnent correctement et qu'aucun texte codé en dur ne subsiste.

#### Acceptance Criteria

1. WHEN les tests sont exécutés THEN aucun texte français codé en dur ne SHALL être détecté
2. WHEN les tests sont exécutés THEN toutes les clés de traduction SHALL avoir des valeurs en français et anglais
3. WHEN les tests sont exécutés THEN aucune clé de traduction manquante ne SHALL être détectée
4. WHEN la langue est changée THEN tous les textes visibles SHALL être traduits
5. WHEN un composant est testé THEN il SHALL fonctionner dans les deux langues
6. WHEN les exports sont testés THEN ils SHALL générer du contenu traduit
7. WHEN l'application est testée THEN aucune erreur de traduction ne SHALL apparaître en console

### Requirement 9 - Documentation et Maintenance

**User Story:** En tant que développeur, je veux une documentation claire sur l'utilisation du système i18n et les bonnes pratiques de traduction.

#### Acceptance Criteria

1. WHEN la documentation est consultée THEN elle SHALL expliquer comment ajouter de nouvelles traductions
2. WHEN la documentation est consultée THEN elle SHALL expliquer les conventions de nommage des clés
3. WHEN la documentation est consultée THEN elle SHALL expliquer comment tester les traductions
4. WHEN la documentation est consultée THEN elle SHALL expliquer la structure des fichiers de traduction
5. WHEN la documentation est consultée THEN elle SHALL expliquer comment gérer les pluriels et interpolations
6. WHEN la documentation est consultée THEN elle SHALL expliquer les outils de validation disponibles

### Requirement 10 - Ajout de Nouvelles Langues

**User Story:** En tant que développeur, je veux pouvoir ajouter facilement de nouvelles langues au système, afin d'étendre le support multilingue de l'application.

#### Acceptance Criteria

1. WHEN une nouvelle langue est ajoutée THEN un nouveau fichier JSON SHALL être créé dans `/locales/`
2. WHEN une nouvelle langue est ajoutée THEN elle SHALL être enregistrée dans le système svelte-i18n
3. WHEN une nouvelle langue est ajoutée THEN elle SHALL apparaître dans le sélecteur de langue
4. WHEN une nouvelle langue est ajoutée THEN toutes les clés existantes SHALL être copiées avec des valeurs par défaut
5. WHEN une nouvelle langue est ajoutée THEN un script de validation SHALL vérifier la complétude
6. WHEN une nouvelle langue est ajoutée THEN la documentation SHALL être mise à jour
7. WHEN une nouvelle langue est ajoutée THEN les tests SHALL inclure cette langue

### Requirement 11 - Gestion des Nouvelles Fonctionnalités

**User Story:** En tant que développeur, je veux un processus clair pour ajouter des traductions lors du développement de nouvelles fonctionnalités.

#### Acceptance Criteria

1. WHEN une nouvelle fonctionnalité est développée THEN les clés de traduction SHALL être définies dès le début
2. WHEN une nouvelle fonctionnalité est développée THEN un template de traduction SHALL être fourni
3. WHEN une nouvelle fonctionnalité est développée THEN les traductions SHALL être validées avant le merge
4. WHEN une nouvelle fonctionnalité est développée THEN les clés manquantes SHALL être détectées automatiquement
5. WHEN une nouvelle fonctionnalité est développée THEN un guide de nommage SHALL être suivi
6. WHEN une nouvelle fonctionnalité est développée THEN les tests SHALL inclure la validation des traductions

### Requirement 12 - Tests Multilingues

**User Story:** En tant que développeur, je veux que les tests fonctionnent dans toutes les langues supportées et valident la cohérence des traductions.

#### Acceptance Criteria

1. WHEN les tests sont exécutés THEN ils SHALL pouvoir être lancés dans chaque langue supportée
2. WHEN les tests sont exécutés THEN ils SHALL valider que toutes les clés ont des traductions
3. WHEN les tests sont exécutés THEN ils SHALL détecter les clés orphelines (non utilisées)
4. WHEN les tests sont exécutés THEN ils SHALL valider la cohérence des paramètres d'interpolation
5. WHEN les tests sont exécutés THEN ils SHALL vérifier que les pluriels sont correctement gérés
6. WHEN les tests d'interface sont exécutés THEN ils SHALL fonctionner dans la langue par défaut
7. WHEN les tests d'export sont exécutés THEN ils SHALL valider le contenu traduit

### Requirement 13 - Contexte et Métadonnées de Traduction

**User Story:** En tant que traducteur, je veux avoir des informations contextuelles sur chaque clé de traduction, afin de fournir des traductions appropriées et précises.

#### Acceptance Criteria

1. WHEN une clé de traduction est définie THEN elle SHALL inclure un commentaire de contexte
2. WHEN une clé de traduction est définie THEN elle SHALL indiquer le type d'élément (titre, action, description, etc.)
3. WHEN une clé de traduction est définie THEN elle SHALL indiquer la longueur maximale recommandée
4. WHEN une clé de traduction est définie THEN elle SHALL indiquer les contraintes d'affichage (bouton, tooltip, etc.)
5. WHEN une clé de traduction contient des variables THEN elles SHALL être documentées
6. WHEN une clé de traduction est technique THEN elle SHALL inclure une explication métier
7. WHEN les fichiers de traduction sont générés THEN ils SHALL inclure ces métadonnées en commentaires

### Requirement 14 - Système de Fallback et Gestion d'Erreurs

**User Story:** En tant qu'utilisateur, je veux que l'application reste fonctionnelle même si certaines traductions sont manquantes, avec un système de fallback approprié.

#### Acceptance Criteria

1. WHEN une clé de traduction est manquante THEN le système SHALL utiliser la langue de fallback (français)
2. WHEN une clé de traduction est manquante dans toutes les langues THEN la clé SHALL être affichée avec un indicateur visuel
3. WHEN une erreur de traduction survient THEN elle SHALL être loggée sans casser l'interface
4. WHEN le fichier de traduction est corrompu THEN le système SHALL utiliser les traductions en cache
5. WHEN une interpolation échoue THEN le texte de base SHALL être affiché
6. WHEN une langue non supportée est demandée THEN le système SHALL revenir à la langue par défaut
7. WHEN des clés manquantes sont détectées THEN elles SHALL être reportées pour correction

### Requirement 15 - Performance et Optimisation

**User Story:** En tant qu'utilisateur, je veux que l'ajout du système de traduction n'impacte pas négativement les performances de l'application.

#### Acceptance Criteria

1. WHEN l'application charge THEN le temps de chargement initial ne SHALL pas augmenter de plus de 10%
2. WHEN la langue est changée THEN le changement SHALL être instantané (< 100ms)
3. WHEN les traductions sont chargées THEN elles SHALL être mises en cache côté client
4. WHEN l'application est utilisée THEN la mémoire utilisée ne SHALL pas augmenter significativement
5. WHEN les fichiers de traduction sont modifiés THEN ils SHALL être optimisés pour la taille
6. WHEN l'application est buildée THEN les traductions inutilisées SHALL être détectées
7. WHEN les traductions sont chargées THEN seules les traductions nécessaires SHALL être téléchargées