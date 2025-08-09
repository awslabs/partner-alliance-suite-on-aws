# Document d'Exigences - Business Plan et SWOT

## Introduction

La fonctionnalité "Business Plan et SWOT" vise à introduire un nouveau concept central dans l'application : le Business Plan. Un Business Plan servira de conteneur principal pour organiser et structurer l'analyse stratégique d'une entreprise. Cette fonctionnalité comprend la création et gestion des Business Plans, l'implémentation d'un système d'analyse SWOT (Strengths, Weaknesses, Opportunities, Threats) rattaché aux Business Plans, et l'intégration avec les fonctionnalités existantes (matrice des solutions, roadmap, narrative). Le SWOT alimentera la génération du narrative, créant ainsi un flux cohérent d'analyse stratégique.

## Exigences

### Exigence 1 : Gestion des Business Plans

**Récit Utilisateur :** En tant qu'utilisateur, je veux créer et gérer des Business Plans depuis le menu principal, afin d'organiser mes analyses stratégiques par projet ou période.

#### Critères d'Acceptation

1. QUAND l'utilisateur accède au menu "Plan" ALORS le système DOIT afficher une option "Business Plans"
2. QUAND l'utilisateur clique sur "Business Plans" ALORS le système DOIT afficher la liste des Business Plans existants
3. QUAND l'utilisateur crée un nouveau Business Plan ALORS le système DOIT demander un titre et une date
4. QUAND un Business Plan est créé ALORS le système DOIT le stocker avec un identifiant unique, un titre, une date et les métadonnées de création
5. QUAND l'utilisateur accède à un Business Plan ALORS le système DOIT afficher une page de détails dédiée
6. QUAND l'utilisateur modifie un Business Plan ALORS le système DOIT permettre la modification du titre et de la date
7. QUAND l'utilisateur supprime un Business Plan ALORS le système DOIT supprimer également tous les éléments associés (SWOT, matrices, roadmaps, narratives)

### Exigence 2 : Système d'Analyse SWOT

**Récit Utilisateur :** En tant qu'utilisateur, je veux créer et éditer une analyse SWOT rattachée à mon Business Plan, afin de structurer mon analyse des forces, faiblesses, opportunités et risques.

#### Critères d'Acceptation

1. QUAND l'utilisateur accède à un Business Plan ALORS le système DOIT proposer la création ou l'édition d'un SWOT
2. QUAND l'utilisateur crée un SWOT ALORS le système DOIT présenter une grille avec quatre quadrants : Strengths, Weaknesses, Opportunities, Threats
3. QUAND l'utilisateur clique dans un quadrant ALORS le système DOIT permettre l'ajout d'un nouvel élément sous forme de post-it
4. QUAND un élément SWOT est créé ALORS le système DOIT l'afficher comme un post-it cohérent avec le design des post-its de la matrice des solutions
5. QUAND l'utilisateur édite un élément SWOT ALORS le système DOIT permettre la saisie d'un titre, d'une description et d'un plan d'action
6. QUAND l'utilisateur saisit un plan d'action pour les Forces et Opportunités ALORS le système DOIT proposer des champs pour "Comment accélérer/amplifier"
7. QUAND l'utilisateur saisit un plan d'action pour les Faiblesses et Risques ALORS le système DOIT proposer des champs pour "Comment adresser/mitiger"
8. QUAND l'utilisateur saisit des éléments SWOT ALORS le système DOIT clairement distinguer les éléments internes (Forces, Faiblesses) des éléments externes (Opportunités, Risques)
9. QUAND un SWOT est sauvegardé ALORS le système DOIT le rattacher au Business Plan correspondant
10. QUAND l'utilisateur accède à l'édition SWOT ALORS le système DOIT ouvrir une page dédiée avec une route spécifique
11. QUAND l'utilisateur supprime un élément SWOT ALORS le système DOIT demander confirmation avant suppression

