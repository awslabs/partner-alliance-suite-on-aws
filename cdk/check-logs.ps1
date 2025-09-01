# Script pour consulter les logs de la lambda working-backwards-export
Write-Host "🔍 Récupération des logs de la lambda working-backwards-export..."

# Récupérer le dernier log stream
$logStream = aws logs describe-log-streams --log-group-name "/aws/lambda/working-backwards-export" --order-by LastEventTime --descending --max-items 1 --profile dev --query "logStreams[0].logStreamName" --output text

Write-Host "📋 Log stream le plus récent: $logStream"

# Récupérer les logs
Write-Host "📄 Contenu des logs:"
aws logs get-log-events --log-group-name "/aws/lambda/working-backwards-export" --log-stream-name $logStream --profile dev --query "events[*].message" --output text