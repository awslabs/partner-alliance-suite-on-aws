# Implementation Plan - Plan de Traduction i18n

## Phase 1: Infrastructure et Outils (Semaine 1)

- [x] 1. Améliorer le système i18n existant





  - Étendre la configuration svelte-i18n avec support multi-langues
  - Créer les types TypeScript pour les traductions
  - Implémenter le système de fallback robuste

  - _Requirements: 14.1, 14.2, 14.3, 14.6_

- [x] 1.1 Créer les types TypeScript pour les traductions

  - Définir l'interface `TranslationFile` avec métadonnées
  - Créer l'interface `TranslationContext` pour le contexte des clés
  - Implémenter l'interface `LocaleConfig` pour la configuration des langues
  - Créer le type `TranslationKeyRegistry` pour l'enregistrement des clés
  - _Requirements: 13.1, 13.2, 13.3_

- [x] 1.2 Étendre la configuration svelte-i18n


  - Modifier `frontend/src/lib/i18n/index.ts` pour supporter les nouvelles langues
  - Implémenter la fonction `addLocale()` pour ajouter dynamiquement des langues
  - Créer le système de détection automatique de langue préférée
  - Ajouter la persistance de la langue sélectionnée dans localStorage
  - _Requirements: 10.1, 10.2, 10.3_

- [x] 1.3 Implémenter le système de fallback


  - Créer la classe `TranslationErrorHandler` pour gérer les erreurs
  - Implémenter la logique de fallback vers la langue de référence (français)
  - Ajouter la gestion des clés manquantes avec indicateurs visuels en dev
  - Créer la gestion des erreurs d'interpolation
  - _Requirements: 14.1, 14.2, 14.3, 14.5_

- [x] 2. Développer les outils d'audit et validation




  - Créer le script d'audit des textes codés en dur
  - Développer le script de validation des traductions
  - Implémenter le script de génération de clés manquantes
  - Créer le script d'extraction de nouvelles clés
  - _Requirements: 1.1, 1.2, 1.3, 1.6_

- [x] 2.1 Créer le script d'audit des textes codés en dur


  - Implémenter la classe `TranslationAuditor` dans `frontend/src/lib/i18n/tools/audit.ts`
  - Créer la fonction `auditProject()` pour scanner tous les fichiers Svelte et TypeScript
  - Implémenter la détection de textes français dans les templates, scripts et attributs
  - Ajouter la génération de suggestions de clés de traduction
  - Créer l'export de rapport en formats JSON, CSV et HTML
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

- [x] 2.2 Développer le script de validation des traductions


  - Implémenter la classe `TranslationValidator` dans `frontend/src/lib/i18n/tools/validate.ts`
  - Créer la validation de complétude des traductions entre langues
  - Implémenter la détection des clés orphelines (non utilisées)
  - Ajouter la validation des paramètres d'interpolation
  - Créer la validation de cohérence des contextes
  - _Requirements: 12.2, 12.3, 12.4, 12.5_

- [x] 2.3 Implémenter le script de génération de clés manquantes


  - Créer la fonction `generateMissingKeys()` dans `TranslationManager`
  - Implémenter la détection automatique des nouvelles clés nécessaires
  - Ajouter la génération de templates de traduction avec contexte
  - Créer la mise à jour automatique des fichiers de traduction
  - _Requirements: 11.4, 11.5_

- [x] 3. Configurer les tests pour le système i18n





  - Créer les tests unitaires pour le système de traduction
  - Implémenter les tests de validation des traductions
  - Configurer la validation automatique en CI/CD
  - Créer les tests de performance des traductions
  - _Requirements: 8.1, 8.2, 8.3, 8.7_

- [x] 3.1 Créer les tests unitaires du système i18n


  - Implémenter les tests dans `frontend/src/lib/i18n/tests/translations.test.ts`
  - Créer les tests de validation des clés dans toutes les langues
  - Ajouter les tests du système de fallback
  - Implémenter les tests de gestion d'erreurs
  - Créer les tests de performance du chargement des traductions
  - _Requirements: 8.1, 8.2, 8.5, 15.1, 15.2_

- [x] 3.2 Configurer la validation automatique en CI/CD


  - Ajouter les scripts de validation dans `package.json`
  - Créer les commandes npm pour l'audit et la validation
  - Configurer les hooks pre-commit pour valider les traductions
  - Implémenter la validation automatique des nouvelles clés
  - _Requirements: 11.3, 11.4_

## Phase 2: Audit et Extension des Traductions (Semaine 2)

- [x] 4. Effectuer l'audit complet de l'application




  - Exécuter le script d'audit sur tous les fichiers
  - Analyser les résultats par domaine métier
  - Créer le rapport d'estimation du travail
  - Prioriser les domaines par impact utilisateur
  - _Requirements: 1.1, 1.2, 1.3, 1.6, 1.7_

