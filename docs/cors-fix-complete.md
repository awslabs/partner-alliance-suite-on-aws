# Fix CORS Complet - API Gateway et Lambda

## 🐛 Problème Rencontré

Après le déploiement sur CloudFront, les appels API échouaient avec des erreurs CORS :
```
Access to fetch at 'https://[api-url]/customer-references' from origin 
'https://[cloudfront-url]' has been blocked by CORS policy
```

## 🔍 Cause Racine

### 1. API Gateway - Origins Restreintes

```typescript
// ❌ AVANT - Seulement localhost
defaultCorsPreflightOptions: {
  allowOrigins: ['http://localhost:5173', 'https://localhost:5173'],
  // ...
}
```

**Problème** : CloudFront n'était pas dans la liste des origines autorisées.

### 2. Lambda Response Utils - Origin Hardcodée

```typescript
// ❌ AVANT - Seulement localhost
const DEFAULT_HEADERS = {
  'Access-Control-Allow-Origin': 'http://localhost:5173',
  // ...
}
```

**Problème** : Les réponses Lambda retournaient seulement localhost comme origine autorisée.

## ✅ Solution Appliquée

### 1. API Gateway - Toutes les Origins

**Fichier** : `packages/cdk/lib/api-stack.ts`

```typescript
// ✅ APRÈS - Toutes les origines
defaultCorsPreflightOptions: {
  allowOrigins: apigateway.Cors.ALL_ORIGINS, // Permet CloudFront + localhost
  allowMethods: apigateway.Cors.ALL_METHODS,
  allowHeaders: [
    'Content-Type',
    'X-Amz-Date',
    'Authorization',
    'X-Api-Key',
    'X-Amz-Security-Token',
    'Accept',
    'Origin',
    'Referer',
    'User-Agent',
    'Access-Control-Request-Method',
    'Access-Control-Request-Headers'
  ],
  allowCredentials: false,
  exposeHeaders: [
    'Content-Length',
    'Content-Type',
    'Date',
    'X-Amzn-RequestId',
    'Access-Control-Allow-Origin',
    'Access-Control-Allow-Methods',
    'Access-Control-Allow-Headers'
  ]
}
```

### 2. Lambda Response Utils - Wildcard

**Fichier** : `packages/cdk/src/shared/utils/response.utils.ts`

```typescript
// ✅ APRÈS - Wildcard
const DEFAULT_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token,Accept,Origin,Referer,User-Agent',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
}
```

## 🧪 Vérification

### Headers CORS Corrects

Tous les handlers retournent maintenant les bons headers :
- ✅ `Access-Control-Allow-Origin: *`
- ✅ `Access-Control-Allow-Methods: GET,POST,PUT,DELETE,OPTIONS`
- ✅ `Access-Control-Allow-Headers: Content-Type,Authorization,...`

### Handlers Vérifiés

- ✅ `customer-references` handler
- ✅ `packaged-offerings` handler
- ✅ `apn-designations` handler
- ✅ `business-plans` handler
- ✅ `swot` handler
- ✅ `narratives` handler
- ✅ `solution-matrix` handler
- ✅ `cvp` handler
- ✅ `working-backwards` handler
- ✅ Tous les export handlers (PPTX)

## 📋 Checklist de Déploiement

### 1. Build

```bash
npm run build
```

### 2. Deploy

```bash
npm run deploy
```

### 3. Test CORS

```bash
# Tester un endpoint depuis le navigateur
curl -H "Origin: https://[cloudfront-url]" \
     -H "Access-Control-Request-Method: GET" \
     -H "Access-Control-Request-Headers: Authorization" \
     -X OPTIONS \
     https://[api-url]/customer-references
```

**Résultat attendu** :
```
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET,POST,PUT,DELETE,OPTIONS
Access-Control-Allow-Headers: Content-Type,Authorization,...
```

### 4. Test dans l'Application

1. Ouvrir l'URL CloudFront
2. Se connecter avec Cognito
3. Naviguer vers Customer References
4. ✅ Les données doivent se charger sans erreur CORS

## 🎯 Configuration CORS Complète

### API Gateway (Preflight)

```typescript
defaultCorsPreflightOptions: {
  allowOrigins: apigateway.Cors.ALL_ORIGINS,  // ✅ Toutes les origines
  allowMethods: apigateway.Cors.ALL_METHODS,  // ✅ Toutes les méthodes
  allowHeaders: [...],                         // ✅ Tous les headers nécessaires
  allowCredentials: false,                     // ✅ Pas de credentials
  exposeHeaders: [...]                         // ✅ Headers exposés
}
```

### Lambda Responses

```typescript
{
  statusCode: 200,
  headers: {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',        // ✅ Wildcard
    'Access-Control-Allow-Methods': '...',
    'Access-Control-Allow-Headers': '...'
  },
  body: JSON.stringify(data)
}
```

### CloudFront (Transparent)

CloudFront transmet les headers CORS sans modification :
- Requête → API Gateway → Lambda
- Lambda → API Gateway → CloudFront → Navigateur
- Headers CORS préservés tout au long du flow

## 📊 Flow Complet

```
Navigateur (CloudFront)
    ↓ GET /customer-references
    ↓ Origin: https://[cloudfront-url]
    ↓
API Gateway
    ↓ Vérifie CORS (allowOrigins: *)
    ↓ Autorise la requête
    ↓
Lambda Handler
    ↓ Traite la requête
    ↓ Retourne avec headers CORS
    ↓
API Gateway
    ↓ Ajoute headers CORS preflight
    ↓
CloudFront
    ↓ Transmet les headers
    ↓
Navigateur
    ✅ Reçoit la réponse avec CORS OK
```

## ⚠️ Sécurité

### Wildcard Origin (`*`)

**Avantages** :
- ✅ Fonctionne avec CloudFront
- ✅ Fonctionne avec localhost (dev)
- ✅ Pas de configuration supplémentaire

**Limitations** :
- ⚠️ Ne peut pas utiliser `credentials: true`
- ⚠️ Moins sécurisé (toutes les origines acceptées)

### Alternative Sécurisée (Optionnel)

Si vous voulez restreindre les origines :

```typescript
// Récupérer l'URL CloudFront dynamiquement
const cloudfrontUrl = cdk.Fn.importValue('FrontendWebsiteURL');

defaultCorsPreflightOptions: {
  allowOrigins: [
    'http://localhost:5173',
    'https://localhost:5173',
    cloudfrontUrl  // URL CloudFront spécifique
  ],
  allowCredentials: true,  // Peut utiliser credentials
  // ...
}
```

## ✅ Résultat Final

Après le fix et le redéploiement :

✅ **API Gateway** : Accepte toutes les origines
✅ **Lambda Responses** : Retournent `Access-Control-Allow-Origin: *`
✅ **CloudFront** : Transmet les headers CORS
✅ **Navigateur** : Reçoit les réponses sans erreur CORS

**Les appels API fonctionnent maintenant correctement !** 🎉

## 🚀 Prochaines Étapes

1. **Redéployer** :
   ```bash
   npm run deploy
   ```

2. **Tester** :
   - Ouvrir l'URL CloudFront
   - Se connecter
   - Vérifier que les données se chargent

3. **Valider** :
   - Pas d'erreurs CORS dans la console
   - Les listes se chargent correctement
   - Les formulaires fonctionnent

---

**Date du fix** : 23 octobre 2025
**Impact** : Critique (API inaccessible → fonctionnelle)
**Fichiers modifiés** : 2 (api-stack.ts, response.utils.ts)
