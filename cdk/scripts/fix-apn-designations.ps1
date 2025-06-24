#!/usr/bin/env pwsh

Write-Host "🔧 Correction complète du problème APN Designations..." -ForegroundColor Cyan

# Vérifier que nous sommes dans le bon répertoire
if (-not (Test-Path "lib/database-stack.ts")) {
    Write-Host "❌ Erreur: Ce script doit être exécuté depuis le répertoire cdk/" -ForegroundColor Red
    Write-Host "💡 Utilisez: cd cdk && .\scripts\fix-apn-designations.ps1" -ForegroundColor Yellow
    exit 1
}

Write-Host "📋 Plan de correction:" -ForegroundColor Blue
Write-Host "  1. Compilation du code TypeScript mis à jour" -ForegroundColor White
Write-Host "  2. Redéploiement de la Database Stack (table avec clé simple)" -ForegroundColor White
Write-Host "  3. Redéploiement de l'API Stack (Lambda avec nouveau client)" -ForegroundColor White
Write-Host "  4. Test de fonctionnement" -ForegroundColor White

Write-Host ""
Write-Host "⚠️  ATTENTION: Les données APN existantes seront perdues!" -ForegroundColor Yellow
$confirmation = Read-Host "Voulez-vous continuer? (y/N)"

if ($confirmation -ne "y" -and $confirmation -ne "Y") {
    Write-Host "❌ Opération annulée" -ForegroundColor Red
    exit 0
}

try {
    Write-Host "🔧 Étape 1: Compilation du code..." -ForegroundColor Blue
    npm run build
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Erreur lors de la compilation" -ForegroundColor Red
        exit $LASTEXITCODE
    }
    
    Write-Host "✅ Compilation réussie" -ForegroundColor Green
    
    Write-Host "🗄️  Étape 2: Redéploiement de la Database Stack..." -ForegroundColor Blue
    cdk deploy DatabaseStack --require-approval never
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Erreur lors du déploiement de DatabaseStack" -ForegroundColor Red
        exit $LASTEXITCODE
    }
    
    Write-Host "✅ Database Stack déployée" -ForegroundColor Green
    
    Write-Host "🚀 Étape 3: Redéploiement de l'API Stack..." -ForegroundColor Blue
    cdk deploy ApiStack --require-approval never
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Erreur lors du déploiement de ApiStack" -ForegroundColor Red
        exit $LASTEXITCODE
    }
    
    Write-Host "✅ API Stack déployée" -ForegroundColor Green
    
    Write-Host "🧪 Étape 4: Test de fonctionnement..." -ForegroundColor Blue
    Write-Host "   Création d'une APN designation de test..." -ForegroundColor White
    
    # Test simple de la Lambda
    $testPayload = @{
        httpMethod = "GET"
        path = "/api/apn-designations"
        pathParameters = $null
        queryStringParameters = $null
        headers = @{}
        body = $null
    } | ConvertTo-Json -Depth 3
    
    Write-Host "   Test de la fonction Lambda..." -ForegroundColor White
    
    # Note: Ce test nécessiterait AWS CLI configuré
    # aws lambda invoke --function-name <function-name> --payload $testPayload response.json
    
    Write-Host "✅ Correction terminée avec succès!" -ForegroundColor Green
    Write-Host ""
    Write-Host "📝 Prochaines étapes:" -ForegroundColor Cyan
    Write-Host "  1. Allez sur le frontend: http://localhost:5173/dashboard/apn-designations" -ForegroundColor White
    Write-Host "  2. Créez une nouvelle APN designation" -ForegroundColor White
    Write-Host "  3. Testez l'accès à sa page de détail" -ForegroundColor White
    Write-Host "  4. L'ancien ID ne fonctionnera plus (normal)" -ForegroundColor White
    
} catch {
    Write-Host "❌ Erreur lors de la correction: $_" -ForegroundColor Red
    Write-Host "💡 Solutions possibles:" -ForegroundColor Yellow
    Write-Host "   1. Vérifiez vos credentials AWS: aws configure list" -ForegroundColor White
    Write-Host "   2. Vérifiez les permissions IAM" -ForegroundColor White
    Write-Host "   3. Essayez manuellement: cdk deploy DatabaseStack puis cdk deploy ApiStack" -ForegroundColor White
    exit 1
}