- [x] 4.1 Exécuter l'audit complet et analyser les résultats


  - Lancer le script d'audit sur `frontend/src/`
  - Classifier les textes par domaine (common, navigation, businessPlan, swot, cvp, etc.)
  - Identifier les patterns de textes récurrents
  - Estimer le nombre total de clés de traduction nécessaires
  - Créer le rapport de priorisation par impact utilisateur
  - _Requirements: 1.1, 1.2, 1.6, 1.7_

- [x] 5. Étendre les fichiers de traduction existants





  - Restructurer les fichiers fr.json et en.json avec la nouvelle hiérarchie
  - Ajouter toutes les sections de domaines métier
  - Créer les clés pour tous les textes identifiés dans l'audit
  - Implémenter les métadonnées et contextes pour chaque clé
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

- [x] 5.1 Restructurer les fichiers de traduction avec la nouvelle hiérarchie


  - Réorganiser `frontend/src/lib/i18n/locales/fr.json` avec les sections meta, common, navigation, domains
  - Réorganiser `frontend/src/lib/i18n/locales/en.json` avec la même structure
  - Ajouter les métadonnées (version, lastUpdated, completeness) dans chaque fichier
  - Créer les sous-sections pour actions, states, forms, messages dans common
  - _Requirements: 2.1, 2.6_

- [x] 5.2 Ajouter les sections de domaines métier


  - Créer la section `domains.businessPlan` avec title, create, fields, tabs
  - Ajouter la section `domains.swot` avec title, categories, fields
  - Implémenter la section `domains.cvp` avec tous les termes spécifiques
  - Créer la section `domains.solutionMatrix` avec les éléments de matrice
  - Ajouter les sections `domains.customerReferences` et `domains.apnDesignations`
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

- [x] 5.3 Implémenter les métadonnées et contextes


  - Ajouter les commentaires de contexte pour chaque clé de traduction
  - Documenter les contraintes de longueur pour les éléments UI
  - Spécifier les types d'éléments (title, action, description, etc.)
  - Documenter les paramètres d'interpolation pour les clés dynamiques
  - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5_

- [x] 6. Valider la structure des nouvelles traductions




  - Exécuter les scripts de validation sur les nouveaux fichiers
  - Corriger les erreurs de structure et cohérence
  - Valider les traductions anglaises initiales
  - Tester le chargement des nouvelles traductions
  - _Requirements: 2.7, 8.2, 8.3_

- [x] 6.1 Valider et corriger la structure des traductions


  - Exécuter `TranslationValidator.validateAll()` sur les nouveaux fichiers
  - Corriger les erreurs de structure JSON et de cohérence entre langues
  - Valider que toutes les clés françaises ont des équivalents anglais
  - Tester le chargement et l'affichage des nouvelles traductions
  - Corriger les erreurs d'interpolation et de paramètres
  - _Requirements: 2.7, 8.2, 8.3, 12.4_

## Phase 3: Remplacement des Textes par Domaines (Semaines 3-6)

- [x] 7. Traduire le domaine Common et Navigation (Semaine 3)





  - Remplacer tous les textes codés en dur dans les composants communs
  - Traduire la navigation principale et les menus
  - Implémenter les traductions des breadcrumbs dynamiques
  - Traduire tous les boutons d'action et tooltips
  - _Requirements: 3.1, 3.2, 3.3, 4.1, 4.2, 4.3, 4.4_

- [x] 7.1 Remplacer les textes dans les composants communs


  - Modifier `frontend/src/lib/components/ui/` pour utiliser `$_()` 
  - Remplacer les textes dans les composants Button, Modal, Alert, Loading
  - Traduire les messages d'erreur et de succès dans les composants
  - Implémenter les traductions dans les composants de formulaire
  - Ajouter les imports `import { _ } from '$lib/i18n'` dans tous les composants modifiés
  - _Requirements: 3.1, 3.2, 6.1, 6.2, 6.3_

- [x] 7.2 Traduire la navigation principale


  - Modifier `frontend/src/routes/dashboard/+layout.svelte` pour utiliser les traductions
  - Remplacer les labels codés en dur dans `portfolioItems` et `planItems`
  - Implémenter les traductions des tooltips et aria-labels
  - Traduire les éléments du menu utilisateur (Sign out, etc.)
  - _Requirements: 4.1, 4.2, 4.3, 3.7_

- [x] 7.3 Implémenter les traductions des breadcrumbs dynamiques


  - Modifier tous les fichiers `+page.svelte` qui définissent `breadcrumbItems`
  - Remplacer les labels statiques par des appels `$_('navigation.breadcrumbs.xxx')`
  - Gérer les breadcrumbs dynamiques avec noms d'entités
  - Tester la navigation et les breadcrumbs dans les deux langues
  - _Requirements: 4.2, 4.3_

