# Dashboard Métriques

## Vue d'ensemble

Le nouveau dashboard présente les métriques de l'application organisées en 4 sections principales avec des cards indépendantes utilisant le composant Stat de DaisyUI.

## Structure

### Organisation en Grille
- **4 lignes thématiques** avec 3 colonnes chacune
- **Cards indépendantes** pour une meilleure lisibilité
- **Hauteur uniforme** pour la cohérence visuelle
- **Responsive design** qui s'adapte aux écrans mobiles

### Sections

#### 1. Portfolio (Ligne 1)
- **Références Clients** - Gestion des témoignages et références
- **Offres Packagées** - Administration des offres et configurations
- **Désignations APN** - Contrôle des certifications AWS

#### 2. Planification (Ligne 2)
- **Business Plans** - Création et gestion des plans d'affaires
- **Matrice de Solutions** - Analyses stratégiques des solutions
- **Roadmaps** - Planification des feuilles de route

#### 3. Analyse (Ligne 3)
- **CVP** - Développement des propositions de valeur client
- **Analyses Working Backwards** - Méthode de planification inversée Amazon

#### 4. Narratives (Ligne 4)
- **Narratives** - Génération automatisée de narratives
- **Narratives BP** - Narratives spécifiques aux Business Plans
- **Narratives CVP** - Narratives dédiées aux propositions de valeur

## Composants

### MetricCard
Composant réutilisable pour afficher les métriques avec :
- **Icône et titre** dans l'en-tête
- **Description courte** du domaine
- **Métriques multiples** avec valeurs et descriptions
- **Bouton d'accès** vers la page dédiée
- **État de chargement** avec spinner

### Store de Métriques
- **dashboardMetrics** : Store Svelte centralisé
- **dashboardActions** : Actions pour charger les données
- **Chargement asynchrone** avec états de loading
- **Données simulées** en attendant les vraies API

## Utilisation

### Ajout d'une Nouvelle Métrique
1. Ajouter le type dans `DashboardMetrics`
2. Initialiser dans le store
3. Créer l'action de chargement
4. Configurer la card dans la page

### Personnalisation des Cards
```typescript
{
  title: "Titre de la Card",
  description: "Description courte",
  icon: "nom-icone-bootstrap", 
  href: "/dashboard/route",
  stats: [
    { 
      label: "Total", 
      value: 42, 
      color: "primary",
      desc: "description optionnelle" 
    }
  ],
  loading: false
}
```

## Icônes Utilisées

- **people** : Références clients
- **box** : Offres packagées  
- **award** : Désignations APN
- **briefcase** : Business plans
- **grid** : Matrice de solutions
- **map** : Roadmaps
- **target** : CVP
- **arrow-counterclockwise** : Working backwards
- **file-text** : Narratives générales
- **file-earmark-text** : Narratives BP
- **file-earmark-check** : Narratives CVP

## Performance

### Chargement Optimisé
- **Chargement parallèle** des métriques par section
- **États de loading** individuels par card
- **Délais échelonnés** pour éviter la surcharge

### Responsive Design
- **Mobile** : 1 colonne
- **Tablette** : 2 colonnes  
- **Desktop** : 3 colonnes
- **Hauteur uniforme** maintenue sur tous les écrans

## Migration

### Depuis l'Ancien Dashboard
1. **Préservation** des fonctionnalités existantes
2. **Amélioration** de l'organisation visuelle
3. **Ajout** des nouvelles métriques
4. **Maintien** de la compatibilité des routes

### Prochaines Étapes
1. **Intégration** avec les vraies API
2. **Ajout** de graphiques dans les cards
3. **Filtres** par période temporelle
4. **Export** des métriques