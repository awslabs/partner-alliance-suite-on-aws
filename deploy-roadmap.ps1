# ============================================================================
# SCRIPT DE DÉPLOIEMENT - FONCTIONNALITÉ ROADMAP
# ============================================================================
# Ce script déploie la nouvelle fonctionnalité roadmap sur AWS
# Il utilise le profil AWS "dev" et met à jour l'infrastructure CDK

param(
    [string]$Profile = "dev",
    [string]$Environment = "dev",
    [switch]$SkipBuild = $false,
    [switch]$Verbose = $false
)

# Configuration
$ErrorActionPreference = "Stop"
$OriginalLocation = Get-Location

Write-Host "🚀 Déploiement de la fonctionnalité Roadmap" -ForegroundColor Green
Write-Host "Profile AWS: $Profile" -ForegroundColor Yellow
Write-Host "Environment: $Environment" -ForegroundColor Yellow

try {
    # ============================================================================
    # VÉRIFICATIONS PRÉALABLES
    # ============================================================================
    
    Write-Host "`n📋 Vérifications préalables..." -ForegroundColor Cyan
    
    # Vérifier que AWS CLI est installé
    try {
        $awsVersion = aws --version 2>$null
        Write-Host "✅ AWS CLI détecté: $($awsVersion.Split(' ')[0])" -ForegroundColor Green
    }
    catch {
        Write-Host "❌ AWS CLI n'est pas installé ou accessible" -ForegroundColor Red
        exit 1
    }
    
    # Vérifier que CDK est installé
    try {
        $cdkVersion = cdk --version 2>$null
        Write-Host "✅ AWS CDK détecté: $cdkVersion" -ForegroundColor Green
    }
    catch {
        Write-Host "❌ AWS CDK n'est pas installé ou accessible" -ForegroundColor Red
        Write-Host "Installez CDK avec: npm install -g aws-cdk" -ForegroundColor Yellow
        exit 1
    }
    
    # Vérifier que Node.js est installé
    try {
        $nodeVersion = node --version 2>$null
        Write-Host "✅ Node.js détecté: $nodeVersion" -ForegroundColor Green
    }
    catch {
        Write-Host "❌ Node.js n'est pas installé ou accessible" -ForegroundColor Red
        exit 1
    }
    
    # Vérifier le profil AWS
    try {
        $identity = aws sts get-caller-identity --profile $Profile 2>$null | ConvertFrom-Json
        Write-Host "✅ Profil AWS '$Profile' configuré pour le compte: $($identity.Account)" -ForegroundColor Green
    }
    catch {
        Write-Host "❌ Profil AWS '$Profile' non configuré ou inaccessible" -ForegroundColor Red
        Write-Host "Configurez le profil avec: aws configure --profile $Profile" -ForegroundColor Yellow
        exit 1
    }
    
    # ============================================================================
    # CONSTRUCTION DU BACKEND
    # ============================================================================
    
    if (-not $SkipBuild) {
        Write-Host "`n🔨 Construction du backend..." -ForegroundColor Cyan
        
        Set-Location "cdk"
        
        # Installation des dépendances
        Write-Host "📦 Installation des dépendances CDK..." -ForegroundColor White
        npm install
        if ($LASTEXITCODE -ne 0) {
            throw "Erreur lors de l'installation des dépendances CDK"
        }
        
        # Installation des dépendances du code source
        Write-Host "📦 Installation des dépendances du code source..." -ForegroundColor White
        Set-Location "src"
        npm install
        if ($LASTEXITCODE -ne 0) {
            throw "Erreur lors de l'installation des dépendances du code source"
        }
        
        Set-Location ".."
        
        # Compilation TypeScript
        Write-Host "🔧 Compilation TypeScript..." -ForegroundColor White
        npm run build
        if ($LASTEXITCODE -ne 0) {
            throw "Erreur lors de la compilation TypeScript"
        }
        
        Write-Host "✅ Construction du backend terminée" -ForegroundColor Green
    }
    else {
        Write-Host "`n⏭️ Construction du backend ignorée (--SkipBuild)" -ForegroundColor Yellow
        Set-Location "cdk"
    }
    
    # ============================================================================
    # DÉPLOIEMENT CDK
    # ============================================================================
    
    Write-Host "`n🚀 Déploiement de l'infrastructure..." -ForegroundColor Cyan
    
    # Bootstrap CDK si nécessaire
    Write-Host "🔧 Vérification du bootstrap CDK..." -ForegroundColor White
    cdk bootstrap --profile $Profile
    if ($LASTEXITCODE -ne 0) {
        Write-Host "⚠️ Erreur lors du bootstrap CDK (peut être normal si déjà fait)" -ForegroundColor Yellow
    }
    
    # Synthèse CDK
    Write-Host "📋 Synthèse de l'infrastructure..." -ForegroundColor White
    if ($Verbose) {
        cdk synth --profile $Profile --verbose
    }
    else {
        cdk synth --profile $Profile
    }
    if ($LASTEXITCODE -ne 0) {
        throw "Erreur lors de la synthèse CDK"
    }
    
    # Déploiement
    Write-Host "🚀 Déploiement des stacks..." -ForegroundColor White
    $deployArgs = @("deploy", "--all", "--profile", $Profile, "--require-approval", "never")
    if ($Verbose) {
        $deployArgs += "--verbose"
    }
    
    & cdk @deployArgs
    if ($LASTEXITCODE -ne 0) {
        throw "Erreur lors du déploiement CDK"
    }
    
    Write-Host "✅ Déploiement de l'infrastructure terminé" -ForegroundColor Green
    
    # ============================================================================
    # CONSTRUCTION DU FRONTEND
    # ============================================================================
    
    Write-Host "`n🎨 Construction du frontend..." -ForegroundColor Cyan
    
    Set-Location $OriginalLocation
    Set-Location "frontend"
    
    # Installation des dépendances
    Write-Host "📦 Installation des dépendances frontend..." -ForegroundColor White
    npm install
    if ($LASTEXITCODE -ne 0) {
        throw "Erreur lors de l'installation des dépendances frontend"
    }
    
    # Construction
    Write-Host "🔧 Construction du frontend..." -ForegroundColor White
    npm run build
    if ($LASTEXITCODE -ne 0) {
        throw "Erreur lors de la construction du frontend"
    }
    
    Write-Host "✅ Construction du frontend terminée" -ForegroundColor Green
    
    # ============================================================================
    # VÉRIFICATIONS POST-DÉPLOIEMENT
    # ============================================================================
    
    Write-Host "`n🔍 Vérifications post-déploiement..." -ForegroundColor Cyan
    
    # Récupérer l'URL de l'API
    try {
        $apiUrl = aws cloudformation describe-stacks --stack-name "ChurrosMachineApiStack" --profile $Profile --query "Stacks[0].Outputs[?OutputKey=='ApiUrl'].OutputValue" --output text 2>$null
        if ($apiUrl) {
            Write-Host "✅ API Gateway URL: $apiUrl" -ForegroundColor Green
        }
        else {
            Write-Host "⚠️ Impossible de récupérer l'URL de l'API" -ForegroundColor Yellow
        }
    }
    catch {
        Write-Host "⚠️ Erreur lors de la récupération de l'URL de l'API" -ForegroundColor Yellow
    }
    
    # Vérifier les fonctions Lambda
    try {
        $functions = aws lambda list-functions --profile $Profile --query "Functions[?starts_with(FunctionName, 'solution-matrix')].FunctionName" --output text 2>$null
        if ($functions) {
            Write-Host "✅ Fonctions Lambda déployées: $functions" -ForegroundColor Green
        }
    }
    catch {
        Write-Host "⚠️ Erreur lors de la vérification des fonctions Lambda" -ForegroundColor Yellow
    }
    
    # ============================================================================
    # RÉSUMÉ
    # ============================================================================
    
    Write-Host "`n🎉 Déploiement terminé avec succès!" -ForegroundColor Green
    Write-Host "`n📋 Résumé des fonctionnalités déployées:" -ForegroundColor Cyan
    Write-Host "  • Types roadmap ajoutés au backend" -ForegroundColor White
    Write-Host "  • Handlers roadmap implémentés" -ForegroundColor White
    Write-Host "  • Routes API Gateway configurées:" -ForegroundColor White
    Write-Host "    - POST /solution-matrix/{id}/roadmap" -ForegroundColor Gray
    Write-Host "    - GET /solution-matrix/{id}/roadmap" -ForegroundColor Gray
    Write-Host "    - PUT /solution-matrix/{id}/roadmap" -ForegroundColor Gray
    Write-Host "    - DELETE /solution-matrix/{id}/roadmap" -ForegroundColor Gray
    Write-Host "    - POST /solution-matrix/{id}/roadmap/workstreams" -ForegroundColor Gray
    Write-Host "    - POST /solution-matrix/{id}/roadmap/workstreams/{workstreamId}/activities" -ForegroundColor Gray
    Write-Host "    - POST /solution-matrix/{id}/roadmap/workstreams/{workstreamId}/milestones" -ForegroundColor Gray
    Write-Host "  • Frontend avec composants roadmap" -ForegroundColor White
    Write-Host "  • Pages Svelte pour création/édition/visualisation" -ForegroundColor White
    
    Write-Host "`n🧪 Tests recommandés:" -ForegroundColor Cyan
    Write-Host "  1. Exécuter le script de test: .\test-roadmap.ps1 -MatrixId <ID>" -ForegroundColor White
    Write-Host "  2. Tester l'interface utilisateur sur le frontend" -ForegroundColor White
    Write-Host "  3. Vérifier la persistance des données dans DynamoDB" -ForegroundColor White
    
    if ($apiUrl) {
        Write-Host "`n🔗 URL de l'API: $apiUrl" -ForegroundColor Yellow
    }
    
}
catch {
    Write-Host "`n❌ Erreur lors du déploiement:" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    Write-Host "`n🔧 Suggestions de dépannage:" -ForegroundColor Yellow
    Write-Host "  • Vérifiez vos permissions AWS" -ForegroundColor White
    Write-Host "  • Assurez-vous que le profil AWS est correct" -ForegroundColor White
    Write-Host "  • Vérifiez que toutes les dépendances sont installées" -ForegroundColor White
    Write-Host "  • Consultez les logs CloudFormation pour plus de détails" -ForegroundColor White
    exit 1
}
finally {
    Set-Location $OriginalLocation
}

# ============================================================================
# EXEMPLES D'UTILISATION
# ============================================================================

<#
.SYNOPSIS
Script de déploiement pour la fonctionnalité roadmap

.DESCRIPTION
Ce script déploie la nouvelle fonctionnalité roadmap sur AWS en utilisant CDK.
Il met à jour l'infrastructure backend et construit le frontend.

.PARAMETER Profile
Profil AWS à utiliser (par défaut: "dev")

.PARAMETER Environment
Environnement de déploiement (par défaut: "dev")

.PARAMETER SkipBuild
Ignorer la phase de construction (utile pour les redéploiements rapides)

.PARAMETER Verbose
Activer les logs détaillés

.EXAMPLE
.\deploy-roadmap.ps1

.EXAMPLE
.\deploy-roadmap.ps1 -Profile "prod" -Environment "production"

.EXAMPLE
.\deploy-roadmap.ps1 -SkipBuild -Verbose

.NOTES
Prérequis:
- AWS CLI configuré avec le profil approprié
- AWS CDK installé globalement (npm install -g aws-cdk)
- Node.js et npm installés
- Permissions AWS suffisantes pour déployer l'infrastructure
#>