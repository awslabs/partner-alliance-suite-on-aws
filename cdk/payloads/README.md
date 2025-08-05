# Test Payloads

Ce répertoire contient les payloads de test pour l'API des narratives.

## Fichiers de test

### Génération
- `test-generate-payload.json` - Payload pour générer un nouveau narrative
- `simple-test.json` - Test simple de génération

### Récupération
- `test-get-narratives-payload.json` - Payload pour récupérer les narratives d'une matrice
- `test-latest-payload.json` - Payload pour récupérer la dernière version

### Modification
- `test-update-payload.json` - Payload pour mettre à jour un narrative

### Suppression
- `test-delete-payload.json` - Payload pour supprimer un narrative
- `test-delete-all.json` - Payload pour supprimer tous les narratives

### Autres
- `test-payload.json` - Payload de test générique
- `test-payload-complete.json` - Payload de test complet
- `response.json` - Exemple de réponse API

## Utilisation

Ces fichiers peuvent être utilisés avec des outils comme curl, Postman, ou des scripts de test pour tester l'API des narratives.

Exemple :
```bash
curl -X POST https://your-api-gateway-url/narratives/generate \
  -H "Content-Type: application/json" \
  -d @payloads/test-generate-payload.json
```