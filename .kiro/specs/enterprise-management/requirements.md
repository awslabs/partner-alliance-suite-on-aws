# Document d'Exigences - Entreprise

## Introduction

La fonctionnalité "Entreprise" vise à introduire un nouveau domaine central dans l'application : l'Entreprise. Cette fonctionnalité permettra à l'utilisateur de configurer et gérer les informations détaillées de son entreprise qui seront utilisées comme référence dans l'ensemble des autres fonctionnalités de l'application (Business Plans, CVP, Solution Matrix, etc.). Le système inclura une intégration avec des services d'IA générative pour pré-peupler automatiquement les champs d'information d'entreprise basés sur le nom de l'entreprise, facilitant ainsi la configuration initiale et améliorant l'expérience utilisateur. Il s'agit d'une configuration unique par système - une seule entreprise peut être configurée.

## Exigences

### Exigence 1 : Configuration de l'Entreprise

**Récit Utilisateur :** En tant qu'utilisateur, je veux configurer les informations de mon entreprise depuis le menu principal, afin d'avoir un profil d'entreprise centralisé qui sera utilisé dans toutes mes analyses et documents.

#### Critères d'Acceptation

1. QUAND l'utilisateur accède au menu principal ALORS le système DOIT afficher une option "Mon Entreprise"
2. QUAND l'utilisateur clique sur "Mon Entreprise" ALORS le système DOIT afficher la page de configuration de l'entreprise
3. QUAND aucune entreprise n'est configurée ALORS le système DOIT afficher un formulaire de création avec le message "Configurez votre entreprise"
4. QUAND une entreprise est déjà configurée ALORS le système DOIT afficher la page de détails avec possibilité de modification
5. QUAND l'utilisateur configure son entreprise ALORS le système DOIT demander au minimum le nom de l'entreprise
6. QUAND l'entreprise est configurée ALORS le système DOIT la stocker avec un identifiant unique, un nom, et les métadonnées de création
7. QUAND l'utilisateur modifie son entreprise ALORS le système DOIT permettre la modification de tous les champs éditables
8. QUAND l'utilisateur tente de "supprimer" son entreprise ALORS le système DOIT proposer de "réinitialiser" les informations plutôt que de supprimer

### Exigence 2 : Modèle de Données Entreprise

**Récit Utilisateur :** En tant qu'utilisateur, je veux saisir des informations complètes sur mon entreprise, afin d'avoir un profil détaillé qui pourra être utilisé dans toutes mes analyses et documents.

#### Critères d'Acceptation

1. QUAND l'utilisateur configure son entreprise ALORS le système DOIT proposer les champs suivants : nom (obligatoire), secteur d'activité, taille de l'entreprise, chiffre d'affaires, nombre d'employés, siège social, site web, description
2. QUAND l'utilisateur saisit le secteur d'activité ALORS le système DOIT proposer une liste de secteurs prédéfinis avec possibilité de saisie libre
3. QUAND l'utilisateur saisit la taille de l'entreprise ALORS le système DOIT proposer des catégories standard (TPE, PME, ETI, Grande Entreprise)
4. QUAND l'utilisateur saisit le chiffre d'affaires ALORS le système DOIT permettre la saisie numérique avec devise
5. QUAND l'utilisateur saisit le nombre d'employés ALORS le système DOIT permettre la saisie numérique ou par tranches
6. QUAND l'utilisateur saisit le siège social ALORS le système DOIT permettre la saisie d'une adresse complète
7. QUAND l'utilisateur saisit le site web ALORS le système DOIT valider le format URL
8. QUAND l'utilisateur saisit la description ALORS le système DOIT permettre un texte libre de longueur raisonnable
9. QUAND les données sont sauvegardées ALORS le système DOIT valider la cohérence des informations saisies

### Exigence 3 : Pré-peuplement par IA Générative

**Récit Utilisateur :** En tant qu'utilisateur, je veux que le système pré-peuple automatiquement les champs d'information de mon entreprise basés sur son nom, afin de gagner du temps et d'obtenir des informations précises sans recherche manuelle.

#### Critères d'Acceptation

