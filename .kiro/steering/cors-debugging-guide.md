---
inclusion: manual
---

# Guide de Debug CORS Frontend ↔ Backend

## Problèmes CORS Récurrents et Solutions

Ce guide documente les étapes systématiques pour diagnostiquer et résoudre les problèmes CORS entre le frontend SvelteKit et l'API Gateway AWS.

## 🔍 Checklist de Debug CORS (Par Ordre de Priorité)

### 1. ✅ Vérification des URLs (Cause #1 - 80% des cas)

**Problème le plus fréquent** : Erreur dans les URLs utilisées côté frontend.

#### Actions à effectuer :
```bash
# 1. Vérifier la structure exacte de l'API Gateway
cd cdk
node -e "
const fs = require('fs');
const content = fs.readFileSync('lib/api-stack.ts', 'utf8');
const resources = content.match(/addResource\('([^']+)'\)/g);
console.log('🏗️ Ressources API Gateway:');
resources.forEach(r => console.log('  -', r));
"
```

#### Erreurs typiques :
- ❌ `/business-plan/` au lieu de `/business-plans/` (avec 's')
- ❌ `/customer-reference/` au lieu de `/customer-references/`
- ❌ `/packaged-offering/` au lieu de `/packaged-offerings/`
- ❌ Ordre incorrect des paramètres dans l'URL

#### Test rapide :
```bash
# Tester OPTIONS sur l'URL suspectée
curl -X OPTIONS \
  -H "Origin: http://localhost:5173" \
  -H "Access-Control-Request-Method: POST" \
  "https://[API-URL]/[ENDPOINT-SUSPECT]"

# Si 403 "Missing Authentication Token" → URL incorrecte
# Si 204 avec headers CORS → URL correcte
```

### 2. ✅ Test de Structure API (Diagnostic par Dichotomie)

Créer un script de test pour identifier les patterns :

```javascript
// test-cors-structure.js
const https = require('https');
const API_BASE_URL = 'https://[YOUR-API-ID].execute-api.us-east-1.amazonaws.com/prod';

const endpoints = [
  '/customer-references',
  '/packaged-offerings', 
  '/business-plans',
  '/cvp',
  '/swot',
  '/narratives'
];

async function testCorsStructure() {
  for (const endpoint of endpoints) {
    const result = await testOptions(endpoint);
    console.log(`${result.hasValidCors ? '✅' : '❌'} ${endpoint} (${result.status})`);
  }
}

function testOptions(path) {
  return new Promise((resolve) => {
    const req = https.request(`${API_BASE_URL}${path}`, {
      method: 'OPTIONS',
      headers: {
        'Origin': 'http://localhost:5173',
        'Access-Control-Request-Method': 'POST'
      }
    }, (res) => {
      resolve({
        status: res.statusCode,
        hasValidCors: !!res.headers['access-control-allow-origin']
      });
    });
    req.on('error', () => resolve({ status: 'ERROR', hasValidCors: false }));
    req.end();
  });
}

testCorsStructure();
```

### 3. ✅ Vérification Configuration API Gateway

#### Vérifier defaultCorsPreflightOptions :
```typescript
// Dans cdk/lib/api-stack.ts
defaultCorsPreflightOptions: {
  allowOrigins: ['http://localhost:5173', 'https://localhost:5173'],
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
  allowCredentials: false
}
```

#### Vérifier corsMethodOptions vs corsFileExportOptions :
```bash
# Rechercher les utilisations dans api-stack.ts
cd cdk
grep -n "corsMethodOptions\|corsFileExportOptions" lib/api-stack.ts
```

### 4. ✅ Vérification des Intégrations Lambda

#### Pattern correct pour les intégrations :
```typescript
// ✅ CORRECT
const integration = new apigateway.LambdaIntegration(lambdaFunction, {
  proxy: true, // OBLIGATOIRE pour CORS
});

resource.addMethod('POST', integration, {
  authorizer: cognitoAuthorizer,
  authorizationType: apigateway.AuthorizationType.COGNITO,
  ...corsMethodOptions, // ou corsFileExportOptions pour les exports
});
```

#### Erreurs fréquentes :
- ❌ `proxy: false` ou manquant
- ❌ Oubli de `...corsMethodOptions`
- ❌ Mauvais type d'options CORS (method vs fileExport)

### 5. ✅ Vérification des Handlers Lambda

#### Headers CORS requis dans les réponses Lambda :
```typescript
// ✅ CORRECT - Headers CORS dans toutes les réponses
return {
  statusCode: 200,
  headers: {
    'Access-Control-Allow-Origin': 'http://localhost:5173',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(data)
};
```

#### Test des handlers :
```bash
# Tester directement la Lambda
cd cdk
aws lambda invoke \
  --function-name [FUNCTION-NAME] \
  --payload '{"httpMethod":"POST","headers":{},"body":"{}"}' \
  --profile dev \
  response.json

cat response.json | jq '.headers'
```

## 🚨 Patterns d'Erreurs Typiques

### Pattern 1: OPTIONS 403 "Missing Authentication Token"
```
❌ Symptôme: OPTIONS retourne 403 au lieu de 204
💡 Cause: URL incorrecte (endpoint n'existe pas)
🔧 Solution: Vérifier l'URL exacte dans api-stack.ts
```

