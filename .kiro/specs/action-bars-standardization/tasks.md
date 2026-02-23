# Plan d'Implémentation

- [x] 1. Créer les types et interfaces pour le système ActionBar





  - Créer le fichier `frontend/src/lib/components/ui/ActionBar/types.ts` avec les interfaces ActionConfig, ActionType et ActionBarProps
  - Définir les types pour tous les contextes d'actions (liste, détails, édition simple, édition avancée)
  - Créer les fonctions utilitaires pour générer les configurations d'actions par contexte
  - _Exigences: 1.3, 1.4, 8.3, 8.4_

- [x] 2. Implémenter le composant ActionBar centralisé





  - Créer le fichier `frontend/src/lib/components/ui/ActionBar/ActionBar.svelte` avec la logique de tri automatique des actions
  - Implémenter le mapping des types d'actions vers les icônes et couleurs
  - Gérer les états loading et disabled avec les indicateurs visuels appropriés
  - Intégrer le système de tooltips avec DaisyUI
  - _Exigences: 1.1, 1.2, 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

- [x] 3. Créer le composant PageHeader avec intégration ActionBar





  - Créer le fichier `frontend/src/lib/components/ui/PageHeader.svelte` qui utilise ActionBar
  - Implémenter la structure flex avec titre à gauche et actions à droite
  - Intégrer le composant Breadcrumb existant
  - Gérer les cas avec et sans sous-titre
  - _Exigences: 1.1, 8.1, 8.2_

- [x] 4. Créer les fonctions utilitaires pour les contextes d'actions





  - Créer le fichier `frontend/src/lib/components/ui/ActionBar/contexts.ts` avec les fonctions createListActions, createDetailActions, createEditActions, createAdvancedEditActions
  - Implémenter la fonction createNarrativeActions pour les sous-composants
  - Ajouter la gestion des états de chargement dans chaque contexte
  - _Exigences: 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.2, 6.3, 6.4, 7.1, 7.2, 7.3, 7.4, 10.1, 10.2, 10.3, 10.4, 10.5_

- [x] 5. Ajouter les attributs d'accessibilité et de test





  - Intégrer les attributs aria-label, data-test-id et role dans ActionBar
  - Implémenter la gestion de la navigation clavier avec tabindex approprié
  - Ajouter les indicateurs de chargement accessibles avec aria-label et role="status"
  - Gérer l'état disabled avec les attributs ARIA appropriés
  - _Exigences: 9.1, 9.2, 9.3, 9.4, 11.1, 11.2, 11.3_

- [x] 6. Migrer la page de liste des business plans










  - Modifier `frontend/src/routes/dashboard/business-plan/+page.svelte` pour utiliser PageHeader avec ActionBar
  - Remplacer les boutons existants par les actions createListActions
  - Tester visuellement et fonctionnellement la migration
  - _Exigences: 4.1, 4.2, 4.3, 4.4, 8.2_


-

- [x] 7. Migrer la page de détails des business plans











  - Modifier `frontend/src/routes/dashboard/business-plan/[id]/+page.svelte` pour utiliser PageHeader avec ActionBar
  - Remplacer les boutons existants par les actions createDetailActions
  - Implémenter la confirmation de suppression avec les nouvelles actions
  - _Exigences: 5.1, 5.2, 5.3, 5.4, 5.5, 8.2_
-

- [x] 8. Migrer la page d'édition des business plans






  - Modifier `frontend/src/routes/dashboard/business-plan/[id]/edit/+page.svelte` pour utiliser PageHeader avec ActionBar
  - Remplacer les boutons existants par les actions createEditActions
  - Gérer l'état de sauvegarde avec loading dans les actions
  - _Exigences: 6.1, 6.2, 6.3, 6.4, 8.2_

- [x] 9. Migrer le composant NarrativeBlock





  - Modifier `frontend/src/lib/components/narrative/NarrativeBlock.svelte` pour utiliser ActionBar au lieu des boutons inline
  - Utiliser createNarrativeActions pour générer les actions du composant
  - Adapter le positionnement pour maintenir la cohérence visuelle
  - _Exigences: 10.1, 10.2, 10.3, 10.4, 10.5, 8.2_
-

- [x] 10. Migrer les pages de liste des références clients





  - Modifier `frontend/src/routes/dashboard/customer-references/+page.svelte` pour utiliser PageHeader avec ActionBar
  - Modifier `frontend/src/lib/components/domains/customer-references/CustomerReferencesList.svelte` pour les actions inline
  - Remplacer les boutons existants par les actions standardisées
  - _Exigences: 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 8.2_
