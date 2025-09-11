# Intégration du Contexte Entreprise dans les Narratives

## Vue d'ensemble

Cette documentation décrit l'intégration du profil d'entreprise dans la génération de narratives via Amazon Bedrock. Le système enrichit automatiquement les prompts avec les informations de l'entreprise de l'utilisateur pour générer des narratives personnalisés et contextualisés.

## Architecture

### Flux de Données

1. **Récupération du Contexte** : Le service `SourceDataService` récupère automatiquement les données d'entreprise depuis DynamoDB
2. **Enrichissement des Prompts** : Les générateurs spécialisés intègrent le contexte entreprise dans les prompts Bedrock
3. **Génération Personnalisée** : Bedrock génère des narratives adaptés au secteur et à la taille de l'entreprise

### Composants Modifiés

#### Backend (CDK)

- **Types** : `narrative.types.ts` - Ajout de `EnterpriseContext`
- **Service de Données** : `source-data.service.ts` - Récupération automatique du contexte entreprise
- **Générateurs** : Tous les générateurs intègrent maintenant le contexte entreprise
- **Contrôleur** : `narrative.controller.ts` - Support du contexte entreprise dans les requêtes

#### Frontend

- **Types** : `shared-types.ts` - Extension de `GenerateNarrativeRequest`
- **Service** : `narrative.service.ts` - Récupération automatique du contexte entreprise

## Utilisation

### Génération Automatique

Le contexte entreprise est automatiquement récupéré et intégré :

```typescript
// Le contexte entreprise est ajouté automatiquement
const response = await narrativeService.generateNarrative({
  businessPlanId: 'bp-001',
  userId: 'user-123',
  modelId: 'claude-3-sonnet'
});
```

### Contexte Explicite

Il est possible de fournir un contexte entreprise spécifique :

```typescript
const response = await narrativeService.generateNarrative({
  businessPlanId: 'bp-001',
  userId: 'user-123',
  enterpriseContext: {
    name: 'TechCorp Solutions',
    sector: 'Technologies de l\'information',
    size: 'PME',
    description: 'Spécialiste des solutions cloud',
    employeeCount: 150
  }
});
```

## Structure du Contexte Entreprise

```typescript
interface EnterpriseContext {
  name: string;                 // Nom de l'entreprise (obligatoire)
  sector?: string;             // Secteur d'activité
  size?: string;               // Taille (TPE, PME, ETI, Grande Entreprise)
  description?: string;        // Description de l'entreprise
  strategy?: string;           // Stratégie d'entreprise
  revenue?: string;            // Chiffre d'affaires
  employeeCount?: number;      // Nombre d'employés
  website?: string;            // Site web
  headquarters?: string;       // Siège social
}
```

## Intégration dans les Prompts

### Intégration dans le Contexte

Le contexte entreprise est intégré directement dans le contexte de base du prompt :

```
CONTEXTE:
- Role: Alliance Lead AWS
- Audience: Executifs partenaire + Leadership AWS
- Periode: Decembre 2023 - Aout 2027
- Focus: Cloud Migration (maturite 3/5)
- Entreprise partenaire: TechCorp Solutions (Technologies de l'information) - PME
- Profil entreprise: Spécialiste des solutions cloud
- Stratégie entreprise: Devenir leader des solutions cloud pour PME en France
- Taille équipe: 150 employés

INSTRUCTIONS CONTEXTE ENTREPRISE:
- OBLIGATOIRE: Mentionner "TechCorp Solutions" au moins une fois dans le narrative
- Utiliser "TechCorp Solutions" comme nom de l'entreprise partenaire
- Adapter les exemples au secteur "Technologies de l'information"
- Tenir compte de la taille "PME" dans les recommandations
- Aligner avec la stratégie: "Devenir leader des solutions cloud pour PME"
```

### Instructions Spécialisées

Les générateurs ajoutent des instructions spécifiques selon le type de narrative :

- **Business Plan** : Adaptation des recommandations selon la taille et le secteur
- **CVP** : Personnalisation des exemples GTM selon l'industrie
- **Solution Matrix** : Contextualisation des solutions selon l'entreprise

## Gestion des Erreurs

### Entreprise Non Configurée

Si aucune entreprise n'est configurée :
- La génération continue sans contexte entreprise
- Un log informatif est généré
- Le narrative reste générique

### Erreur de Récupération

En cas d'erreur lors de la récupération du contexte :
- L'erreur est loggée mais n'interrompt pas la génération
- Le système continue avec un contexte vide
- La robustesse est préservée

## Logs et Monitoring

### Logs de Contexte

```
🏢 Contexte entreprise récupéré automatiquement: TechCorp Solutions (Technologies de l'information)
🏢 Utilisation du contexte entreprise fourni: Override Corp (Finance)
ℹ️ Aucun contexte entreprise disponible - génération sans personnalisation
```

### Métriques Recommandées

- Taux de génération avec contexte entreprise
- Répartition par secteur d'activité
- Taille moyenne des entreprises utilisant le système

## Tests

### Tests Unitaires

- `enterprise-integration.test.ts` : Tests d'intégration du contexte entreprise
- Vérification de l'inclusion du contexte dans les prompts
- Tests de fallback en cas d'absence de contexte

### Tests E2E

Les tests existants dans `frontend/src/test/e2e/` valident l'intégration complète :
- `enterprise-integration.e2e.test.ts`
- `enterprise-workflow.e2e.test.ts`

## Migration et Compatibilité

### Rétrocompatibilité

- Les narratives existants continuent de fonctionner
- L'absence de contexte entreprise n'interrompt pas la génération
- Migration transparente pour les utilisateurs existants

### Nouvelles Installations

- Le système encourage la configuration d'entreprise
- Les guards d'entreprise redirigent vers la configuration si nécessaire
- Expérience optimisée dès la première utilisation

## Bonnes Pratiques

### Développement

1. **Toujours tester** avec et sans contexte entreprise
2. **Logger les informations** de contexte pour le debugging
3. **Gérer gracieusement** les erreurs de récupération
4. **Valider les données** d'entreprise avant utilisation

### Utilisation

1. **Configurer l'entreprise** avant la première génération
2. **Vérifier la cohérence** des informations d'entreprise
3. **Mettre à jour régulièrement** les données d'entreprise
4. **Utiliser des secteurs standardisés** pour une meilleure personnalisation

## Évolutions Futures

### Améliorations Prévues

- **Personnalisation avancée** selon l'industrie
- **Templates spécialisés** par secteur d'activité
- **Métriques de performance** par type d'entreprise
- **Suggestions intelligentes** basées sur le profil d'entreprise

### Extensibilité

L'architecture modulaire permet facilement :
- L'ajout de nouveaux champs au contexte entreprise
- La création de générateurs spécialisés par industrie
- L'intégration de sources de données externes
- La personnalisation avancée des prompts