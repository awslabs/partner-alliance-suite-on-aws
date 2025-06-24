# Script pour débugger les logs API CloudWatch
# Usage: .\scripts\debug-api-logs.ps1 [aws-profile] [function-name]

param(
    [string]$AwsProfile = "dev",
    [string]$FunctionName = "customer-references"
)

$ErrorActionPreference = "Stop"

# Configuration du profil AWS
$env:AWS_PROFILE = $AwsProfile
Write-Host "Debug des logs API CloudWatch" -ForegroundColor Green
Write-Host "Profil AWS: $AwsProfile" -ForegroundColor Cyan
Write-Host "Fonction: $FunctionName" -ForegroundColor Cyan

# Vérification de la configuration AWS
Write-Host "Vérification de la configuration AWS..." -ForegroundColor Yellow
try {
    $awsIdentityJson = & aws sts get-caller-identity --profile $AwsProfile --output json 2>$null
    if ($LASTEXITCODE -eq 0) {
        $awsIdentity = $awsIdentityJson | ConvertFrom-Json
        Write-Host "Connecté au compte AWS: $($awsIdentity.Account)" -ForegroundColor Green
    } else {
        throw "Erreur de configuration AWS"
    }
} catch {
    Write-Host "AWS CLI n'est pas configuré correctement pour le profil: $AwsProfile" -ForegroundColor Red
    exit 1
}

# Fonction pour obtenir le nom complet de la fonction Lambda
function Get-LambdaFunctionName {
    param([string]$FunctionName)
    
    try {
        $functions = & aws lambda list-functions --profile $AwsProfile --query "Functions[?contains(FunctionName, '$FunctionName')].FunctionName" --output text 2>$null
        if ($LASTEXITCODE -eq 0 -and $functions) {
            $functionArray = $functions -split "`t"
            return $functionArray[0]
        }
    } catch {
        Write-Warning "Erreur lors de la recherche de la fonction Lambda"
    }
    return $null
}

# Obtenir le nom complet de la fonction
Write-Host "Recherche de la fonction Lambda..." -ForegroundColor Yellow
$fullFunctionName = Get-LambdaFunctionName -FunctionName $FunctionName

if (-not $fullFunctionName) {
    Write-Host "Fonction Lambda non trouvée. Listing des fonctions disponibles:" -ForegroundColor Yellow
    & aws lambda list-functions --profile $AwsProfile --query "Functions[].FunctionName" --output table
    exit 1
}

Write-Host "Fonction trouvée: $fullFunctionName" -ForegroundColor Green

# Obtenir le nom du log group
$logGroupName = "/aws/lambda/$fullFunctionName"
Write-Host "Log Group: $logGroupName" -ForegroundColor Cyan

# Vérifier que le log group existe
Write-Host "Vérification du log group..." -ForegroundColor Yellow
try {
    & aws logs describe-log-groups --log-group-name-prefix $logGroupName --profile $AwsProfile --output table 2>$null
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Log group non trouvé: $logGroupName" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "Erreur lors de la vérification du log group" -ForegroundColor Red
    exit 1
}

# Obtenir les logs récents (dernières 30 minutes)
$startTime = [DateTimeOffset]::UtcNow.AddMinutes(-30).ToUnixTimeMilliseconds()
$endTime = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()

Write-Host "Récupération des logs récents (dernières 30 minutes)..." -ForegroundColor Yellow
Write-Host "Période: $(Get-Date -Date ([DateTimeOffset]::FromUnixTimeMilliseconds($startTime)).DateTime) - $(Get-Date -Date ([DateTimeOffset]::FromUnixTimeMilliseconds($endTime)).DateTime)" -ForegroundColor Gray

try {
    $logsJson = & aws logs filter-log-events --log-group-name $logGroupName --start-time $startTime --end-time $endTime --profile $AwsProfile --output json 2>$null
    
    if ($LASTEXITCODE -eq 0 -and $logsJson) {
        $logs = $logsJson | ConvertFrom-Json
        
        if ($logs.events -and $logs.events.Count -gt 0) {
            Write-Host "Logs trouvés: $($logs.events.Count) événements" -ForegroundColor Green
            Write-Host ""
            Write-Host "=== LOGS RÉCENTS ===" -ForegroundColor Cyan
            
            # Afficher les logs les plus récents en premier
            $logs.events | Sort-Object timestamp -Descending | ForEach-Object {
                $timestamp = Get-Date -Date ([DateTimeOffset]::FromUnixTimeMilliseconds($_.timestamp)).DateTime -Format "yyyy-MM-dd HH:mm:ss"
                Write-Host "[$timestamp] $($_.message)" -ForegroundColor White
            }
            
            Write-Host ""
            Write-Host "=== RECHERCHE D'ERREURS ===" -ForegroundColor Red
            
            # Rechercher les erreurs spécifiques
            $errorEvents = $logs.events | Where-Object { $_.message -match "(ERROR|Exception|Error|INTERNAL_ERROR)" }
            
            if ($errorEvents) {
                Write-Host "Erreurs trouvées: $($errorEvents.Count)" -ForegroundColor Red
                $errorEvents | Sort-Object timestamp -Descending | ForEach-Object {
                    $timestamp = Get-Date -Date ([DateTimeOffset]::FromUnixTimeMilliseconds($_.timestamp)).DateTime -Format "yyyy-MM-dd HH:mm:ss"
                    Write-Host "[$timestamp] ERROR: $($_.message)" -ForegroundColor Red
                }
            } else {
                Write-Host "Aucune erreur explicite trouvée dans les logs" -ForegroundColor Yellow
            }
            
        } else {
            Write-Host "Aucun log trouvé pour la période spécifiée" -ForegroundColor Yellow
            Write-Host "Vérifiez que la fonction a été appelée récemment" -ForegroundColor Gray
        }
    } else {
        Write-Host "Aucun log récupéré ou erreur lors de la récupération" -ForegroundColor Yellow
    }
} catch {
    Write-Host "Erreur lors de la récupération des logs: $_" -ForegroundColor Red
}

Write-Host ""
Write-Host "=== INFORMATIONS DE DEBUG ===" -ForegroundColor Cyan
Write-Host "Pour plus de détails, utilisez:" -ForegroundColor Gray
Write-Host "aws logs tail $logGroupName --follow --profile $AwsProfile" -ForegroundColor Gray
Write-Host ""
Write-Host "Pour tester la fonction directement:" -ForegroundColor Gray
Write-Host "aws lambda invoke --function-name $fullFunctionName --profile $AwsProfile response.json" -ForegroundColor Gray