#!/usr/bin/env pwsh

Write-Host "🔍 Debug de la table APN Designations..." -ForegroundColor Cyan

# Vérifier que nous sommes dans le bon répertoire
if (-not (Test-Path "scripts/debug-apn-table.ts")) {
    Write-Host "❌ Erreur: Ce script doit être exécuté depuis le répertoire cdk/" -ForegroundColor Red
    Write-Host "💡 Utilisez: cd cdk && .\scripts\debug-apn-table.ps1" -ForegroundColor Yellow
    exit 1
}

# Vérifier les variables d'environnement AWS
if (-not $env:AWS_REGION) {
    $env:AWS_REGION = "us-east-1"
    Write-Host "⚠️  AWS_REGION non définie, utilisation de us-east-1" -ForegroundColor Yellow
}

Write-Host "🌍 Région AWS: $env:AWS_REGION" -ForegroundColor Green

# Compiler et exécuter le script TypeScript
Write-Host "📦 Compilation du script de debug..." -ForegroundColor Blue

try {
    # Utiliser ts-node pour exécuter directement le TypeScript
    npx ts-node scripts/debug-apn-table.ts
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Debug terminé avec succès" -ForegroundColor Green
    } else {
        Write-Host "❌ Erreur lors de l'exécution du debug" -ForegroundColor Red
        exit $LASTEXITCODE
    }
} catch {
    Write-Host "❌ Erreur lors de l'exécution: $_" -ForegroundColor Red
    Write-Host "💡 Solutions possibles:" -ForegroundColor Yellow
    Write-Host "   1. Vérifiez vos credentials AWS: aws configure list" -ForegroundColor White
    Write-Host "   2. Vérifiez que la table existe: aws dynamodb describe-table --table-name APNDesignations" -ForegroundColor White
    Write-Host "   3. Vérifiez les permissions IAM" -ForegroundColor White
    exit 1
}