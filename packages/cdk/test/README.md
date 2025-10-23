# Convention de Nommage des Tests

Ce document définit les conventions de nommage pour les fichiers de test dans le projet.

## Structure des Répertoires

```
test/
├── domains/           # Tests unitaires par domaine métier
│   ├── [domain]/
│   │   ├── handlers/  # Tests des handlers Lambda
│   │   ├── services/  # Tests des services métier
│   │   └── controllers/ # Tests des contrôleurs
├── integration/       # Tests d'intégration
└── utils/            # Utilitaires de test
```

## Convention de Nommage des Fichiers

### Format Standard
`[composant].[type].test.ts`

### Types de Tests

#### Tests Unitaires de Base
- **Format** : `[composant].test.ts`
- **Exemple** : `user-service.test.ts`
- **Usage** : Tests unitaires standards d'un composant

#### Tests Complets/Intégration
- **Format** : `[composant].comprehensive.test.ts`
- **Exemple** : `narrative-handler.comprehensive.test.ts`
- **Usage** : Tests complets avec mocks complexes et scénarios d'intégration

#### Tests Étendus
- **Format** : `[composant].extended.test.ts`
- **Exemple** : `solution-matrix-handler.extended.test.ts`
- **Usage** : Tests avec fonctionnalités étendues ou cas d'usage avancés

#### Tests Unitaires Spécifiques
- **Format** : `[composant].unit.test.ts`
- **Exemple** : `working-backwards-pptx.service.unit.test.ts`
- **Usage** : Tests unitaires purs sans dépendances externes

#### Tests Simplifiés
- **Format** : `[composant].simple.test.ts`
- **Exemple** : `narrative-handler.simple.test.ts`
- **Usage** : Tests simplifiés pour validation rapide

#### Tests Spécialisés
- **Format** : `[composant].[specialisation].test.ts`
- **Exemple** : `solution-matrix-handler.roadmap.test.ts`
- **Usage** : Tests focalisés sur une fonctionnalité spécifique

## Exemples par Domaine

### Narratives
```
narrative-handler.test.ts                    # Tests de base du handler
narrative-handler.comprehensive.test.ts     # Tests complets
narrative-handler.extended.test.ts          # Tests étendus
narrative-handler.simple.test.ts            # Tests simplifiés
narrative-handler.simple-comprehensive.test.ts # Tests simplifiés complets
```

### Services
```
bedrock.service.test.ts                      # Tests unitaires de base
bedrock.service.comprehensive.test.ts       # Tests complets avec intégration
narrative-generation.service.test.ts        # Tests du service de génération
```

### CVP (Customer Value Proposition)
```
cvp-handler.test.ts                          # Handler principal
working-backwards-handler.simple.test.ts    # Handler working backwards simplifié
working-backwards-pptx.service.unit.test.ts # Service PPTX unitaire
working-backwards-pptx.service.comprehensive.test.ts # Service PPTX complet
```

## Règles de Nommage

1. **Cohérence** : Utiliser toujours le même format pour le même type de test
2. **Clarté** : Le nom doit indiquer clairement le composant testé et le type de test
3. **Hiérarchie** : 
   - `.test.ts` = test de base
   - `.unit.test.ts` = test unitaire pur
   - `.comprehensive.test.ts` = test complet
   - `.extended.test.ts` = test étendu
   - `.simple.test.ts` = test simplifié
   - `.[feature].test.ts` = test spécialisé

## Migration des Anciens Noms

Les anciens formats ont été migrés selon cette table :

| Ancien Format | Nouveau Format | Raison |
|---------------|----------------|---------|
| `handler-simple.test.ts` | `[domain]-handler.simple.test.ts` | Clarification du domaine |
| `service-unit.test.ts` | `service.unit.test.ts` | Standardisation du séparateur |
| `handler-extended.test.ts` | `[domain]-handler.extended.test.ts` | Clarification du domaine |

## Bonnes Pratiques

1. **Préfixer par le domaine** pour les handlers : `narrative-handler.test.ts`
2. **Utiliser des noms descriptifs** : `working-backwards-pptx.service.test.ts`
3. **Grouper par type** dans les sous-répertoires appropriés
4. **Maintenir la cohérence** au sein d'un même domaine
5. **Documenter les tests spécialisés** avec des commentaires explicatifs

## Structure Recommandée pour Nouveaux Tests

```typescript
// [composant].[type].test.ts
describe('[Composant] - [Type de Test]', () => {
  describe('[Fonctionnalité]', () => {
    it('should [comportement attendu]', () => {
      // Test implementation
    });
  });
});
```

Cette convention assure une organisation claire et une maintenance facilitée des tests.