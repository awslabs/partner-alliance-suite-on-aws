# Script PowerShell pour tester les onglets Business Plan

Write-Host "🚀 Démarrage du test des onglets Business Plan" -ForegroundColor Green

# Vérifier que nous sommes dans le bon répertoire
if (-not (Test-Path "frontend")) {
    Write-Host "❌ Erreur: Le répertoire 'frontend' n'existe pas. Exécutez ce script depuis la racine du projet." -ForegroundColor Red
    exit 1
}

# Construire le frontend
Write-Host "📦 Construction du frontend..." -ForegroundColor Yellow
Set-Location frontend
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Erreur lors de la construction du frontend" -ForegroundColor Red
    exit 1
}

# Retourner à la racine
Set-Location ..

Write-Host "✅ Frontend construit avec succès !" -ForegroundColor Green

# URLs de test avec les Business Plans qui ont des données complètes
$testUrls = @(
    "http://localhost:5173/dashboard/business-plan/6bb9303e-e5b8-422f-8ffc-d7e741b92de0",
    "http://localhost:5173/dashboard/business-plan/7e44d0ec-e852-45f5-b4bd-95f84bc0128b",
    "http://localhost:5173/dashboard/business-plan/257ce4be-d0af-4b39-bb45-464e1523d454"
)

Write-Host "`n📋 URLs de test disponibles:" -ForegroundColor Cyan
foreach ($url in $testUrls) {
    Write-Host "   $url" -ForegroundColor White
}

Write-Host "`n🔧 Instructions de test:" -ForegroundColor Yellow
Write-Host "1. Démarrez le serveur de développement: cd frontend && npm run dev" -ForegroundColor White
Write-Host "2. Ouvrez une des URLs ci-dessus dans votre navigateur" -ForegroundColor White
Write-Host "3. Testez les onglets SWOT, Matrice et Roadmap" -ForegroundColor White
Write-Host "4. Vérifiez que les données s'affichent correctement" -ForegroundColor White
Write-Host "5. Testez la navigation entre les onglets" -ForegroundColor White

Write-Host "`n🐛 Points à vérifier:" -ForegroundColor Magenta
Write-Host "- Les onglets se chargent sans erreur" -ForegroundColor White
Write-Host "- Les données SWOT s'affichent (10-12 éléments par BP)" -ForegroundColor White
Write-Host "- La matrice s'affiche avec ses dimensions 5x5" -ForegroundColor White
Write-Host "- La roadmap s'affiche avec ses chantiers et activités" -ForegroundColor White
Write-Host "- Pas d'erreurs dans la console du navigateur" -ForegroundColor White
Write-Host "- Les indicateurs de complétude (✓) sont corrects" -ForegroundColor White

Write-Host "`n💡 En cas de problème:" -ForegroundColor Yellow
Write-Host "- Ouvrez les outils de développement (F12)" -ForegroundColor White
Write-Host "- Vérifiez la console pour les erreurs JavaScript" -ForegroundColor White
Write-Host "- Vérifiez l'onglet Network pour les erreurs d'API" -ForegroundColor White
Write-Host "- Vérifiez que l'authentification fonctionne" -ForegroundColor White

Write-Host "`n🎯 Objectif: Tous les onglets doivent afficher leurs données sans erreur" -ForegroundColor Green