- [x] 7.4 Traduire les boutons d'action et tooltips


  - Modifier les composants ActionBar pour utiliser les traductions
  - Remplacer les tooltips codés en dur par `$_('common.actions.xxx')`
  - Traduire les confirmations de suppression et actions
  - Implémenter les traductions dans les composants de pagination
  - _Requirements: 3.1, 3.2, 4.4_

- [x] 8. Traduire le domaine Business Plan et SWOT (Semaine 4)





  - Remplacer tous les textes dans les pages Business Plan
  - Traduire l'interface SWOT et ses catégories
  - Implémenter les traductions des formulaires SWOT
  - Traduire les exports PPTX du domaine SWOT
  - _Requirements: 7.1, 7.2, 5.1, 5.2, 5.3, 7.7_

- [x] 8.1 Traduire les pages Business Plan


  - Modifier `frontend/src/routes/dashboard/business-plan/` pour utiliser les traductions
  - Remplacer les titres, descriptions et labels dans les listes et détails
  - Traduire les onglets (overview, swot, matrix, roadmap)
  - Implémenter les traductions des formulaires de création/édition
  - _Requirements: 7.1, 5.1, 5.2_

- [x] 8.2 Traduire l'interface SWOT complète


  - Modifier `frontend/src/routes/dashboard/swot/` pour utiliser les traductions
  - Remplacer les catégories SWOT (Forces, Faiblesses, Opportunités, Menaces)
  - Traduire les formulaires d'ajout/édition d'éléments SWOT
  - Implémenter les traductions des messages de validation SWOT
  - _Requirements: 7.2, 5.1, 5.2, 5.3_

- [x] 8.3 Traduire les exports PPTX SWOT


  - Modifier `cdk/src/domains/business-plan/services/swot-pptx.service.ts`
  - Implémenter la récupération de la langue utilisateur pour les exports
  - Traduire les titres et contenus des slides SWOT
  - Tester les exports PPTX dans les deux langues
  - _Requirements: 7.7_

- [x] 9. Traduire les domaines CVP et Solution Matrix (Semaine 5)





  - Remplacer tous les textes dans les pages CVP
  - Traduire l'interface Solution Matrix
  - Implémenter les traductions des narratives
  - Traduire les exports PPTX des domaines CVP et Matrix
  - _Requirements: 7.3, 7.4, 7.7_

- [x] 9.1 Traduire les pages CVP complètes


  - Modifier `frontend/src/routes/dashboard/cvp/` pour utiliser les traductions
  - Remplacer tous les textes dans les formulaires CVP
  - Traduire les sections de working backwards et post-it
  - Implémenter les traductions des validations CVP
  - _Requirements: 7.3, 5.1, 5.2, 5.3_

- [x] 9.2 Traduire l'interface Solution Matrix


  - Modifier `frontend/src/routes/dashboard/solution-matrix/` pour utiliser les traductions
  - Remplacer les textes dans les grilles et formulaires de matrice
  - Traduire les éléments de solution et leurs descriptions
  - Implémenter les traductions des actions de matrice
  - _Requirements: 7.4, 5.1, 5.2_

- [x] 9.3 Traduire les services de narratives


  - Modifier les services de génération de narratives pour supporter les langues
  - Implémenter la traduction des prompts et templates de narratives
  - Traduire les titres et métadonnées des narratives générées
  - Tester la génération de narratives dans les deux langues
  - _Requirements: 7.3, 7.4_

- [x] 10. Traduire les domaines Portfolio (Semaine 6)





  - Remplacer tous les textes dans Customer References
  - Traduire l'interface Packaged Offerings
  - Implémenter les traductions APN Designations
  - Traduire tous les formulaires complexes du portfolio
  - _Requirements: 7.5, 7.6, 5.1, 5.2, 5.3_

- [x] 10.1 Traduire Customer References


  - Modifier `frontend/src/routes/dashboard/customer-references/` pour utiliser les traductions
  - Remplacer tous les textes dans les listes et formulaires de références
  - Traduire les champs spécifiques aux références clients
  - Implémenter les traductions des validations et messages
  - _Requirements: 7.5, 5.1, 5.2, 5.3_

- [x] 10.2 Traduire Packaged Offerings


  - Modifier `frontend/src/routes/dashboard/packaged-offerings/` pour utiliser les traductions
  - Remplacer les textes dans les interfaces d'offres packagées
  - Traduire les formulaires de création et édition d'offres
  - Implémenter les traductions des statuts et catégories d'offres
  - _Requirements: 7.5, 5.1, 5.2_

