# Flux de Navigation Business Plan

## Vue d'ensemble

Ce document décrit les différents flux de navigation disponibles dans l'interface Business Plan intégrée, permettant aux utilisateurs de naviguer facilement entre les onglets et les pages d'édition.

## Flux Principaux

### 1. Navigation entre Onglets

#### Flux Standard
1. **Accès au Business Plan** : L'utilisateur accède à `/dashboard/business-plan/{id}`
2. **Sélection d'Onglet** : Clic sur un onglet (SWOT, Matrix, Roadmap)
3. **Chargement des Données** : Chargement automatique des données associées
4. **Affichage du Contenu** : Présentation du contenu dans le wrapper approprié

#### États Possibles
- **Chargement** : Spinner avec estimation du temps
- **Données Disponibles** : Affichage du composant avec données
- **Aucune Donnée** : Interface d'invitation à la création
- **Erreur** : Message d'erreur avec options de récupération

### 2. Création d'Éléments

#### Flux de Création depuis Business Plan
```mermaid
graph TD
    A[Business Plan - Onglet Matrix] --> B[Clic 'Créer Matrix']
    B --> C[Navigation vers /dashboard/matrix/create]
    C --> D[Paramètres de contexte ajoutés]
    D --> E[Formulaire de création]
    E --> F[Sauvegarde]
    F --> G[Retour automatique vers Business Plan]
    G --> H[Onglet Matrix avec nouvelle donnée]
```

#### Paramètres de Contexte
- `returnTo=business-plan` : Indique le contexte de retour
- `businessPlanId={id}` : ID du Business Plan source
- `tab=matrix` : Onglet de destination au retour

#### URL Exemple
```
/dashboard/matrix/create?returnTo=business-plan&businessPlanId=bp-123&tab=matrix
```

### 3. Édition d'Éléments

#### Flux d'Édition depuis Business Plan
```mermaid
graph TD
    A[Business Plan - Matrix Affichée] --> B[Clic 'Modifier']
    B --> C[Navigation vers /dashboard/matrix/{id}/edit]
    C --> D[Paramètres de contexte ajoutés]
    D --> E[Formulaire d'édition pré-rempli]
    E --> F[Modifications]
    F --> G[Sauvegarde]
    G --> H[Retour automatique vers Business Plan]
    H --> I[Onglet Matrix avec données mises à jour]
```

#### URL Exemple
```
/dashboard/matrix/matrix-456/edit?returnTo=business-plan&businessPlanId=bp-123&tab=matrix
```

### 4. Gestion des Erreurs

#### Flux de Récupération d'Erreur
```mermaid
graph TD
    A[Erreur de Chargement] --> B{Type d'Erreur}
    B -->|Réseau| C[Bouton 'Réessayer']
    B -->|404 Not Found| D[Bouton 'Créer']
    B -->|403 Forbidden| E[Message Permissions]
    B -->|500 Server Error| F[Bouton 'Réessayer' + Support]
    
    C --> G[Nouvelle Tentative]
    D --> H[Navigation vers Création]
    F --> G
```

## Interactions Utilisateur

### Actions Disponibles par État

#### État : Données Chargées
- **Modifier** : Navigation vers page d'édition avec contexte
- **Rafraîchir** : Rechargement des données avec invalidation cache
- **Exporter** : (Si disponible) Export des données

#### État : Aucune Donnée
- **Créer** : Navigation vers page de création avec contexte
- **Rafraîchir** : Nouvelle vérification de l'existence de données

#### État : Erreur
- **Réessayer** : Nouvelle tentative de chargement
- **Créer** : (Si erreur 404) Navigation vers création
- **Fermer** : Masquage du message d'erreur

### Raccourcis Clavier

| Raccourci | Action |
|-----------|--------|
| `Tab` | Navigation entre onglets |
| `Enter` | Activation de l'élément focalisé |
| `Escape` | Fermeture des modales/erreurs |
| `Ctrl+R` | Rafraîchissement de l'onglet actuel |
| `Ctrl+N` | Création nouvel élément (si disponible) |

## Persistance de l'État

