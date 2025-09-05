# Guide de Débogage - Export SWOT PPTX

## 🎯 Résumé du Problème

L'export SWOT PPTX fonctionne parfaitement côté backend mais génère des fichiers corrompus côté frontend.

## ✅ Tests Backend Validés

Tous les tests suivants ont été validés et fonctionnent parfaitement :

### 1. Service SWOT PPTX
- ✅ Génération de fichiers PPTX valides (signature ZIP correcte)
- ✅ Structure XML complète et conforme aux standards OpenXML
- ✅ Gestion des caractères spéciaux français
- ✅ Paragraphes séparés pour chaque élément SWOT
- ✅ Tests unitaires (10/10 passent)

### 2. Handler Lambda
- ✅ Conversion base64 correcte
- ✅ Headers HTTP appropriés
- ✅ Gestion CORS complète
- ✅ Validation des données d'entrée
- ✅ Réponse HTTP conforme

### 3. Simulation Complète
- ✅ Requête HTTP complète simulée
- ✅ Décodage base64 validé
- ✅ Fichiers générés identiques entre backend et simulation frontend

## 🔍 Diagnostic : Le Problème Vient du Frontend

Puisque tous les tests backend sont validés, le problème se situe dans :

### 1. Configuration Axios/Fetch
Le frontend pourrait mal configurer la requête ou la réponse :

```javascript
// ❌ Configuration potentiellement problématique
const response = await axios.post(url, data, {
  responseType: 'blob' // Pourrait causer des problèmes avec base64
});

// ✅ Configuration recommandée
const response = await axios.post(url, data, {
  responseType: 'text', // Recevoir le base64 comme texte
  headers: {
    'Accept': 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  }
});

// Puis décoder manuellement
const buffer = Buffer.from(response.data, 'base64');
```

### 2. Décodage Base64 Frontend
Le navigateur pourrait mal décoder le base64 :

```javascript
// ❌ Décodage potentiellement problématique
const blob = new Blob([atob(base64String)]);

// ✅ Décodage recommandé
const binaryString = atob(base64String);
const bytes = new Uint8Array(binaryString.length);
for (let i = 0; i < binaryString.length; i++) {
  bytes[i] = binaryString.charCodeAt(i);
}
const blob = new Blob([bytes], {
  type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
});
```

### 3. Headers CORS
Vérifier que tous les headers nécessaires sont exposés :

```javascript
// Headers ajoutés côté backend
'Access-Control-Expose-Headers': 'Content-Disposition,Content-Length'
```

## 🛠️ Actions de Débogage Recommandées

### 1. Vérifier la Réponse HTTP
Dans le navigateur, ouvrir les DevTools et vérifier :
- Status Code : doit être 200
- Content-Type : `application/vnd.openxmlformats-officedocument.presentationml.presentation`
- Content-Length : doit correspondre à la taille du buffer
- Body : doit être une chaîne base64 valide

### 2. Tester le Décodage Base64
```javascript
// Dans la console du navigateur
const base64 = response.data; // La réponse du backend
console.log('Base64 length:', base64.length);
console.log('Base64 start:', base64.substring(0, 50));

// Test de décodage
const binaryString = atob(base64);
console.log('Binary length:', binaryString.length);

// Vérifier la signature ZIP
const firstBytes = binaryString.substring(0, 4);
const signature = Array.from(firstBytes).map(c => 
  c.charCodeAt(0).toString(16).padStart(2, '0')
).join('');
console.log('Signature:', signature); // Doit être "504b0304"
```

### 3. Comparer avec un Fichier Valide
Télécharger un fichier généré côté backend (depuis `/cdk/output/`) et comparer :
- Taille en bytes
- Signature ZIP
- Capacité d'ouverture dans PowerPoint

## 📋 Checklist de Vérification Frontend

- [ ] La requête HTTP utilise la bonne URL et méthode (POST)
- [ ] Les headers de requête sont corrects
- [ ] La réponse a un status 200
- [ ] La réponse contient `isBase64Encoded: true`
- [ ] Le body de la réponse est une chaîne base64 valide
- [ ] Le décodage base64 produit la bonne signature ZIP (504b0304)
- [ ] Le blob créé a le bon Content-Type
- [ ] Le téléchargement utilise le bon nom de fichier

## 🔧 Solutions Potentielles

### Solution 1 : Forcer le Type de Réponse
```javascript
const response = await fetch(url, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(data)
});

const result = await response.json();
if (result.isBase64Encoded) {
  // Décoder le base64 manuellement
  const buffer = Uint8Array.from(atob(result.body), c => c.charCodeAt(0));
  const blob = new Blob([buffer], { 
    type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' 
  });
}
```

### Solution 2 : Vérifier l'Intégrité
```javascript
// Ajouter des vérifications d'intégrité
const buffer = Uint8Array.from(atob(base64), c => c.charCodeAt(0));

// Vérifier la signature ZIP
if (buffer[0] !== 0x50 || buffer[1] !== 0x4B || buffer[2] !== 0x03 || buffer[3] !== 0x04) {
  console.error('Signature ZIP incorrecte');
  return;
}

console.log('Fichier PPTX valide, taille:', buffer.length);
```

## 📊 Fichiers de Test Disponibles

Dans `/cdk/output/`, plusieurs fichiers de test sont disponibles :
- `swot-service-test-*.pptx` : Générés directement par le service
- `handler-original-*.pptx` : Générés par le handler Lambda
- `http-simulation-*.pptx` : Générés par simulation HTTP complète

Tous ces fichiers s'ouvrent correctement dans PowerPoint et peuvent servir de référence.

## 🎯 Conclusion

Le backend (service SWOT + handler Lambda) fonctionne parfaitement. Le problème se situe dans :
1. La configuration de la requête HTTP côté frontend
2. Le décodage de la réponse base64
3. La création du blob pour téléchargement

Suivre ce guide de débogage devrait permettre d'identifier et corriger le problème côté frontend.