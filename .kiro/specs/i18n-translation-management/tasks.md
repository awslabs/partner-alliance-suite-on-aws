# Implementation Plan - Système de Gestion des Traductions i18n

- [x] 1. Créer la structure de base et les types TypeScript





  - Créer le répertoire `frontend/src/lib/i18n/scripts/` et ses sous-dossiers
  - Implémenter les interfaces TypeScript dans `types/translation-types.ts`
  - Définir les types pour TranslationFile, DomainTranslations, TranslationKey, etc.
  - _Requirements: 1, 2_

- [x] 1.1 Implémenter les utilitaires de base


  - Créer `utils/file-manager.ts` avec les méthodes de lecture/écriture sécurisées
  - Implémenter `utils/key-parser.ts` pour la manipulation des clés de traduction
  - Créer `utils/validation.ts` pour la validation JSON et UTF-8
  - Ajouter `utils/backup-manager.ts` pour la sauvegarde automatique
  - _Requirements: 1, 8_

- [x] 1.2 Créer les tests unitaires pour les utilitaires


  - Configurer l'environnement de test avec des fixtures
  - Écrire les tests pour file-manager avec fichiers temporaires
  - Tester key-parser avec différents formats de clés
  - Valider le système de backup et recovery
  - _Requirements: 1_

- [x] 2. Implémenter les scripts CLI de base





  - Créer `scripts/add-key.ts` pour ajouter des traductions
  - Implémenter `scripts/update-key.ts` pour modifier des traductions existantes
  - Développer `scripts/remove-key.ts` pour supprimer des clés
  - Ajouter `scripts/list-keys.ts` pour lister les clés par domaine
  - _Requirements: 1, 3_

- [x] 2.1 Configurer les commandes npm dans package.json


  - Ajouter les scripts `i18n:add`, `i18n:update`, `i18n:remove`, `i18n:list`
  - Configurer tsx pour l'exécution des scripts TypeScript
  - Tester chaque commande avec des données de test
  - _Requirements: 3_

- [x] 2.2 Implémenter la gestion d'erreurs et validation


  - Ajouter la validation des formats de clés dans tous les scripts
  - Implémenter la sauvegarde automatique avant chaque opération
  - Créer un système de rollback en cas d'erreur
  - Ajouter des messages d'erreur clairs et informatifs
  - _Requirements: 1, 8_

- [x] 3. Développer le système d'assemblage modulaire





  - Créer la structure de répertoires `locales/fr/`, `locales/en/`
  - Implémenter `locales/index.ts` avec la classe TranslationAssembler
  - Développer le système de cache en mémoire pour les performances
  - Créer le lazy loading des domaines de traduction
  - _Requirements: 2_

- [x] 3.1 Intégrer l'assemblage avec le système i18n existant


  - Modifier le système i18n pour utiliser l'assemblage automatique
  - Maintenir la compatibilité avec l'API existante ($_(), t(), etc.)
  - Tester que l'application fonctionne sans changement de code
  - Optimiser les performances de chargement des traductions
  - _Requirements: 2, 8_

- [x] 4. Créer le script de migration des données existantes





  - Analyser les fichiers `fr.json` et `en.json` existants
  - Implémenter `scripts/migrate-existing.ts` pour extraire les domaines
  - Créer automatiquement les fichiers modulaires par domaine
  - Valider que 100% des traductions sont préservées
  - Archiver les anciens fichiers monolithiques
  - _Requirements: 8_

- [x] 4.1 Tester la migration sur une copie des données


  - Créer une copie de sauvegarde des fichiers existants
  - Exécuter la migration sur les copies
  - Valider la cohérence des données migrées
  - Tester l'assemblage des modules migrés
  - Comparer avec les fichiers originaux pour vérifier l'intégrité
  - _Requirements: 8_

- [x] 5. Implémenter le rapport de couverture des traductions





  - Créer `scripts/coverage-report.ts` avec tableau domaines/langues
  - Implémenter les filtres par langue et par domaine
  - Calculer les pourcentages de completion par domaine
  - Identifier et lister les clés manquantes
  - Formater l'affichage en tableau lisible dans la console
  - _Requirements: 5_

