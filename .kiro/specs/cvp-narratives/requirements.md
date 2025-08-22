# Requirements Document - Narratives CVP

## Introduction

Cette fonctionnalité vise à étendre le système de narratives existant pour supporter les CVP (Customer Value Propositions). Les narratives CVP permettront de générer automatiquement un document de synthèse au format Press Release basé sur l'analyse Working Backwards et le contenu de l'offre packagée associée à la CVP. Dans l'interface utilisateur, le terme "Narrative" sera utilisé pour maintenir la cohérence avec le reste de l'application, mais le contenu généré suivra le format d'une Press Release professionnelle.

## Requirements

### Requirement 1

**User Story:** En tant qu'utilisateur consultant une CVP, je veux pouvoir générer un narrative au format Press Release basé sur l'analyse Working Backwards et l'offre packagée, afin d'obtenir un document de communication externe structuré présentant la proposition de valeur client.

#### Acceptance Criteria

1. WHEN je consulte une CVP avec une analyse Working Backwards complète THEN le système SHALL afficher une section "Narrative" avec un bouton de génération
2. WHEN je clique sur "Générer" THEN le système SHALL utiliser les données de l'analyse Working Backwards et de l'offre packagée pour créer un narrative au format Press Release
3. WHEN la génération est terminée THEN le système SHALL afficher le narrative avec le même format et les mêmes fonctionnalités que les narratives Business Plan
4. IF l'analyse Working Backwards est incomplète THEN le système SHALL afficher un message explicatif indiquant les éléments manquants

### Requirement 2

**User Story:** En tant qu'utilisateur, je veux que le prompt de génération du narrative CVP soit adapté aux données spécifiques des CVP, afin d'obtenir un narrative au format Press Release professionnelle et pertinente.

#### Acceptance Criteria

1. WHEN le système génère un narrative CVP THEN il SHALL utiliser un prompt spécialisé demandant une Press Release et incluant les données Working Backwards (Press Release draft, FAQ, etc.)
2. WHEN une offre packagée est associée à la CVP THEN le système SHALL inclure ses informations dans le contexte de génération
3. WHEN le système génère le prompt THEN il SHALL demander à l'IA de structurer le contenu au format Press Release avec titre accrocheur, sous-titre, corps du texte et citations
4. WHEN aucune offre packagée n'est associée THEN le système SHALL générer le narrative uniquement avec les données Working Backwards

### Requirement 3

**User Story:** En tant qu'utilisateur, je veux réutiliser toutes les fonctionnalités existantes des narratives (versions, téléchargement, édition), afin de bénéficier d'une expérience cohérente avec les narratives Business Plan.

#### Acceptance Criteria

1. WHEN j'utilise les narratives CVP THEN le système SHALL supporter la gestion des versions comme pour les narratives Business Plan
2. WHEN je télécharge un narrative CVP THEN le système SHALL générer un document DOCX formaté comme une Press Release professionnelle
3. WHEN je supprime un narrative CVP THEN le système SHALL supprimer toutes ses versions
4. WHEN je navigue entre les versions THEN le système SHALL préserver l'historique et permettre la navigation

### Requirement 4

**User Story:** En tant qu'utilisateur, je veux que l'intégration du narrative CVP soit cohérente avec l'interface existante de la page CVP, afin de maintenir une expérience utilisateur fluide.

#### Acceptance Criteria

1. WHEN j'accède à une page CVP THEN la section "Narrative" SHALL être positionnée après la section Working Backwards
2. WHEN la section Narrative est affichée THEN elle SHALL utiliser le même style et la même structure que les autres sections de la page
3. WHEN je génère un narrative THEN les actions (téléchargement, suppression, etc.) SHALL utiliser la même ActionBar que les autres sections
4. WHEN le narrative est généré THEN le titre SHALL inclure le nom de la CVP pour identification

### Requirement 5

**User Story:** En tant que développeur, je veux que l'adaptation soit réalisée en réutilisant au maximum le code existant, afin de minimiser la duplication et faciliter la maintenance.

#### Acceptance Criteria

1. WHEN j'implémente les narratives CVP THEN le système SHALL réutiliser le composant NarrativeBlock existant
2. WHEN j'adapte le service narrative THEN il SHALL supporter le nouveau sourceType 'cvp' sans casser les fonctionnalités existantes
3. WHEN je crée le prompt narrative CVP THEN il SHALL être géré par le même système de templates que les autres types
4. WHEN j'ajoute les types TypeScript THEN ils SHALL étendre les interfaces existantes sans les modifier