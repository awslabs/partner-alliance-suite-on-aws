# Support des Inference Profiles Bedrock

## Vue d'ensemble

Certains modèles Bedrock (notamment Claude 4) nécessitent des **inference profiles** pour fonctionner. Ces profiles sont créés automatiquement par AWS et permettent de router les requêtes vers les modèles appropriés dans différentes régions.

## Solution implémentée

Notre solution utilise un **mapping automatique** simple et efficace :

### Modèles supportés avec inference profiles

| Modèle | Inference Profile |
|--------|-------------------|
| `anthropic.claude-sonnet-4-20250514-v1:0` | `us.anthropic.claude-sonnet-4-20250514-v1:0` |
| `anthropic.claude-opus-4-20250514-v1:0` | `us.anthropic.claude-opus-4-20250514-v1:0` |
| `anthropic.claude-opus-4-1-20250805-v1:0` | `us.anthropic.claude-opus-4-1-20250805-v1:0` |

### Comment ça fonctionne

1. **Détection automatique** : Le service Bedrock détecte si un modèle nécessite un inference profile
2. **Mapping direct** : Utilisation du mapping configuré dans `getInferenceProfileMapping()`
3. **Utilisation transparente** : L'application utilise automatiquement le bon profile sans intervention

### Code principal

La logique est centralisée dans `BedrockService.resolveModelId()` :

```typescript
private async resolveModelId(modelId: string): Promise<string> {
  const modelToProfileMapping = this.getInferenceProfileMapping();
  
  if (modelToProfileMapping[modelId]) {
    const profileId = modelToProfileMapping[modelId];
    console.log(`✅ Utilisation du profile système: ${profileId}`);
    return profileId;
  }
  
  return modelId; // Modèles standards
}
```

## Ajouter un nouveau modèle

Pour ajouter le support d'un nouveau modèle nécessitant un inference profile :

1. Identifier l'inference profile système AWS pour ce modèle
2. Ajouter le mapping dans `getInferenceProfileMapping()`
3. Recompiler et déployer

## Avantages de cette solution

- ✅ **Simple** : Pas de complexité inutile
- ✅ **Maintenable** : Facile à étendre pour de nouveaux modèles  
- ✅ **Robuste** : Gestion d'erreur claire
- ✅ **Performante** : Pas d'appels API supplémentaires
- ✅ **Utilise l'infrastructure AWS** : Pas besoin de créer nos propres profiles

## Permissions requises

Les permissions suivantes sont configurées dans `api-stack.ts` :

```typescript
'bedrock:InvokeModel',
'bedrock:InvokeModelWithResponseStream', 
'bedrock:ListFoundationModels',
'bedrock:GetInferenceProfile',
'bedrock:ListInferenceProfiles'
```

## Logs et debugging

Les logs montrent clairement quand un inference profile est utilisé :

```
🔍 DEBUG - Modèle anthropic.claude-sonnet-4-20250514-v1:0 nécessite un inference profile
✅ Utilisation du profile système: us.anthropic.claude-sonnet-4-20250514-v1:0
```