- [x] 10.3 Traduire APN Designations


  - Modifier `frontend/src/routes/dashboard/apn-designations/` pour utiliser les traductions
  - Remplacer tous les textes liés aux désignations APN
  - Traduire les formulaires et validations de désignations
  - Implémenter les traductions des certifications et statuts
  - _Requirements: 7.6, 5.1, 5.2_

## Phase 4: Validation et Optimisation (Semaine 7)

- [x] 11. Effectuer les tests complets multilingues




  - Créer les tests E2E dans les deux langues
  - Valider les performances avec les traductions
  - Tester l'accessibilité multilingue
  - Valider tous les exports et fonctionnalités
  - _Requirements: 8.4, 8.5, 8.6, 15.1, 15.2_

- [x] 11.1 Créer les tests E2E multilingues


  - Implémenter les tests dans `frontend/src/tests/e2e/i18n.test.ts`
  - Créer les tests de changement de langue dans toute l'application
  - Tester la navigation complète dans les deux langues
  - Valider que tous les textes sont traduits dans chaque page
  - Tester les formulaires et validations dans les deux langues
  - _Requirements: 8.4, 12.1_

- [x] 11.2 Valider les performances avec traductions


  - Mesurer les temps de chargement avec le système i18n
  - Tester les performances de changement de langue
  - Valider que l'impact performance reste sous 10%
  - Optimiser le chargement des traductions si nécessaire
  - _Requirements: 15.1, 15.2, 15.3_

- [x] 11.3 Tester l'accessibilité multilingue


  - Valider les aria-labels traduits avec les lecteurs d'écran
  - Tester la navigation au clavier dans les deux langues
  - Vérifier les contrastes et lisibilité des textes traduits
  - Valider les formulaires accessibles dans les deux langues
  - _Requirements: 3.7, 8.5_

- [x] 12. Optimiser le système de traduction





  - Implémenter le lazy loading des traductions par domaine
  - Optimiser la mise en cache côté client
  - Configurer la compression des fichiers de traduction
  - Optimiser les bundles pour réduire la taille
  - _Requirements: 15.3, 15.4, 15.5, 15.6, 15.7_

- [x] 12.1 Implémenter le lazy loading par domaine


  - Séparer les fichiers de traduction par domaine métier
  - Créer la fonction `loadDomainTranslations()` pour le chargement à la demande
  - Implémenter le chargement automatique des traductions nécessaires
  - Tester le lazy loading dans différents scénarios d'usage
  - _Requirements: 15.7_

- [x] 12.2 Optimiser la mise en cache et compression


  - Implémenter la classe `TranslationCache` pour le cache côté client
  - Configurer la compression gzip des fichiers JSON de traduction
  - Optimiser la persistance des traductions dans localStorage
  - Implémenter l'invalidation intelligente du cache
  - _Requirements: 15.3, 15.4, 15.5_

- [x] 13. Créer la documentation complète





  - Rédiger le guide du développeur pour les traductions
  - Créer le guide du traducteur avec les contextes
  - Documenter tous les outils et scripts créés
  - Créer les exemples d'usage et bonnes pratiques
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_

- [x] 13.1 Rédiger le guide du développeur


  - Créer `frontend/docs/i18n-developer-guide.md` avec les instructions complètes
  - Documenter comment ajouter de nouvelles traductions
  - Expliquer les conventions de nommage des clés
  - Documenter l'utilisation des outils d'audit et validation
  - Inclure les exemples de code pour les cas courants
  - _Requirements: 9.1, 9.2, 9.3_

- [x] 13.2 Créer le guide du traducteur


  - Créer `frontend/docs/i18n-translator-guide.md` avec les contextes
  - Documenter la structure des fichiers de traduction
  - Expliquer les métadonnées et contextes de chaque clé
  - Inclure les guidelines de traduction par domaine métier
  - Documenter la gestion des pluriels et interpolations
  - _Requirements: 9.4, 9.5, 13.1, 13.2, 13.3_

- [x] 13.3 Documenter les outils et scripts


  - Créer `frontend/docs/i18n-tools.md` avec la documentation des outils
  - Documenter l'usage de chaque script (audit, validate, generate)
  - Inclure les exemples de commandes et options
  - Documenter l'intégration CI/CD et les hooks
  - _Requirements: 9.3, 9.6_

- [x] 14. Validation finale et déploiement




  - Exécuter tous les tests et validations finales
  - Corriger les derniers problèmes identifiés
  - Valider le fonctionnement en production
  - Créer le plan de rollback si nécessaire
  - _Requirements: 8.1, 8.2, 8.3, 8.7_

- [x] 14.1 Validation finale complète


  - Exécuter la suite complète de tests unitaires, d'intégration et E2E
  - Valider qu'aucun texte codé en dur ne subsiste dans l'application
  - Tester tous les scénarios utilisateur dans les deux langues
  - Valider les performances et l'accessibilité
  - Corriger tous les problèmes identifiés
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.7_