### Exigence 3 : Page de Détails du Business Plan

**Récit Utilisateur :** En tant qu'utilisateur, je veux visualiser tous les éléments de mon Business Plan sur une page centralisée avec une navigation par onglets, afin d'avoir une vue d'ensemble organisée de mon analyse stratégique.

#### Critères d'Acceptation

1. QUAND l'utilisateur accède aux détails d'un Business Plan ALORS le système DOIT afficher une interface avec des onglets pour SWOT, Matrice des Solutions et Roadmap
2. QUAND l'utilisateur clique sur l'onglet SWOT ALORS le système DOIT afficher le SWOT associé au Business Plan
3. QUAND l'utilisateur clique sur l'onglet Matrice ALORS le système DOIT afficher la matrice des solutions associée au Business Plan
4. QUAND l'utilisateur clique sur l'onglet Roadmap ALORS le système DOIT afficher la roadmap associée au Business Plan
5. QUAND l'utilisateur visualise les onglets ALORS le système DOIT afficher le narrative en dessous de la zone des onglets
6. QUAND un élément dans un onglet n'est pas encore créé ALORS le système DOIT proposer un bouton ou lien pour le créer
7. QUAND un élément dans un onglet existe ALORS le système DOIT proposer des actions pour le visualiser ou le modifier
8. QUAND l'utilisateur navigue entre les onglets ALORS le système DOIT maintenir le contexte du Business Plan et l'état du narrative
9. QUAND l'utilisateur change d'onglet ALORS le système DOIT conserver l'onglet actif lors du rechargement de la page
10. QUAND l'utilisateur clique sur "Modifier" dans un onglet ALORS le système DOIT rediriger vers la page d'édition correspondante en conservant le contexte du Business Plan
11. QUAND l'utilisateur sauvegarde des modifications depuis une page d'édition ALORS le système DOIT le rediriger vers la page du Business Plan avec l'onglet approprié ouvert
12. QUAND l'utilisateur revient sur la page du Business Plan après modification ALORS le système DOIT afficher l'onglet correspondant à l'élément qui vient d'être modifié

### Exigence 4 : Intégration SWOT-Narrative

**Récit Utilisateur :** En tant qu'utilisateur, je veux que mon analyse SWOT alimente automatiquement la génération du narrative, afin d'obtenir un document cohérent qui intègre mon analyse stratégique.

#### Critères d'Acceptation

1. QUAND l'utilisateur génère un narrative ALORS le système DOIT inclure les données du SWOT comme contexte (titre, description et plans d'action de chaque élément)
2. QUAND le système génère un narrative avec SWOT ALORS il DOIT structurer le contenu en intégrant les forces, faiblesses, opportunités et risques avec leurs plans d'action respectifs
3. QUAND le système génère un narrative ALORS il DOIT utiliser les plans d'action pour enrichir les recommandations stratégiques
4. QUAND le SWOT contient des plans d'amplification ALORS le système DOIT les intégrer comme leviers de croissance dans le narrative
5. QUAND le SWOT contient des plans de mitigation ALORS le système DOIT les intégrer comme mesures de gestion des risques dans le narrative
6. QUAND le SWOT est incomplet ALORS le système DOIT permettre la génération du narrative mais indiquer les éléments manquants
7. QUAND le SWOT est modifié ALORS le système DOIT proposer de régénérer le narrative pour refléter les changements
8. QUAND le narrative est généré ALORS il DOIT clairement distinguer les éléments internes des éléments externes de l'analyse SWOT

### Exigence 5 : Navigation et Routage

**Récit Utilisateur :** En tant qu'utilisateur, je veux naviguer facilement entre les différentes sections de mon Business Plan, afin d'accéder rapidement aux informations dont j'ai besoin.

#### Critères d'Acceptation