### URL et État des Onglets
- L'onglet actif est reflété dans l'URL : `/dashboard/business-plan/{id}?tab=matrix`
- Le rechargement de page restaure l'onglet actif
- L'historique du navigateur fonctionne correctement

### Cache et Performance
- **Cache Local** : Données mises en cache pour 5 minutes
- **Invalidation** : Cache invalidé après création/modification
- **Préchargement** : Onglets adjacents préchargés en arrière-plan

## Responsive Design

### Adaptation Mobile
- **Onglets** : Transformation en menu déroulant sur mobile
- **Actions** : Boutons adaptés aux écrans tactiles
- **Navigation** : Gestes de balayage supportés

### Adaptation Tablette
- **Onglets** : Affichage horizontal conservé
- **Contenu** : Adaptation de la largeur des composants
- **Actions** : Boutons optimisés pour le tactile

## Accessibilité

### Navigation Clavier
- Tous les éléments sont accessibles au clavier
- Ordre de tabulation logique
- Indicateurs visuels de focus

### Lecteurs d'Écran
- Labels ARIA appropriés
- Descriptions des états de chargement
- Annonces des changements d'état

### Contraste et Visibilité
- Respect des standards WCAG 2.1 AA
- Indicateurs visuels clairs pour les états
- Support du mode sombre

## Gestion des Erreurs Utilisateur

### Messages d'Erreur Contextuels

#### Erreur de Réseau
```
"Impossible de charger les données. Vérifiez votre connexion internet."
[Bouton: Réessayer]
```

#### Données Non Trouvées
```
"Aucune matrice trouvée pour ce Business Plan."
[Bouton: Créer une Matrice]
```

#### Erreur de Permissions
```
"Vous n'avez pas les permissions pour accéder à cette ressource."
[Lien: Contacter l'Administrateur]
```

#### Erreur Serveur
```
"Une erreur technique est survenue. Notre équipe a été notifiée."
[Bouton: Réessayer] [Lien: Contacter le Support]
```

### Récupération Automatique
- **Retry Automatique** : 3 tentatives avec délai croissant
- **Fallback** : Affichage de données en cache si disponibles
- **Notification** : Information utilisateur des tentatives de récupération

## Métriques et Analytics

### Métriques Collectées
- **Temps de Chargement** : Par onglet et par type de données
- **Taux d'Erreur** : Par type d'erreur et par onglet
- **Usage** : Fréquence d'utilisation des onglets
- **Performance** : Efficacité du cache et du préchargement

### Objectifs de Performance
- **Chargement Initial** : < 2 secondes
- **Changement d'Onglet** : < 500ms (avec cache)
- **Taux d'Erreur** : < 1%
- **Satisfaction Utilisateur** : > 95%

## Cas d'Usage Avancés

### Navigation Directe par URL
- Accès direct à un onglet : `/dashboard/business-plan/{id}?tab=roadmap`
- Partage d'URLs avec onglet spécifique
- Bookmarking d'états spécifiques

### Intégration avec d'Autres Modules
- Navigation depuis la liste des Business Plans
- Liens depuis les notifications
- Intégration avec la recherche globale

### Workflow Collaboratif
- Notifications de modifications par d'autres utilisateurs
- Synchronisation en temps réel (future)
- Gestion des conflits d'édition

## Dépannage Utilisateur

### Problèmes Courants

#### "L'onglet ne se charge pas"
1. Vérifier la connexion internet
2. Rafraîchir la page (Ctrl+F5)
3. Vider le cache du navigateur
4. Contacter le support si le problème persiste

#### "Les modifications ne s'affichent pas"
1. Attendre quelques secondes (synchronisation)
2. Rafraîchir l'onglet avec le bouton dédié
3. Recharger la page complète
4. Vérifier les permissions d'accès

#### "Navigation lente"
1. Vérifier la qualité de la connexion
2. Fermer les onglets inutiles du navigateur
3. Redémarrer le navigateur
4. Contacter le support pour optimisation

### Support Utilisateur
- **Documentation** : Guides d'utilisation intégrés
- **Tooltips** : Aide contextuelle sur les éléments
- **Chat Support** : Assistance en temps réel
- **Tickets** : Système de support pour problèmes complexes