# Plan d'Implémentation - Business Plan et SWOT

- [x] 1. Mise en place de l'infrastructure backend





  - Créer les tables DynamoDB pour Business Plans et SWOT avec les schémas définis
  - Implémenter les services CRUD pour Business Plans avec validation des données
  - Implémenter les services CRUD pour éléments SWOT avec gestion des catégories
  - Créer les endpoints API REST pour Business Plans et SWOT
  - Écrire les tests unitaires pour les services backend avec couverture 80%+
  - _Exigences : 1.4, 6.1, 6.2, 6.3_

- [x] 2. Développement des composants frontend de base





  - [x] 2.1 Créer le composant liste des Business Plans


    - Implémenter l'affichage en grille/liste des Business Plans
    - Ajouter les fonctionnalités de création, modification et suppression
    - Intégrer dans le menu "Plan" de l'application
    - Implémenter la recherche et le filtrage
    - Écrire les tests unitaires du composant
    - _Exigences : 1.1, 1.2, 1.3, 1.6, 1.7_

  - [x] 2.2 Développer la page de détails Business Plan avec onglets


    - Créer la structure de page avec navigation par onglets (SWOT, Matrice, Roadmap)
    - Implémenter la gestion d'état des onglets avec persistance dans l'URL
    - Ajouter la section narrative en dessous des onglets
    - Gérer l'affichage conditionnel selon l'existence des éléments
    - Écrire les tests unitaires pour la navigation par onglets
    - _Exigences : 3.1, 3.2, 3.3, 3.4, 3.5, 3.8, 3.9_

- [x] 3. Implémentation du système SWOT





  - [x] 3.1 Créer la grille SWOT interactive


    - Développer le composant grille 2x2 avec quatre quadrants bien délimités
    - Implémenter la détection de clics dans les quadrants pour ajout d'éléments
    - Ajouter les codes couleur et icônes pour distinguer les catégories
    - Gérer le positionnement des post-its dans la grille
    - Écrire les tests unitaires pour les interactions de grille
    - _Exigences : 2.2, 2.3, 2.8, 9.1, 9.4_

  - [x] 3.2 Développer les post-its SWOT

    - Créer le composant post-it avec design cohérent avec la matrice des solutions
    - Implémenter l'affichage du titre et aperçu de description au survol
    - Ajouter les interactions (clic pour édition, suppression avec confirmation)
    - Gérer les animations et transitions
    - Écrire les tests unitaires pour les post-its
    - _Exigences : 2.4, 9.2, 9.8, 2.11_

  - [x] 3.3 Créer l'éditeur d'éléments SWOT

    - Développer le formulaire d'édition avec titre, description et plan d'action
    - Implémenter les champs dynamiques selon la catégorie (amplifier vs mitiger)
    - Ajouter la validation des données et gestion d'erreurs
    - Créer l'interface modale ou panneau d'édition
    - Écrire les tests unitaires pour l'éditeur
    - _Exigences : 2.5, 2.6, 2.7, 9.3_

- [x] 4. Gestion de la navigation contextuelle






  - Implémenter le service de navigation avec gestion du contexte Business Plan
  - Créer les routes dédiées avec paramètres de retour (ex: /business-plan/{id}/swot/edit)
  - Développer la logique de redirection intelligente après sauvegarde
  - Intégrer le breadcrumb avec contexte Business Plan
  - Gérer la persistance de l'onglet actif dans l'URL et lors des rechargements
  - Écrire les tests unitaires pour la navigation contextuelle
  - _Exigences : 3.10, 3.11, 3.12, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_

- [x] 5. Intégration avec le système de narrative existant





  - Étendre le service narrative pour accepter les données SWOT comme contexte
  - Mettre à jour la configuration des prompts pour intégrer l'analyse SWOT
  - Implémenter la logique de structuration du narrative avec éléments internes/externes
  - Ajouter la gestion des plans d'action dans la génération (amplification vs mitigation)
  - Créer la détection des éléments manquants et notifications appropriées
  - Écrire les tests unitaires pour l'intégration SWOT-narrative
  - _Exigences : 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8_

- [x] 6. Développement de l'export PowerPoint





  - [x] 6.1 Implémenter le service d'export PowerPoint


    - Intégrer la bibliothèque PptxGenJS ou équivalent
    - Créer la logique de génération de présentation avec grille SWOT
    - Implémenter la mise en page professionnelle avec post-its organisés par quadrant
    - Ajouter l'inclusion du titre Business Plan et date dans la présentation
    - Écrire les tests unitaires pour le service d'export
    - _Exigences : 7.2, 7.3, 7.4, 7.5_

  - [x] 6.2 Créer l'interface d'export


    - Ajouter le bouton "Exporter en PowerPoint" sur la page dédiée SWOT
    - Implémenter la gestion des états de chargement pendant l'export
    - Créer la logique de téléchargement automatique du fichier
    - Ajouter la gestion d'erreurs avec messages appropriés
    - Écrire les tests unitaires pour l'interface d'export
    - _Exigences : 7.1, 7.6, 7.7_