1. QUAND l'utilisateur accède à un Business Plan ALORS le système DOIT fournir une URL unique et bookmarkable incluant l'onglet actif
2. QUAND l'utilisateur édite un SWOT ALORS le système DOIT utiliser une route dédiée (ex: /business-plan/{id}/swot/edit) avec un paramètre de retour
3. QUAND l'utilisateur édite une matrice ou roadmap depuis un Business Plan ALORS le système DOIT passer le contexte du Business Plan et l'onglet source dans l'URL
4. QUAND l'utilisateur navigue dans l'application ALORS le système DOIT maintenir le breadcrumb approprié incluant le contexte Business Plan
5. QUAND l'utilisateur utilise les boutons de navigation du navigateur ALORS le système DOIT maintenir l'état correct de l'application et l'onglet actif
6. QUAND l'utilisateur partage un lien ALORS le destinataire DOIT accéder directement à la section appropriée avec le bon onglet ouvert (sous réserve d'autorisation)
7. QUAND l'utilisateur sauvegarde depuis une page d'édition ALORS le système DOIT utiliser les paramètres de contexte pour rediriger vers le bon onglet du Business Plan

### Exigence 6 : Stockage et Persistance

**Récit Utilisateur :** En tant qu'administrateur système, je veux que les données des Business Plans et SWOT soient stockées de manière fiable et performante, afin de garantir la disponibilité et l'intégrité des données.

#### Critères d'Acceptation

1. QUAND un Business Plan est créé ALORS le système DOIT le stocker dans DynamoDB avec toutes ses métadonnées
2. QUAND un SWOT est créé ou modifié ALORS le système DOIT le stocker en association avec son Business Plan
3. QUAND des données sont stockées ALORS le système DOIT maintenir l'intégrité référentielle entre Business Plan, SWOT, matrice de solutions, roadmap et narrative
4. QUAND l'utilisateur sauvegarde des modifications ALORS le système DOIT confirmer la persistance des données
5. QUAND une erreur de stockage survient ALORS le système DOIT informer l'utilisateur et proposer de réessayer

### Exigence 7 : Export PowerPoint du SWOT

**Récit Utilisateur :** En tant qu'utilisateur, je veux exporter mon analyse SWOT au format PowerPoint, afin de pouvoir la présenter ou la partager facilement.

#### Critères d'Acceptation

1. QUAND l'utilisateur accède à la page dédiée SWOT ALORS le système DOIT afficher un bouton "Exporter en PowerPoint"
2. QUAND l'utilisateur clique sur "Exporter en PowerPoint" ALORS le système DOIT générer une présentation PowerPoint avec la grille SWOT
3. QUAND la présentation est générée ALORS elle DOIT inclure le titre du Business Plan et la date
4. QUAND la présentation est générée ALORS elle DOIT organiser les post-its par quadrant avec une mise en page professionnelle
5. QUAND la présentation est générée ALORS elle DOIT préserver les couleurs et le design des post-its
6. QUAND l'export est terminé ALORS le système DOIT télécharger automatiquement le fichier PowerPoint
7. QUAND l'export échoue ALORS le système DOIT afficher un message d'erreur approprié

### Exigence 8 : Scripts de Contenu de Démonstration

**Récit Utilisateur :** En tant que développeur, je veux des scripts de génération de contenu de démonstration cohérent, afin de faciliter les tests et les démonstrations de la fonctionnalité.

#### Critères d'Acceptation

1. QUAND les scripts de démo sont exécutés ALORS ils DOIVENT créer des Business Plans d'exemple
2. QUAND les scripts de démo sont exécutés ALORS ils DOIVENT créer des analyses SWOT cohérentes avec les Business Plans
3. QUAND les scripts de démo sont exécutés ALORS ils DOIVENT associer les matrices et roadmaps existantes aux Business Plans appropriés
4. QUAND les scripts de démo sont exécutés ALORS ils DOIVENT créer des narratives qui intègrent les données SWOT
5. QUAND les scripts de démo sont exécutés ALORS le contenu généré DOIT être réaliste et cohérent
6. QUAND les scripts de démo sont mis à jour ALORS ils DOIVENT être documentés dans le répertoire cdk/scripts