- [x] 5.1 Ajouter la commande npm pour le rapport de couverture


  - Configurer `npm run i18n:coverage` avec options de filtrage
  - Tester les filtres `--lang=fr` et `--domain=customerReferences`
  - Valider l'affichage du rapport avec des données réelles
  - _Requirements: 5_

- [x] 6. Développer la détection des clés "MISSING"





  - Créer `scripts/find-missing.ts` pour scanner les fichiers source
  - Implémenter la recherche dans les fichiers .svelte, .ts, .js
  - Détecter les patterns `$_("key")` et `t("key")` avec clés inexistantes
  - Proposer la création automatique des clés manquantes
  - Lister les emplacements exacts (fichier:ligne) des clés manquantes
  - _Requirements: 4_

- [x] 6.1 Intégrer la création automatique des clés manquantes


  - Permettre la création interactive des traductions manquantes
  - Demander les traductions pour toutes les langues configurées
  - Valider et sauvegarder les nouvelles traductions
  - Mettre à jour le rapport de couverture après ajout
  - _Requirements: 4_

- [x] 7. Implémenter la détection des textes en dur





  - Créer `scripts/find-hardcoded.ts` pour scanner le code source
  - Détecter les chaînes de caractères utilisateur (ignorer console.log, etc.)
  - Filtrer les textes techniques vs textes utilisateur
  - Proposer la création de clés de traduction pour les textes détectés
  - Remplacer automatiquement le texte en dur par l'appel i18n
  - _Requirements: 7_

- [x] 7.1 Configurer les règles de détection intelligente


  - Créer une liste d'exclusions pour les textes techniques
  - Détecter le contexte d'utilisation (UI vs logs vs config)
  - Proposer des noms de clés cohérents basés sur le contexte
  - Valider que les remplacements ne cassent pas le code
  - _Requirements: 7_

- [x] 8. Développer la migration des clés françaises vers anglais





  - Analyser les clés existantes pour identifier celles en français
  - Créer un dictionnaire de conversion français → anglais
  - Implémenter `scripts/migrate-keys.ts` pour la conversion automatique
  - Mettre à jour toutes les références dans le code source
  - Valider que l'application fonctionne après conversion
  - _Requirements: 6_

- [x] 8.1 Tester la migration des clés sur un domaine pilote


  - Choisir un domaine test (ex: customerReferences)
  - Convertir les clés françaises en anglais
  - Mettre à jour le code correspondant
  - Tester l'affichage et la fonctionnalité
  - Valider la cohérence avec les autres domaines
  - _Requirements: 6_

- [x] 9. Créer la documentation et les guides d'utilisation





  - Rédiger un guide d'utilisation des commandes CLI
  - Documenter les conventions de nommage des clés
  - Créer des exemples d'utilisation pour chaque script
  - Ajouter la documentation des utilitaires pour les développeurs
  - _Requirements: 3_

- [x] 9.1 Intégrer la documentation dans les steering docs


  - Mettre à jour les steering docs existants avec les nouvelles commandes
  - Ajouter des exemples concrets d'utilisation
  - Documenter les workflows recommandés
  - Créer une checklist pour les nouveaux développeurs
  - _Requirements: 3_

- [x] 10. Tests d'intégration et validation finale





  - Tester le workflow complet : migration → utilisation → validation
  - Valider les performances avec un grand nombre de traductions
  - Tester la robustesse avec des données corrompues
  - Valider l'encodage UTF-8 avec des caractères spéciaux
  - Effectuer des tests de régression sur l'application complète
  - _Requirements: 1, 2, 8_

- [x] 10.1 Déploiement et formation de l'équipe


  - Migrer les données de production vers le nouveau système
  - Former l'équipe aux nouvelles commandes CLI
  - Mettre en place le monitoring des opérations de traduction
  - Créer un processus de maintenance et de backup régulier
  - _Requirements: 8_