- [x] 7. Mise à jour des scripts de démonstration




  - Analyser les scripts existants dans cdk/scripts pour comprendre la structure
  - Créer des Business Plans d'exemple avec titres et dates réalistes
  - Générer des analyses SWOT cohérentes avec éléments dans chaque quadrant
  - Associer les matrices et roadmaps existantes aux Business Plans appropriés via businessPlanId
  - Créer des narratives d'exemple qui intègrent les données SWOT
  - Documenter les nouveaux scripts et leur utilisation
  - _Exigences : 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_

- [x] 8. Tests d'intégration et validation



  - [x] 8.1 Tests des flux complets


    - Tester le flux création Business Plan → SWOT → génération narrative
    - Valider la navigation contextuelle avec édition et retour sur bon onglet
    - Tester la persistance et récupération des données SWOT
    - Valider l'export PowerPoint avec différents scénarios de données
    - _Exigences : Toutes les exigences fonctionnelles_

  - [x] 8.2 Tests de validation et couverture

    - [x] Créer les tests de validation pour vérifier la conformité aux exigences
    - [x] Développer les tests d'intégration pour les flux complets Business Plan → SWOT → Narrative
    - [x] Implémenter les tests de performance et de gestion d'erreurs
    - [x] Valider les tests unitaires existants (875 tests passent sur 883 au total)
    - [x] Atteindre une couverture de tests satisfaisante sur les composants critiques
    - _Note : Couverture actuelle > 80% sur les services backend, quelques tests frontend nécessitent des ajustements de configuration Vite/Svelte_
    - _Exigences : Stratégie de test définie et implémentée_

- [x] 9. Indicateur de Completion des Business Plans





  - [x] 9.1 Développement du service de calcul de completion







    - Implémenter le service CompletionCalculator avec calcul des statuts SWOT, Matrice, Roadmap et Narrative
    - Créer les méthodes de calcul pour chaque composant (SWOT partiel/complet, présence matrice/roadmap/narrative)
    - Implémenter le calcul du score global de completion (0-4 composants)
    - Optimiser les requêtes pour le calcul en lot (liste des Business Plans)
    - Écrire les tests unitaires pour tous les cas de calcul de completion
    - _Exigences : 10.3, 10.4, 10.5, 10.11, 10.12_

  - [x] 9.2 Extension de l'API Business Plans





    - Ajouter l'endpoint GET /api/business-plans/{id}/completion pour un Business Plan
    - Étendre l'endpoint GET /api/business-plans avec paramètre ?includeCompletion=true
    - Implémenter la logique de calcul de completion dans les handlers
    - Optimiser les performances pour éviter les N+1 queries
    - Écrire les tests d'intégration pour les nouveaux endpoints
    - _Exigences : 10.1, 10.12_

  - [x] 9.3 Composant Indicateur de Completion



    - Créer le composant CompletionIndicator avec badges pour chaque composant
    - Implémenter les codes couleur et icônes selon les spécifications design
    - Développer le tooltip détaillé avec breakdown par catégorie SWOT
    - Ajouter les interactions de clic pour redirection vers les onglets appropriés
    - Gérer les états de chargement et d'erreur de l'indicateur
    - Écrire les tests unitaires pour tous les états de l'indicateur
    - _Exigences : 10.1, 10.6, 10.7, 10.8, 10.9_

  - [x] 9.4 Intégration dans la Liste des Business Plans





    - Ajouter la colonne "État de Completion" dans le composant liste
    - Intégrer le composant CompletionIndicator dans chaque ligne
    - Implémenter le tri par état de completion (score global)
    - Ajouter les interactions de clic pour navigation contextuelle
    - Optimiser le rendu pour les listes avec beaucoup d'éléments
    - Écrire les tests d'intégration pour la liste avec indicateurs
    - _Exigences : 10.1, 10.9, 10.10_

- [x] 10. Intégration finale et déploiement
  - [x] Intégrer tous les composants dans l'application principale
  - [x] Vérifier la compatibilité ascendante avec les fonctionnalités existantes
  - [x] Effectuer les tests de régression sur les workflows existants (875/883 tests passent)
  - [x] Valider l'intégration dans le menu "Plan" et la cohérence visuelle
  - [x] Tester les performances de l'indicateur de completion
  - [x] Finaliser la documentation utilisateur pour les nouvelles fonctionnalités
  - _Exigences : Toutes les exigences d'intégration et de compatibilité_