-

- [x] 11. Migrer les pages de détails et édition des références clients





  - Modifier `frontend/src/routes/dashboard/customer-references/[id]/+page.svelte` pour utiliser PageHeader avec ActionBar
  - Modifier `frontend/src/routes/dashboard/customer-references/[id]/edit/+page.svelte` pour les actions d'édition
  - Adapter les formulaires pour utiliser les actions standardisées
  - _Exigences: 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.2, 6.3, 6.4, 8.2_

- [x] 12. Migrer les pages des offres packagées





  - Modifier `frontend/src/routes/dashboard/packaged-offerings/+page.svelte` pour utiliser PageHeader avec ActionBar
  - Modifier `frontend/src/routes/dashboard/packaged-offerings/[id]/+page.svelte` pour les détails
  - Modifier `frontend/src/routes/dashboard/packaged-offerings/[id]/edit/+page.svelte` pour l'édition
  - _Exigences: 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.2, 6.3, 6.4, 8.2_

- [x] 13. Migrer les pages des matrices de solutions






  - Modifier `frontend/src/routes/dashboard/matrix/+page.svelte` pour utiliser PageHeader avec ActionBar
  - Modifier `frontend/src/routes/dashboard/matrix/[id]/+page.svelte` pour les détails avec sous-composants
  - Modifier `frontend/src/routes/dashboard/matrix/[id]/edit/+page.svelte` pour l'édition avancée
  - _Exigences: 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 7.1, 7.2, 7.3, 7.4, 10.1, 10.2, 10.3, 8.2_
-

- [x] 14. Migrer les pages des roadmaps





  - Modifier `frontend/src/routes/dashboard/matrix/[id]/roadmap/+page.svelte` pour utiliser PageHeader avec ActionBar
  - Modifier `frontend/src/routes/dashboard/matrix/[id]/roadmap/create/+page.svelte` pour la création
  - Modifier `frontend/src/routes/dashboard/matrix/[id]/roadmap/edit/+page.svelte` pour l'édition
  - _Exigences: 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 6.1, 6.2, 6.3, 6.4, 8.2_

- [x] 15. Migrer les pages SWOT





  - Modifier `frontend/src/routes/dashboard/swot/edit/+page.svelte` pour utiliser PageHeader avec ActionBar
  - Modifier `frontend/src/routes/dashboard/business-plan/[id]/swot/edit/+page.svelte` pour l'édition avancée
  - Adapter le composant SwotEditor pour utiliser les actions standardisées si nécessaire
  - _Exigences: 7.1, 7.2, 7.3, 7.4, 10.1, 10.2, 10.3, 8.2_

- [x] 16. Créer les tests unitaires pour ActionBar





  - Créer le fichier `frontend/src/lib/components/ui/ActionBar/ActionBar.test.ts` avec les tests de rendu et tri des actions
  - Tester la gestion des états loading et disabled
  - Tester les interactions onClick et la propagation des événements
  - Tester l'accessibilité avec les attributs ARIA
  - _Exigences: 11.1, 11.2, 11.3, 9.1, 9.2, 9.3, 9.4_
-

- [x] 17. Créer les tests d'intégration pour PageHeader





  - Créer le fichier `frontend/src/lib/components/ui/PageHeader.test.ts` avec les tests d'intégration ActionBar
  - Tester l'affichage conditionnel des actions et du breadcrumb
  - Tester la structure flex et le positionnement des éléments
  - _Exigences: 1.1, 8.1, 8.2_


- [x] 18. Nettoyer le code obsolète et optimiser










  - Supprimer les anciens boutons et styles non utilisés dans les pages migrées
  - Optimiser les imports et éliminer les dépendances inutiles
  - Vérifier que tous les data-test-id sont cohérents avec les nouveaux composants
  - Mettre à jour la documentation des composants
  - _Exigences: 8.1, 8.2, 11.1, 11.2, 11.3_


- [x] 19. Tests de régression et validation finale







  - Exécuter tous les tests automatisés pour vérifier qu'aucune régression n'a été introduite
  - Tester manuellement tous les contextes d'actions sur différentes pages
  - Valider l'accessibilité avec les lecteurs d'écran et la navigation clavier
  - Vérifier la cohérence visuelle à travers toute l'application
  - _Exigences: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 9.1, 9.2, 9.3, 9.4_