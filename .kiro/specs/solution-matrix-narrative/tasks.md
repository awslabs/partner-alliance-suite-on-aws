# Plan d'Implémentation

## Backend

- [x] 1. Créer la table DynamoDB pour les narratives
  - Définir le schéma de la table avec les attributs nécessaires (id, version, solutionMatrixId, cvpId, content, etc.)
  - Configurer les clés primaires (id) et de tri (version)
  - Créer des index secondaires pour rechercher par solutionMatrixId et cvpId
  - _Requirements: 1.1, 1.2, 1.3_

- [x] 2. Configurer l'intégration avec Amazon Bedrock



  - Mettre en place les permissions IAM nécessaires
  - Configurer le client Bedrock dans le backend
  - _Requirements: 2.1_


- [x] 3. Créer le fichier de configuration des règles de narration





  - Définir la structure JSON des règles de narration
  - Implémenter le chargement du fichier de configuration
  - _Requirements: 2.6_

- [x] 4. Implémenter le service de génération de narratives

  - [x] 4.1 Créer la fonction de récupération des données de la source et de la roadmap


    - Récupérer les informations de la matrice de solutions ou du CVP (nom, description)
    - Récupérer les données du tableau de la source
    - Récupérer la roadmap associée
    - _Requirements: 2.2, 2.3, 2.4_
  
  - [x] 4.2 Implémenter la validation des données requises


    - Vérifier que la source (matrice de solutions ou CVP) et la roadmap sont complètes
    - Retourner une erreur appropriée si les données sont incomplètes
    - _Requirements: 2.8_
  
  - [x] 4.3 Développer la fonction de construction du prompt



    - Formater les données de la source (matrice de solutions ou CVP) et de la roadmap
    - Intégrer les règles de narration dans le prompt
    - _Requirements: 2.2, 2.3, 2.4, 2.7_
  
  - [x] 4.4 Implémenter l'appel à Amazon Bedrock


    - Envoyer le prompt à Bedrock
    - Gérer les erreurs et les limites de requêtes
    - _Requirements: 2.1_
  
  - [x] 4.5 Traiter la réponse de Bedrock





    - Formater la réponse en Markdown
    - Vérifier la taille du contenu généré
    - _Requirements: 2.5, 1.4_

- [x] 5. Implémenter les endpoints API pour les narratives


  - [x] 5.1 Créer l'endpoint GET /api/narratives/solution-matrix/{solutionMatrixId}


    - Récupérer toutes les versions de narrative pour une matrice de solutions
    - _Requirements: 1.2, 1.3_
  
  - [x] 5.2 Créer l'endpoint GET /api/narratives/cvp/{cvpId}








    - Récupérer toutes les versions de narrative pour un CVP
    - _Requirements: 1.2, 1.3_
  
  - [x] 5.3 Créer l'endpoint GET /api/narratives/{id}/{version}





    - Récupérer une version spécifique d'un narrative
    - _Requirements: 1.2_
  
  - [x] 5.4 Créer l'endpoint POST /api/narratives/generate





    - Déclencher la génération d'un nouveau narrative (pour matrice de solutions ou CVP)
    - Stocker le narrative généré dans DynamoDB
    - _Requirements: 1.1, 1.2, 1.3, 2.1_
  
  - [x] 5.5 Créer l'endpoint PUT /api/narratives/{id}




    - Mettre à jour un narrative existant
    - Créer une nouvelle version dans DynamoDB
    - _Requirements: 1.5_
  
  - [x] 5.6 Créer l'endpoint DELETE /api/narratives/{id}





    - Supprimer toutes les versions d'un narrative
    - _Requirements: 3.9_

## Frontend

- [x] 6. Créer les types et interfaces pour les narratives





  - Définir les interfaces TypeScript pour les narratives
  - Définir les types pour les requêtes et réponses API
  - _Requirements: 1.1, 1.2, 1.3_

- [x] 7. Implémenter le service frontend pour les narratives




  - [x] 7.1 Créer la classe NarrativeService


    - Implémenter les méthodes pour appeler les endpoints API
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.7, 3.8, 3.9_
  
  - [x] 7.2 Implémenter le service d'export DOCX


    - Intégrer la bibliothèque docx.js
    - Convertir le contenu Markdown en DOCX
    - _Requirements: 3.10, 3.11_

- [x] 8. Développer les composants UI pour les narratives






  - [x] 8.1 Créer le composant de bloc narrative centralisé








    - Développer un composant unique et réutilisable avec les propriétés sourceType, sourceId, sourceName
    - Implémenter la logique de détection du type de source (solution-matrix ou cvp)
    - Configurer les callbacks pour les événements (génération, modification, suppression)
    - Intégrer le composant dans les pages de détails des matrices de solutions et des CVPs
    - Ajouter le bouton "Générer" avec logique adaptée au type de source
    - _Requirements: 3.1, 3.2, 4.1_
  
  - [x] 8.2 Développer l'affichage du narrative en mode one-pager





    - Implémenter le rendu Markdown
    - Appliquer les styles cohérents
    - _Requirements: 3.3, 4.2_
  
  - [x] 8.3 Implémenter le sélecteur de versions





    - Créer la boîte de sélection pour naviguer entre les versions
    - _Requirements: 3.4_
  
  - [x] 8.4 Ajouter les boutons d'action





    - Implémenter le bouton "Modifier"
    - Implémenter le bouton "Supprimer"
    - Implémenter le bouton "Télécharger DOCX"
    - _Requirements: 3.5, 3.8, 3.10_

- [x] 9. Créer la page d'édition de narrative










  - Développer l'interface d'édition avec éditeur Markdown
  - Implémenter l'aperçu en temps réel
  - Ajouter les boutons de sauvegarde et d'annulation
  - Maintenir la cohérence visuelle avec le reste de l'application
  - _Requirements: 3.6, 3.7, 4.3_

## Tests

- [x] 10. Implémenter les tests unitaires





  - [x] 10.1 Tester les services backend


    - Tests du service de génération
    - Tests du service de stockage
    - _Requirements: 1.1, 1.2, 1.3, 1.5, 2.1_
  
  - [x] 10.2 Tester les composants frontend


    - Tests de rendu des composants
    - Tests des interactions utilisateur
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_
  
  - [x] 10.3 Tester les utilitaires


    - Tests de conversion Markdown/DOCX
    - _Requirements: 3.10, 3.11_

- [x] 11. Implémenter les tests d'intégration



  - Tester les flux complets (génération, stockage, récupération)
  - Tester l'intégration avec Amazon Bedrock
  - Tester la persistance avec DynamoDB
  - _Requirements: 1.1, 1.2, 1.3, 2.1_