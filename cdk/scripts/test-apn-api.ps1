#!/usr/bin/env pwsh

Write-Host "🧪 Test de l'API APN Designations..." -ForegroundColor Cyan

# Configuration
$API_URL = "https://your-api-gateway-url.amazonaws.com/prod"  # À remplacer par l'URL réelle
$TEST_DATA = @{
    name = "Test Designation - $(Get-Date -Format 'yyyy-MM-dd HH:mm')"
    level = "select"
    category = "competency"
    description = "Test de création d'une désignation APN via script"
    requirements = @("Test requirement 1", "Test requirement 2")
    benefits = @("Test benefit 1", "Test benefit 2")
    validationCriteria = @("Test criteria 1", "Test criteria 2")
    obtainedDate = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
    expirationDate = (Get-Date).AddYears(1).ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
    status = "active"
    competencies = @("AWS Cloud", "Lambda")
    serviceDeliveryPrograms = @("Standard")
    technicalValidations = @(
        @{
            name = "certification"
            status = "completed"
            completedDate = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
        }
    )
    businessValidations = @(
        @{
            name = "business-case"
            status = "completed"
            completedDate = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
        }
    )
    tags = @("test", "script")
} | ConvertTo-Json -Depth 5

Write-Host "📋 Plan de test:" -ForegroundColor Blue
Write-Host "  1. Test GET /apn-designations (liste)" -ForegroundColor White
Write-Host "  2. Test POST /apn-designations (création)" -ForegroundColor White
Write-Host "  3. Test GET /apn-designations/{id} (détail)" -ForegroundColor White

Write-Host ""
Write-Host "⚠️  Note: Ce script nécessite l'URL de l'API Gateway" -ForegroundColor Yellow
Write-Host "💡 Récupérez l'URL depuis les outputs du déploiement CDK" -ForegroundColor Yellow

Write-Host ""
Write-Host "📝 Données de test préparées:" -ForegroundColor Green
Write-Host $TEST_DATA -ForegroundColor Gray

Write-Host ""
Write-Host "🔧 Pour tester manuellement:" -ForegroundColor Cyan
Write-Host "  1. Remplacez l'URL dans ce script" -ForegroundColor White
Write-Host "  2. Ajoutez l'authentification nécessaire" -ForegroundColor White
Write-Host "  3. Exécutez les requêtes HTTP" -ForegroundColor White

# Exemple de test (à adapter avec la vraie URL et authentification)
Write-Host ""
Write-Host "📡 Exemple de requête cURL:" -ForegroundColor Blue
Write-Host "curl -X GET `"$API_URL/apn-designations`" -H `"Authorization: Bearer YOUR_TOKEN`"" -ForegroundColor Gray