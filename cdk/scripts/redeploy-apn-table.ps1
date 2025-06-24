#!/usr/bin/env pwsh

Write-Host "🚀 Redéploiement de la table APN Designations..." -ForegroundColor Cyan

# Vérifier que nous sommes dans le bon répertoire
if (-not (Test-Path "lib/database-stack.ts")) {
    Write-Host "❌ Erreur: Ce script doit être exécuté depuis le répertoire cdk/" -ForegroundColor Red
    Write-Host "💡 Utilisez: cd cdk && .\scripts\redeploy-apn-table.ps1" -ForegroundColor Yellow
    exit 1
}

Write-Host "📋 Étapes du redéploiement:" -ForegroundColor Blue
Write-Host "  1. Destruction de l'ancienne table (avec clé composite)" -ForegroundColor White
Write-Host "  2. Création de la nouvelle table (clé simple)" -ForegroundColor White
Write-Host "  3. Redéploiement des fonctions Lambda" -ForegroundColor White

Write-Host ""
Write-Host "⚠️  ATTENTION: Toutes les données APN existantes seront perdues!" -ForegroundColor Yellow
$confirmation = Read-Host "Voulez-vous continuer? (y/N)"

if ($confirmation -ne "y" -and $confirmation -ne "Y") {
    Write-Host "❌ Opération annulée" -ForegroundColor Red
    exit 0
}

try {
    Write-Host "🔥 Destruction de l'ancienne stack..." -ForegroundColor Red
    cdk destroy DatabaseStack --force
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "⚠️  Erreur lors de la destruction, mais on continue..." -ForegroundColor Yellow
    }
    
    Write-Host "🏗️  Déploiement de la nouvelle stack..." -ForegroundColor Green
    cdk deploy DatabaseStack --require-approval never
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Erreur lors du déploiement de DatabaseStack" -ForegroundColor Red
        exit $LASTEXITCODE
    }
    
    Write-Host "🔧 Déploiement de l'API Stack..." -ForegroundColor Blue
    cdk deploy ApiStack --require-approval never
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Erreur lors du déploiement de ApiStack" -ForegroundColor Red
        exit $LASTEXITCODE
    }
    
    Write-Host "✅ Redéploiement terminé avec succès!" -ForegroundColor Green
    Write-Host ""
    Write-Host "📝 Prochaines étapes:" -ForegroundColor Cyan
    Write-Host "  1. Créez une nouvelle APN designation via le frontend" -ForegroundColor White
    Write-Host "  2. Testez l'accès à la page de détail avec le nouvel ID" -ForegroundColor White
    Write-Host "  3. L'ancien ID 1750681491387-kwum8y079 ne fonctionnera plus" -ForegroundColor White
    
} catch {
    Write-Host "❌ Erreur lors du redéploiement: $_" -ForegroundColor Red
    Write-Host "💡 Solutions possibles:" -ForegroundColor Yellow
    Write-Host "   1. Vérifiez vos credentials AWS: aws configure list" -ForegroundColor White
    Write-Host "   2. Vérifiez les permissions IAM" -ForegroundColor White
    Write-Host "   3. Essayez: cdk bootstrap (si première utilisation)" -ForegroundColor White
    exit 1
}