1. QUAND l'utilisateur saisit le nom de son entreprise ALORS le système DOIT proposer un bouton "Pré-peupler avec l'IA"
2. QUAND l'utilisateur clique sur "Pré-peupler avec l'IA" ALORS le système DOIT appeler un service d'IA générative avec le nom de l'entreprise
3. QUAND le service d'IA répond ALORS le système DOIT pré-remplir les champs disponibles (secteur, taille estimée, description, site web si trouvé)
4. QUAND les champs sont pré-remplis ALORS l'utilisateur DOIT pouvoir modifier ou corriger toutes les informations proposées
5. QUAND le service d'IA ne trouve pas d'informations ALORS le système DOIT afficher un message informatif et permettre la saisie manuelle
6. QUAND le service d'IA échoue ALORS le système DOIT afficher un message d'erreur et permettre la saisie manuelle sans bloquer l'utilisateur
7. QUAND l'IA pré-peuple les champs ALORS le système DOIT indiquer visuellement quels champs ont été pré-remplis automatiquement
8. QUAND l'utilisateur utilise le pré-peuplement ALORS le système DOIT permettre de relancer l'opération si les résultats ne sont pas satisfaisants
9. QUAND l'IA génère une description ALORS elle DOIT être factuelle, concise et professionnelle
10. QUAND l'IA suggère un secteur ALORS il DOIT correspondre à la liste des secteurs prédéfinis ou être ajouté comme suggestion

### Exigence 4 : Page de Configuration de l'Entreprise

**Récit Utilisateur :** En tant qu'utilisateur, je veux accéder facilement à la configuration de mon entreprise, afin de visualiser et modifier ses informations quand nécessaire.

#### Critères d'Acceptation

1. QUAND l'utilisateur accède à "Mon Entreprise" ALORS le système DOIT afficher soit le formulaire de configuration (si vide) soit la page de détails (si configurée)
2. QUAND aucune entreprise n'est configurée ALORS le système DOIT afficher un état vide avec un message d'accueil et le formulaire de configuration
3. QUAND une entreprise est configurée ALORS le système DOIT afficher ses informations dans une mise en page claire et professionnelle
4. QUAND l'utilisateur visualise les détails ALORS le système DOIT proposer une action "Modifier" bien visible
5. QUAND l'utilisateur clique sur "Modifier" ALORS le système DOIT basculer en mode édition avec tous les champs modifiables
6. QUAND l'utilisateur est en mode édition ALORS le système DOIT proposer les actions "Sauvegarder" et "Annuler"
7. QUAND l'utilisateur sauvegarde ALORS le système DOIT revenir en mode visualisation avec les nouvelles données
8. QUAND l'utilisateur annule ALORS le système DOIT revenir en mode visualisation sans sauvegarder les modifications
9. QUAND la page est affichée ALORS le système DOIT inclure un breadcrumb approprié

### Exigence 5 : Formulaire de Configuration/Modification

**Récit Utilisateur :** En tant qu'utilisateur, je veux un formulaire intuitif pour configurer ou modifier les informations de mon entreprise, afin de saisir efficacement toutes les données nécessaires.

#### Critères d'Acceptation

1. QUAND l'utilisateur accède au formulaire ALORS le système DOIT présenter tous les champs dans un ordre logique et groupé
2. QUAND l'utilisateur saisit dans le champ nom ALORS le système DOIT activer le bouton de pré-peuplement IA
3. QUAND l'utilisateur utilise le pré-peuplement ALORS le système DOIT afficher un indicateur de chargement pendant le traitement
4. QUAND les champs sont pré-remplis ALORS le système DOIT les marquer visuellement comme "suggérés par l'IA"
5. QUAND l'utilisateur modifie un champ pré-rempli ALORS le système DOIT retirer l'indicateur "suggéré par l'IA"
6. QUAND l'utilisateur soumet le formulaire ALORS le système DOIT valider tous les champs obligatoires
7. QUAND la validation échoue ALORS le système DOIT afficher les erreurs près des champs concernés
8. QUAND la sauvegarde réussit ALORS le système DOIT rester sur la même page en mode visualisation
9. QUAND l'utilisateur annule ALORS le système DOIT demander confirmation si des modifications ont été apportées
10. QUAND le formulaire est en mode modification ALORS le système DOIT pré-remplir tous les champs avec les valeurs existantes

### Exigence 6 : Page de Détails de l'Entreprise

**Récit Utilisateur :** En tant qu'utilisateur, je veux visualiser toutes les informations de mon entreprise sur une page dédiée, afin d'avoir une vue complète et organisée de ses données.

#### Critères d'Acceptation

