# Vérification CleanupStack - Nettoyage Hebdomadaire

## ✅ Configuration Complète

### 1. Lambda Function

**Runtime** : Node.js 18.x
**Handler** : `cleanup-handler.handler`
**Timeout** : 5 minutes
**Memory** : 256 MB
**Retry** : 2 tentatives
**Logs** : Rétention 1 mois

**Variables d'environnement** :
- `BUCKET_NAME` : Nom du bucket frontend
- `KEEP_VERSIONS` : `1` (garder uniquement la dernière version)

### 2. Permissions IAM

**Actions S3 autorisées** :
```typescript
s3:ListBucket           // Lister les objets du bucket
s3:GetObject            // Lire les métadonnées des objets
s3:GetObjectVersion     // Lire les versions d'objets
s3:DeleteObject         // Supprimer les objets
s3:DeleteObjectVersion  // Supprimer les versions d'objets
```

**Ressources** :
- `arn:aws:s3:::${bucketName}` (bucket)
- `arn:aws:s3:::${bucketName}/*` (objets)

### 3. EventBridge Rule

**Type** : Scheduled (Cron)
**Fréquence** : Hebdomadaire
**Jour** : Dimanche
**Heure** : 2h00 UTC (3h en hiver, 4h en été en France)
**État** : Enabled

**Expression Cron** :
```
cron(0 2 ? * SUN *)
```

**Configuration Target** :
- Retry : 2 tentatives
- Max Event Age : 2 heures

### 4. Dead Letter Queue (DLQ)

**Type** : SQS Queue
**Nom** : `frontend-cleanup-dlq`
**Rétention** : 14 jours
**Encryption** : SQS Managed

**Utilité** : Capture les échecs de Lambda après toutes les tentatives

### 5. CloudWatch Alarms

#### Alarm 1 : Erreurs Lambda
**Nom** : `frontend-cleanup-errors`
**Métrique** : Erreurs Lambda
**Seuil** : ≥ 1 erreur
**Période** : 5 minutes
**Action** : Alarme déclenchée

#### Alarm 2 : Messages DLQ
**Nom** : `frontend-cleanup-dlq-messages`
**Métrique** : Messages dans la DLQ
**Seuil** : ≥ 1 message
**Période** : 5 minutes
**Action** : Alarme déclenchée

### 6. CloudWatch Logs

**Log Group** : `/aws/lambda/CleanupStack-CleanupFunction...`
**Rétention** : 30 jours
**Format** : JSON structuré

## 🔍 Vérifications à Faire

### Après Déploiement

#### 1. Vérifier la Lambda
```bash
aws lambda get-function \
  --function-name CleanupStack-CleanupFunction... \
  --profile dev \
  --query 'Configuration.[FunctionName,Runtime,Timeout,MemorySize,Environment]'
```

**Attendu** :
- Runtime: `nodejs18.x`
- Timeout: `300` (5 minutes)
- MemorySize: `256`
- Environment: `BUCKET_NAME`, `KEEP_VERSIONS`

#### 2. Vérifier les Permissions IAM
```bash
aws lambda get-policy \
  --function-name CleanupStack-CleanupFunction... \
  --profile dev
```

**Attendu** : Policy autorisant EventBridge à invoquer la Lambda

#### 3. Vérifier l'EventBridge Rule
```bash
aws events describe-rule \
  --name frontend-cleanup-weekly \
  --profile dev
```

**Attendu** :
```json
{
  "Name": "frontend-cleanup-weekly",
  "ScheduleExpression": "cron(0 2 ? * SUN *)",
  "State": "ENABLED",
  "Description": "Trigger weekly cleanup of old frontend versions (Sunday 2am UTC)"
}
```

#### 4. Vérifier les Targets
```bash
aws events list-targets-by-rule \
  --rule frontend-cleanup-weekly \
  --profile dev
```

**Attendu** : Lambda ARN comme target avec retry config

#### 5. Vérifier la DLQ
```bash
aws sqs get-queue-attributes \
  --queue-url $(aws cloudformation describe-stacks \
    --stack-name CleanupStack \
    --query "Stacks[0].Outputs[?OutputKey=='CleanupDLQUrl'].OutputValue" \
    --output text \
    --profile dev) \
  --attribute-names All \
  --profile dev
```

**Attendu** :
- MessageRetentionPeriod: `1209600` (14 jours)
- VisibilityTimeout: `30`

#### 6. Vérifier les Alarmes
```bash
aws cloudwatch describe-alarms \
  --alarm-names frontend-cleanup-errors frontend-cleanup-dlq-messages \
  --profile dev
```

**Attendu** : 2 alarmes configurées et actives

## 🧪 Tests

### Test 1 : Invocation Manuelle

```bash
# Invoquer la Lambda manuellement
aws lambda invoke \
  --function-name CleanupStack-CleanupFunction... \
  --profile dev \
  --log-type Tail \
  response.json

# Voir les logs
cat response.json | jq .

# Voir les logs CloudWatch
aws logs tail /aws/lambda/CleanupStack-CleanupFunction... \
  --follow \
  --profile dev
```

**Attendu** :
```json
{
  "statusCode": 200,
  "body": {
    "totalVersions": 0,
    "keptVersions": [],
    "deletedVersions": [],
    "deletedFiles": 0
  }
}
```

