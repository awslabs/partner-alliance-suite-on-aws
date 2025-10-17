# TODO Coverage - bedrock.service.ts

## État Actuel
- **Coverage** : 45.23% (204/451 lignes)
- **Tests existants** : bedrock.service.comprehensive.test.ts (tous passent)

## Méthodes NON Testées

### 1. getAvailableModelsFromAWS() - PRIORITÉ HAUTE
**Lignes** : ~95-220
**Coverage actuel** : 0%

**Tests à ajouter** :
- [ ] Récupération réussie des modèles depuis AWS
- [ ] Gestion du cas où `response.modelSummaries` est undefined
- [ ] Filtrage des modèles non-texte (image, video, embedding)
- [ ] Mapping correct des modèles Anthropic Claude (3, 3.5, 4)
- [ ] Mapping correct des modèles Amazon Titan
- [ ] Mapping correct des modèles Amazon Nova
- [ ] Mapping correct des modèles Meta Llama
- [ ] Mapping correct des modèles Mistral
- [ ] Mapping correct des modèles Cohere
- [ ] Mapping des modèles avec provider inconnu
- [ ] Déduplication des modèles avec même nom de base
- [ ] Skip des modèles sans modelId
- [ ] Skip des modèles sans modelName
- [ ] Gestion des erreurs AWS API
- [ ] Fallback vers availableModels si aucun modèle supporté

**Estimation** : 15 tests, 2-3 heures

### 2. deduplicateModels() - PRIORITÉ MOYENNE
**Lignes** : ~225-245
**Coverage actuel** : 0%

**Tests à ajouter** :
- [ ] Garde les modèles uniques inchangés
- [ ] Sélectionne le meilleur modèle parmi les doublons
- [ ] Groupe correctement les modèles par clé de base

**Estimation** : 3 tests, 30 minutes

### 3. getBaseModelKey() - PRIORITÉ MOYENNE
**Lignes** : ~250-265
**Coverage actuel** : 0%

**Tests à ajouter** :
- [ ] Supprime les suffixes de contexte (:24k, :300k, etc.)
- [ ] Supprime le suffixe :mm (multimodal)
- [ ] Génère une clé basée sur le nom du modèle

**Estimation** : 3 tests, 30 minutes

### 4. selectBestModel() - PRIORITÉ MOYENNE
**Lignes** : ~270-280
**Coverage actuel** : 0%

**Tests à ajouter** :
- [ ] Sélectionne le modèle avec le score le plus élevé
- [ ] Trie correctement par score décroissant

**Estimation** : 2 tests, 20 minutes

### 5. getModelScore() - PRIORITÉ MOYENNE
**Lignes** : ~285-300
**Coverage actuel** : 0%

**Tests à ajouter** :
- [ ] Score 1000 pour :1000k
- [ ] Score 300 pour :300k
- [ ] Score 128 pour :128k
- [ ] Score 24 pour :24k
- [ ] Score 20 pour :20k
- [ ] Score 8 pour :8k
- [ ] Score 1 pour version par défaut

**Estimation** : 7 tests, 30 minutes

### 6. isNonTextModel() - PRIORITÉ HAUTE
**Lignes** : ~305-320
**Coverage actuel** : 0%

**Tests à ajouter** :
- [ ] Identifie les modèles image (stable-diffusion, titan-image, etc.)
- [ ] Identifie les modèles video
- [ ] Identifie les modèles embedding (titan-embed, cohere-embed)
- [ ] Retourne false pour les modèles texte

**Estimation** : 4 tests, 30 minutes

## Total Estimé
- **Tests à ajouter** : ~34 tests
- **Temps estimé** : 4-5 heures
- **Coverage attendu** : 45.23% → 85%+

## Approche d'Implémentation

### Étape 1 : Mock de BedrockClient
```typescript
import { BedrockClient, ListFoundationModelsCommand } from '@aws-sdk/client-bedrock';
import { mockClient } from 'aws-sdk-client-mock';

const bedrockClientMock = mockClient(BedrockClient);

beforeEach(() => {
  bedrockClientMock.reset();
  // Remplacer le client dans le service
  (service as any).bedrockClient = bedrockClientMock as any;
});
```

### Étape 2 : Tests de getAvailableModelsFromAWS
Ajouter un nouveau describe block dans le fichier existant

### Étape 3 : Validation
Après chaque ajout, vérifier que :
- Les tests passent
- Le coverage augmente
- Aucun test existant n'est cassé

## Prochaine Action
Implémenter les tests pour `getAvailableModelsFromAWS()` en premier car c'est la méthode avec le plus d'impact sur le coverage.