1. QUAND l'utilisateur accède aux détails de son entreprise ALORS le système DOIT afficher toutes les informations dans une mise en page claire et professionnelle
2. QUAND les informations sont affichées ALORS le système DOIT grouper les champs par catégories logiques (informations générales, données financières, contact)
3. QUAND une information n'est pas renseignée ALORS le système DOIT afficher "Non renseigné" ou masquer le champ selon le contexte
4. QUAND l'utilisateur visualise la page ALORS le système DOIT proposer des actions : modifier, réinitialiser
5. QUAND l'utilisateur clique sur "Modifier" ALORS le système DOIT basculer en mode édition sur la même page
6. QUAND l'utilisateur clique sur "Réinitialiser" ALORS le système DOIT demander confirmation et vider tous les champs
7. QUAND le site web est renseigné ALORS le système DOIT l'afficher comme un lien cliquable
8. QUAND la page est affichée ALORS le système DOIT inclure un breadcrumb approprié
9. QUAND l'entreprise a été créée avec l'IA ALORS le système DOIT afficher un indicateur discret de cette origine

### Exigence 7 : Intégration avec les Autres Fonctionnalités

**Récit Utilisateur :** En tant qu'utilisateur, je veux que les informations de mon entreprise soient automatiquement utilisées dans toutes mes analyses et documents, et je veux être obligé de configurer mon entreprise si elle n'est pas renseignée, afin d'avoir une cohérence et un contexte approprié dans tous mes travaux.

#### Critères d'Acceptation

1. QUAND l'utilisateur tente de créer un Business Plan ET que l'entreprise n'est pas configurée ALORS le système DOIT le rediriger vers la configuration d'entreprise
2. QUAND l'utilisateur tente de créer un CVP ET que l'entreprise n'est pas configurée ALORS le système DOIT le rediriger vers la configuration d'entreprise
3. QUAND l'utilisateur tente de créer une Solution Matrix ET que l'entreprise n'est pas configurée ALORS le système DOIT le rediriger vers la configuration d'entreprise
4. QUAND l'entreprise est configurée ALORS le système DOIT utiliser ses informations dans les contextes appropriés (génération de narratives, exports, etc.)
5. QUAND l'utilisateur visualise un élément (Business Plan, CVP, etc.) ALORS le système DOIT afficher le nom de l'entreprise et permettre d'accéder à ses détails
6. QUAND l'utilisateur configure son entreprise depuis une redirection ALORS le système DOIT le ramener vers l'action qu'il tentait d'effectuer après sauvegarde
7. QUAND l'utilisateur tente de réinitialiser son entreprise ALORS le système DOIT demander confirmation de la réinitialisation
8. QUAND les informations d'entreprise sont utilisées dans les narratives ALORS elles DOIVENT enrichir le contexte de génération IA
9. QUAND l'utilisateur accède à une fonctionnalité nécessitant l'entreprise ALORS le système DOIT vérifier que l'entreprise est configurée avant de permettre l'accès

### Exigence 8 : Service d'IA pour Pré-peuplement

**Récit Utilisateur :** En tant qu'administrateur système, je veux un service backend robuste qui utilise l'IA générative pour récupérer des informations d'entreprise, afin de fournir des données précises et à jour à l'utilisateur.

#### Critères d'Acceptation

1. QUAND le service reçoit un nom d'entreprise ALORS il DOIT appeler un service d'IA générative (AWS Bedrock) avec un prompt structuré
2. QUAND l'IA générative répond ALORS le service DOIT parser la réponse et extraire les informations structurées
3. QUAND les informations sont extraites ALORS le service DOIT les valider et les formater selon le modèle de données
4. QUAND la validation échoue ALORS le service DOIT retourner une erreur explicite
5. QUAND l'IA ne trouve pas d'informations ALORS le service DOIT retourner une réponse indiquant l'absence de données
6. QUAND le service d'IA est indisponible ALORS le service DOIT gérer l'erreur gracieusement
7. QUAND le service traite une demande ALORS il DOIT logger les appels pour monitoring et debugging
8. QUAND le prompt est construit ALORS il DOIT demander des informations factuelles et récentes
9. QUAND la réponse est reçue ALORS le service DOIT s'assurer que les données sont cohérentes et professionnelles

### Exigence 9 : Stockage et Persistance

**Récit Utilisateur :** En tant qu'administrateur système, je veux que les données de l'entreprise soient stockées de manière fiable et performante, afin de garantir la disponibilité et l'intégrité des données.