### Test 2 : Vérifier le Schedule

```bash
# Vérifier la prochaine exécution
aws events list-rules \
  --name-prefix frontend-cleanup \
  --profile dev
```

**Calcul** : Prochain dimanche à 2h UTC

### Test 3 : Simuler un Échec

```bash
# Modifier temporairement BUCKET_NAME pour forcer une erreur
aws lambda update-function-configuration \
  --function-name CleanupStack-CleanupFunction... \
  --environment Variables={BUCKET_NAME=invalid-bucket,KEEP_VERSIONS=1} \
  --profile dev

# Invoquer
aws lambda invoke \
  --function-name CleanupStack-CleanupFunction... \
  --profile dev \
  response.json

# Vérifier la DLQ (après 2 retries)
aws sqs receive-message \
  --queue-url $(aws cloudformation describe-stacks \
    --stack-name CleanupStack \
    --query "Stacks[0].Outputs[?OutputKey=='CleanupDLQUrl'].OutputValue" \
    --output text \
    --profile dev) \
  --profile dev

# Restaurer la config
aws lambda update-function-configuration \
  --function-name CleanupStack-CleanupFunction... \
  --environment Variables={BUCKET_NAME=aws-partner-alliance-suite-frontend-...,KEEP_VERSIONS=1} \
  --profile dev
```

**Attendu** : Message dans la DLQ + Alarme déclenchée

## 📊 Monitoring

### Métriques CloudWatch à Surveiller

1. **Lambda Invocations** : Doit être ~4 par mois (1x/semaine)
2. **Lambda Errors** : Doit être 0
3. **Lambda Duration** : Doit être < 5 minutes
4. **DLQ Messages** : Doit être 0
5. **S3 DeleteObject API Calls** : Varie selon le nombre de fichiers

### Dashboard CloudWatch (Optionnel)

Créer un dashboard avec :
- Invocations Lambda
- Erreurs Lambda
- Durée d'exécution
- Messages DLQ
- Alarmes actives

## 🔧 Maintenance

### Modifier le Schedule

Pour changer le jour/heure d'exécution :

```typescript
// Dans cleanup-stack.ts
schedule: events.Schedule.cron({
  weekDay: 'MON',  // Lundi au lieu de dimanche
  hour: '3',       // 3h au lieu de 2h
  minute: '0',
})
```

### Modifier le Nombre de Versions à Garder

```typescript
// Dans cleanup-stack.ts
environment: {
  BUCKET_NAME: props.frontendBucketName,
  KEEP_VERSIONS: '2', // Garder 2 versions au lieu de 1
}
```

### Désactiver Temporairement

```bash
aws events disable-rule \
  --name frontend-cleanup-weekly \
  --profile dev
```

### Réactiver

```bash
aws events enable-rule \
  --name frontend-cleanup-weekly \
  --profile dev
```

## 📝 Logs Attendus

### Exécution Réussie

```
🧹 Démarrage du nettoyage des anciennes versions frontend
Bucket: aws-partner-alliance-suite-frontend-461835864922
Garder: 1 version(s)
📦 Versions trouvées: 2
Versions: abc123, def456
✅ Versions à garder: abc123
🗑️  Versions à supprimer: def456
🗑️  Fichiers à supprimer: 150
✅ Supprimé 150/150 fichiers
🎉 Nettoyage terminé avec succès
```

### Aucun Nettoyage Nécessaire

```
🧹 Démarrage du nettoyage des anciennes versions frontend
Bucket: aws-partner-alliance-suite-frontend-461835864922
Garder: 1 version(s)
📦 Versions trouvées: 1
Versions: abc123
✅ Versions à garder: abc123
🗑️  Versions à supprimer: 
✅ Aucune version à supprimer
```

### Erreur

```
🧹 Démarrage du nettoyage des anciennes versions frontend
Bucket: aws-partner-alliance-suite-frontend-461835864922
Garder: 1 version(s)
❌ Erreur lors du nettoyage: AccessDenied: Access Denied
```

## ✅ Checklist Finale

Avant de pousser le code :

- [ ] Lambda configurée avec timeout 5 min
- [ ] Permissions S3 complètes (List, Get, Delete)
- [ ] EventBridge Rule avec cron hebdomadaire
- [ ] DLQ configurée avec rétention 14 jours
- [ ] Alarmes CloudWatch pour erreurs et DLQ
- [ ] Logs CloudWatch avec rétention 30 jours
- [ ] Retry configuré (2 tentatives)
- [ ] Variables d'environnement correctes
- [ ] Outputs CloudFormation pour monitoring
- [ ] Tags pour identification
- [ ] Build Lambda réussi
- [ ] Tests manuels effectués

## 🎯 Résumé

La CleanupStack est maintenant **production-ready** avec :

✅ **Fiabilité** : DLQ + Retry + Alarmes
✅ **Monitoring** : CloudWatch Logs + Métriques + Alarmes
✅ **Sécurité** : Permissions minimales nécessaires
✅ **Maintenance** : Logs structurés + Outputs CloudFormation
✅ **Flexibilité** : Variables d'environnement configurables

**Prêt à déployer !** 🚀
