#!/usr/bin/env pwsh

Write-Host "🚀 Redéploiement de la Lambda APN Designations..." -ForegroundColor Cyan

# Vérifier que nous sommes dans le bon répertoire
if (-not (Test-Path "lib/api-stack.ts")) {
    Write-Host "❌ Erreur: Ce script doit être exécuté depuis le répertoire cdk/" -ForegroundColor Red
    Write-Host "💡 Utilisez: cd cdk && .\scripts\redeploy-apn-lambda.ps1" -ForegroundColor Yellow
    exit 1
}

Write-Host "📋 Étapes du redéploiement:" -ForegroundColor Blue
Write-Host "  1. Compilation du code TypeScript" -ForegroundColor White
Write-Host "  2. Packaging de la Lambda" -ForegroundColor White
Write-Host "  3. Déploiement de l'API Stack" -ForegroundColor White

try {
    Write-Host "🔧 Compilation du code..." -ForegroundColor Blue
    npm run build
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Erreur lors de la compilation" -ForegroundColor Red
        exit $LASTEXITCODE
    }
    
    Write-Host "📦 Déploiement de l'API Stack..." -ForegroundColor Green
    cdk deploy ApiStack --require-approval never
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Erreur lors du déploiement de l'API Stack" -ForegroundColor Red
        exit $LASTEXITCODE
    }
    
    Write-Host "✅ Redéploiement de la Lambda terminé avec succès!" -ForegroundColor Green
    Write-Host ""
    Write-Host "📝 Test recommandé:" -ForegroundColor Cyan
    Write-Host "  1. Testez l'accès à une page de détail existante" -ForegroundColor White
    Write-Host "  2. Créez une nouvelle APN designation" -ForegroundColor White
    Write-Host "  3. Testez l'accès à sa page de détail" -ForegroundColor White
    
} catch {
    Write-Host "❌ Erreur lors du redéploiement: $_" -ForegroundColor Red
    Write-Host "💡 Solutions possibles:" -ForegroundColor Yellow
    Write-Host "   1. Vérifiez vos credentials AWS: aws configure list" -ForegroundColor White
    Write-Host "   2. Vérifiez les permissions IAM" -ForegroundColor White
    Write-Host "   3. Essayez: npm install (si dépendances manquantes)" -ForegroundColor White
    exit 1
}