#### Critères d'Acceptation

1. QUAND l'entreprise est configurée ALORS le système DOIT la stocker dans DynamoDB avec toutes ses métadonnées
2. QUAND l'entreprise est modifiée ALORS le système DOIT mettre à jour les données en préservant l'historique de modification
3. QUAND des données sont stockées ALORS le système DOIT maintenir l'intégrité référentielle avec les autres entités (Business Plans, CVP, etc.)
4. QUAND l'utilisateur sauvegarde des modifications ALORS le système DOIT confirmer la persistance des données
5. QUAND une erreur de stockage survient ALORS le système DOIT informer l'utilisateur et proposer de réessayer
6. QUAND l'entreprise est réinitialisée ALORS le système DOIT vider tous les champs mais conserver l'enregistrement
7. QUAND l'entreprise est utilisée dans d'autres fonctionnalités ALORS le système DOIT maintenir les références appropriées

### Exigence 10 : Validation et Sécurité

**Récit Utilisateur :** En tant qu'administrateur système, je veux que toutes les données d'entreprise soient validées et sécurisées, afin de maintenir la qualité et la confidentialité des informations.

#### Critères d'Acceptation

1. QUAND l'utilisateur saisit des données ALORS le système DOIT valider les formats (URL, email, numéros)
2. QUAND des données sont soumises ALORS le système DOIT nettoyer et échapper les entrées pour éviter les injections
3. QUAND l'IA génère du contenu ALORS le système DOIT valider que le contenu est approprié et professionnel
4. QUAND des erreurs de validation surviennent ALORS le système DOIT fournir des messages d'erreur clairs et utiles
5. QUAND l'utilisateur accède aux données ALORS le système DOIT vérifier les autorisations appropriées
6. QUAND des données sensibles sont stockées ALORS le système DOIT respecter les bonnes pratiques de sécurité
7. QUAND l'IA est appelée ALORS le système DOIT s'assurer que les données ne sont pas exposées de manière inappropriée

### Exigence 11 : Interface Utilisateur et Expérience

**Récit Utilisateur :** En tant qu'utilisateur, je veux une interface moderne et intuitive pour gérer les entreprises, afin de me concentrer sur le contenu plutôt que sur l'outil.

#### Critères d'Acceptation

1. QUAND l'utilisateur interagit avec l'interface ALORS le système DOIT utiliser le design system existant de l'application
2. QUAND l'utilisateur utilise le pré-peuplement IA ALORS le système DOIT fournir un feedback visuel clair (loading, succès, erreur)
3. QUAND les champs sont pré-remplis ALORS le système DOIT les distinguer visuellement des champs saisis manuellement
4. QUAND l'utilisateur navigue dans l'interface ALORS le système DOIT maintenir la cohérence visuelle avec le reste de l'application
5. QUAND l'utilisateur effectue des actions ALORS le système DOIT fournir un feedback approprié (confirmations, erreurs)
6. QUAND l'interface est affichée ALORS elle DOIT être responsive et fonctionnelle sur différentes tailles d'écran
7. QUAND l'utilisateur utilise des fonctionnalités avancées ALORS le système DOIT fournir des tooltips ou aide contextuelle
8. QUAND des erreurs surviennent ALORS le système DOIT les présenter de manière non-intrusive mais visible

### Exigence 12 : Scripts de Contenu de Démonstration

**Récit Utilisateur :** En tant que développeur, je veux des scripts de génération de contenu de démonstration pour l'entreprise, afin de faciliter les tests et les démonstrations de la fonctionnalité.

#### Critères d'Acceptation

1. QUAND les scripts de démo sont exécutés ALORS ils DOIVENT créer une entreprise d'exemple avec des données réalistes
2. QUAND les scripts de démo sont exécutés ALORS ils DOIVENT couvrir un cas d'usage représentatif avec secteur et taille d'entreprise
3. QUAND les scripts de démo sont exécutés ALORS ils DOIVENT associer l'entreprise aux Business Plans existants
4. QUAND les scripts de démo sont exécutés ALORS le contenu généré DOIT être cohérent et professionnel
5. QUAND les scripts de démo sont mis à jour ALORS ils DOIVENT être documentés dans le répertoire cdk/scripts
6. QUAND les scripts créent l'entreprise ALORS ils DOIVENT simuler un cas d'usage complet avec tous les champs renseignés