### Exigence 9 : Interface Utilisateur et Expérience

**Récit Utilisateur :** En tant qu'utilisateur, je veux une interface intuitive et cohérente pour gérer mes Business Plans et SWOT, afin de me concentrer sur le contenu plutôt que sur l'outil.

#### Critères d'Acceptation

1. QUAND l'utilisateur interagit avec l'interface SWOT ALORS le système DOIT utiliser une grille claire avec quatre quadrants bien délimités
2. QUAND l'utilisateur visualise des éléments SWOT ALORS le système DOIT les afficher sous forme de post-its avec le même design que ceux de la matrice des solutions
3. QUAND l'utilisateur clique sur un post-it SWOT ALORS le système DOIT ouvrir une modale ou un panneau d'édition pour modifier le titre, la description et le plan d'action
4. QUAND l'utilisateur visualise un SWOT ALORS le système DOIT utiliser des codes couleur ou icônes pour distinguer les catégories (Forces, Faiblesses, Opportunités, Risques)
5. QUAND l'utilisateur navigue dans l'interface ALORS le système DOIT maintenir la cohérence visuelle avec le reste de l'application
6. QUAND l'utilisateur effectue des actions ALORS le système DOIT fournir un feedback visuel approprié (loading, success, error)
7. QUAND l'interface est affichée ALORS elle DOIT être responsive et fonctionnelle sur différentes tailles d'écran
8. QUAND l'utilisateur survole un post-it SWOT ALORS le système DOIT afficher un aperçu du contenu (titre et début de la description)

### Exigence 10 : Indicateur de Completion des Business Plans

**Récit Utilisateur :** En tant qu'utilisateur, je veux voir en un coup d'œil l'état de completion de mes Business Plans dans la liste, afin de prioriser mon travail et identifier rapidement les analyses incomplètes.

#### Critères d'Acceptation

1. QUAND l'utilisateur accède à la liste des Business Plans ALORS le système DOIT afficher une colonne "État de Completion" avec un indicateur visuel
2. QUAND un Business Plan a des éléments SWOT ALORS l'indicateur DOIT montrer le statut SWOT (vide, partiel, complet)
3. QUAND un Business Plan a une matrice de solution associée ALORS l'indicateur DOIT montrer le statut Matrice (présente/absente)
4. QUAND un Business Plan a une roadmap associée ALORS l'indicateur DOIT montrer le statut Roadmap (présente/absente)
5. QUAND un Business Plan a un narrative généré ALORS l'indicateur DOIT montrer le statut Narrative (présent/absent)
6. QUAND l'utilisateur survole l'indicateur de completion ALORS le système DOIT afficher un tooltip détaillé avec le nombre d'éléments par catégorie
7. QUAND l'indicateur est affiché ALORS il DOIT utiliser des codes couleur intuitifs (vert=complet, orange=partiel, rouge=vide, gris=non applicable)
8. QUAND l'indicateur est affiché ALORS il DOIT utiliser des icônes ou badges pour chaque composant (SWOT, Matrice, Roadmap, Narrative)
9. QUAND l'utilisateur clique sur un élément de l'indicateur ALORS le système DOIT rediriger vers l'onglet correspondant du Business Plan
10. QUAND la liste est triée ALORS l'utilisateur DOIT pouvoir trier par état de completion pour identifier rapidement les Business Plans à compléter
11. QUAND l'indicateur calcule le statut SWOT ALORS il DOIT considérer qu'un SWOT est "complet" s'il contient au moins un élément dans chaque catégorie (Forces, Faiblesses, Opportunités, Menaces)
12. QUAND l'indicateur calcule le statut global ALORS il DOIT fournir un score de completion global (ex: 3/4 composants complétés)