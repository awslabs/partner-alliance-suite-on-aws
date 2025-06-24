# Script de test pour la génération de configuration frontend
# Usage: .\scripts\test-config-generation.ps1 [aws-profile]

param(
    [string]$AwsProfile = "dev"
)

$ErrorActionPreference = "Stop"

# Configuration
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectDir = Split-Path -Parent $ScriptDir
$GenerateScript = Join-Path $ScriptDir "generate-frontend-config.ps1"
$FrontendConfigPath = Join-Path $ProjectDir "..\frontend\src\aws-config.json"

Write-Host "Test de génération de configuration frontend" -ForegroundColor Green
Write-Host "Profil AWS: $AwsProfile" -ForegroundColor Cyan

# Vérification que le script de génération existe
if (-not (Test-Path $GenerateScript)) {
    Write-Host "Erreur: Script de génération non trouvé: $GenerateScript" -ForegroundColor Red
    exit 1
}

# Exécution du script de génération
Write-Host "Exécution du script de génération..." -ForegroundColor Yellow
try {
    & $GenerateScript -AwsProfile $AwsProfile -Environment "test"
    if ($LASTEXITCODE -ne 0) {
        throw "Le script de génération a échoué"
    }
} catch {
    Write-Host "Erreur lors de l'exécution du script de génération: $_" -ForegroundColor Red
    exit 1
}

# Vérification que le fichier a été créé
if (-not (Test-Path $FrontendConfigPath)) {
    Write-Host "Erreur: Fichier de configuration non créé: $FrontendConfigPath" -ForegroundColor Red
    exit 1
}

# Lecture et validation du fichier JSON
Write-Host "Validation du fichier de configuration généré..." -ForegroundColor Yellow
try {
    $configContent = Get-Content $FrontendConfigPath -Raw
    $config = $configContent | ConvertFrom-Json
    
    # Vérification des champs requis
    $requiredFields = @(
        "metadata",
        "aws",
        "cognito", 
        "api",
        "app"
    )
    
    $missingFields = @()
    foreach ($field in $requiredFields) {
        if (-not $config.$field) {
            $missingFields += $field
        }
    }
    
    if ($missingFields.Count -gt 0) {
        Write-Host "Erreur: Champs manquants dans la configuration: $($missingFields -join ', ')" -ForegroundColor Red
        exit 1
    }
    
    # Vérification des champs AWS critiques
    $awsRequiredFields = @("region", "userPoolId", "userPoolWebClientId", "apiUrl")
    $awsMissingFields = @()
    foreach ($field in $awsRequiredFields) {
        if (-not $config.aws.$field -or $config.aws.$field -eq "Non disponible") {
            $awsMissingFields += $field
        }
    }
    
    if ($awsMissingFields.Count -gt 0) {
        Write-Host "Avertissement: Champs AWS critiques manquants: $($awsMissingFields -join ', ')" -ForegroundColor Yellow
        Write-Host "Vérifiez que les stacks CDK sont correctement déployées" -ForegroundColor Yellow
    }
    
    Write-Host "Fichier de configuration valide!" -ForegroundColor Green
    
} catch {
    Write-Host "Erreur lors de la validation du fichier JSON: $_" -ForegroundColor Red
    exit 1
}

# Affichage du contenu pour vérification
Write-Host ""
Write-Host "Contenu de la configuration générée:" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Get-Content $FrontendConfigPath | Write-Host
Write-Host "=====================================" -ForegroundColor Cyan

Write-Host ""
Write-Host "Test terminé avec succès!" -ForegroundColor Green
Write-Host "Fichier de configuration: $FrontendConfigPath" -ForegroundColor White