### Pattern 2: OPTIONS 204 mais POST/GET sans headers CORS
```
❌ Symptôme: Preflight OK mais requête principale sans CORS
💡 Cause: Handler Lambda ne retourne pas les headers CORS
🔧 Solution: Ajouter headers CORS dans la réponse Lambda
```

### Pattern 3: Tous les endpoints d'un domaine cassés
```
❌ Symptôme: Tous les /business-plan/* retournent 403
💡 Cause: Erreur dans le nom de la ressource racine
🔧 Solution: Vérifier addResource() dans api-stack.ts
```

### Pattern 4: Export de fichiers sans CORS
```
❌ Symptôme: Endpoints d'export (PPTX, PDF) sans CORS
💡 Cause: Utilisation de corsMethodOptions au lieu de corsFileExportOptions
🔧 Solution: Utiliser corsFileExportOptions pour les exports
```

## 🛠️ Scripts de Debug Utiles

### Script de Test CORS Complet
```bash
# Créer test-cors-debug.js
cat > test-cors-debug.js << 'EOF'
const https = require('https');
const API_BASE_URL = process.env.API_URL || 'https://[API-ID].execute-api.us-east-1.amazonaws.com/prod';

const ENDPOINTS = [
  { path: '/customer-references', method: 'GET' },
  { path: '/business-plans', method: 'GET' },
  { path: '/business-plans/test-id/swot-export/pptx', method: 'POST' },
  { path: '/cvp/test-id/working-backwards-export/pptx', method: 'POST' },
  { path: '/swot/business-plan/test-id/export/powerpoint', method: 'GET' }
];

async function debugCors() {
  console.log('🔍 Debug CORS Complet\n');
  
  for (const endpoint of ENDPOINTS) {
    console.log(`📋 Test ${endpoint.path}`);
    
    // Test OPTIONS
    const optionsResult = await testOptions(endpoint.path);
    console.log(`  OPTIONS: ${optionsResult.hasValidCors ? '✅' : '❌'} (${optionsResult.status})`);
    
    // Test méthode principale
    const methodResult = await testMethod(endpoint.path, endpoint.method);
    console.log(`  ${endpoint.method}: ${methodResult.status === 401 ? '✅' : '❌'} (${methodResult.status})`);
    console.log('');
  }
}

// Fonctions de test...
EOF

node test-cors-debug.js
```

### Script de Vérification API Gateway
```bash
# Vérifier la configuration déployée
aws apigateway get-rest-apis --profile dev --query 'items[?name==`AWS Partner Alliance Suite API`]'

# Lister les ressources
aws apigateway get-resources \
  --rest-api-id [API-ID] \
  --profile dev \
  --query 'items[].{Path:path,Methods:resourceMethods}'
```

## 📋 Checklist de Résolution (Ordre d'Exécution)

### Phase 1: Diagnostic Rapide (5 min)
- [ ] Tester OPTIONS sur l'endpoint problématique
- [ ] Vérifier l'URL exacte dans api-stack.ts
- [ ] Comparer avec un endpoint qui fonctionne

### Phase 2: Analyse Structurelle (10 min)
- [ ] Tester la hiérarchie des ressources (root → sous-ressources)
- [ ] Vérifier les patterns de nommage (singulier vs pluriel)
- [ ] Contrôler la configuration CORS globale

### Phase 3: Debug Approfondi (15 min)
- [ ] Vérifier les intégrations Lambda (proxy: true)
- [ ] Contrôler les options CORS par méthode
- [ ] Tester les handlers Lambda directement

### Phase 4: Validation (5 min)
- [ ] Redéployer si nécessaire (`npm run deploy`)
- [ ] Tester end-to-end depuis le frontend
- [ ] Vérifier les logs CloudWatch

## 🎯 Bonnes Pratiques de Prévention

### Développement
- **Toujours tester OPTIONS** avant d'implémenter une nouvelle route
- **Utiliser des noms cohérents** entre frontend et backend
- **Documenter les URLs** dans les services frontend

### Configuration
- **Centraliser les options CORS** (corsMethodOptions, corsFileExportOptions)
- **Utiliser proxy: true** pour toutes les intégrations Lambda
- **Inclure tous les headers nécessaires** dans allowHeaders

### Tests
- **Créer des tests CORS** pour chaque nouveau endpoint
- **Automatiser la vérification** des URLs dans les services
- **Monitorer les erreurs CORS** en production

## 📚 Ressources de Référence

### Documentation AWS
- [API Gateway CORS](https://docs.aws.amazon.com/apigateway/latest/developerguide/how-to-cors.html)
- [Lambda Proxy Integration](https://docs.aws.amazon.com/apigateway/latest/developerguide/set-up-lambda-proxy-integrations.html)

### Outils de Debug
- Browser DevTools → Network → Headers
- `curl` avec options CORS
- AWS CLI pour tester les Lambdas directement

### Commandes Utiles
```bash
# Test CORS rapide
curl -X OPTIONS -H "Origin: http://localhost:5173" [URL]

# Logs API Gateway
aws logs tail /aws/apigateway/[API-ID] --profile dev --since 5m

# Logs Lambda
aws logs tail /aws/lambda/[FUNCTION-NAME] --profile dev --since 5m
```

---

**Note** : Ce guide est basé sur l'expérience réelle de debug du problème SWOT export où l'erreur était une URL incorrecte (`/business-plan/` vs `/business-plans/`). La majorité des problèmes CORS sont dus à des erreurs d'URL ou de configuration basiques, pas à des problèmes complexes de sécurité.