# Script de génération de configuration frontend depuis les stacks CDK
# Usage: .\scripts\generate-frontend-config.ps1 [aws-profile] [environment]

param(
    [string]$AwsProfile = "dev",
    [string]$Environment = "dev"
)

$ErrorActionPreference = "Stop"

# Configuration
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectDir = Split-Path -Parent $ScriptDir
$FrontendConfigPath = Join-Path $ProjectDir "..\frontend\src\aws-config.json"

# Configuration du profil AWS
$env:AWS_PROFILE = $AwsProfile
Write-Host "Génération de la configuration frontend depuis les stacks CDK" -ForegroundColor Green
Write-Host "Profil AWS: $AwsProfile" -ForegroundColor Cyan
Write-Host "Environnement: $Environment" -ForegroundColor Cyan

# Vérification de la configuration AWS
Write-Host "Vérification de la configuration AWS..." -ForegroundColor Yellow
try {
    $awsIdentityJson = & aws sts get-caller-identity --profile $AwsProfile --output json 2>$null
    if ($LASTEXITCODE -eq 0) {
        $awsIdentity = $awsIdentityJson | ConvertFrom-Json
        Write-Host "Connecté au compte AWS: $($awsIdentity.Account)" -ForegroundColor Green
        $AccountId = $awsIdentity.Account
    } else {
        throw "Erreur de configuration AWS"
    }
} catch {
    Write-Host "AWS CLI n'est pas configuré correctement pour le profil: $AwsProfile" -ForegroundColor Red
    Write-Host "Configurez-le avec: aws configure --profile $AwsProfile" -ForegroundColor Yellow
    exit 1
}

# Fonction pour récupérer les outputs d'une stack
function Get-StackOutput {
    param(
        [string]$StackName,
        [string]$OutputKey,
        [string]$Profile
    )
    
    try {
        $output = & aws cloudformation describe-stacks --stack-name $StackName --profile $Profile --query "Stacks[0].Outputs[?OutputKey=='$OutputKey'].OutputValue" --output text 2>$null
        if ($LASTEXITCODE -eq 0 -and -not [string]::IsNullOrEmpty($output) -and $output -ne "None") {
            return $output
        } else {
            Write-Warning "Output '$OutputKey' non trouvé dans la stack '$StackName'"
            return $null
        }
    } catch {
        Write-Warning "Erreur lors de la récupération de l'output '$OutputKey' de la stack '$StackName': $_"
        return $null
    }
}

# Fonction pour récupérer la région AWS
function Get-AWSRegion {
    param([string]$Profile)
    
    try {
        $region = & aws configure get region --profile $Profile 2>$null
        if ($LASTEXITCODE -eq 0 -and -not [string]::IsNullOrEmpty($region)) {
            return $region
        } else {
            # Fallback vers us-east-1 si pas de région configurée
            return "us-east-1"
        }
    } catch {
        return "us-east-1"
    }
}

Write-Host "Récupération des outputs des stacks CDK..." -ForegroundColor Yellow

# Récupération de la région
$region = Get-AWSRegion -Profile $AwsProfile
Write-Host "Région AWS: $region" -ForegroundColor Green

# Récupération des outputs AuthStack
Write-Host "Récupération des informations d'authentification..." -ForegroundColor Cyan
$userPoolId = Get-StackOutput -StackName "AuthStack" -OutputKey "UserPoolId" -Profile $AwsProfile
$userPoolClientId = Get-StackOutput -StackName "AuthStack" -OutputKey "UserPoolClientId" -Profile $AwsProfile
$identityPoolId = Get-StackOutput -StackName "AuthStack" -OutputKey "IdentityPoolId" -Profile $AwsProfile
$cognitoDomain = Get-StackOutput -StackName "AuthStack" -OutputKey "CognitoDomain" -Profile $AwsProfile

# Récupération des outputs ApiStack
Write-Host "Récupération des informations API..." -ForegroundColor Cyan
$apiUrl = Get-StackOutput -StackName "ApiStack" -OutputKey "ApiUrl" -Profile $AwsProfile

# Récupération des outputs DatabaseStack (si nécessaire)
Write-Host "Récupération des informations de base de données..." -ForegroundColor Cyan
$dynamoTableName = Get-StackOutput -StackName "DatabaseStack" -OutputKey "TableName" -Profile $AwsProfile

# Vérification des valeurs critiques
$criticalMissing = @()
if ([string]::IsNullOrEmpty($userPoolId)) { $criticalMissing += "UserPoolId" }
if ([string]::IsNullOrEmpty($userPoolClientId)) { $criticalMissing += "UserPoolClientId" }
if ([string]::IsNullOrEmpty($apiUrl)) { $criticalMissing += "ApiUrl" }

if ($criticalMissing.Count -gt 0) {
    Write-Host "Erreur: Valeurs critiques manquantes: $($criticalMissing -join ', ')" -ForegroundColor Red
    Write-Host "Vérifiez que les stacks CDK sont correctement déployées" -ForegroundColor Yellow
    exit 1
}

# Construction de la configuration
$config = @{
    metadata = @{
        generatedAt = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
        environment = $Environment
        awsProfile = $AwsProfile
        awsAccountId = $AccountId
        awsRegion = $region
    }
    aws = @{
        region = $region
        userPoolId = $userPoolId
        userPoolWebClientId = $userPoolClientId
        identityPoolId = $identityPoolId
        apiUrl = $apiUrl
    }
    cognito = @{
        authority = "https://cognito-idp.$region.amazonaws.com/$userPoolId"
        domainName = $cognitoDomain
        domainURL = if ($cognitoDomain) { "https://$cognitoDomain.auth.$region.amazoncognito.com" } else { $null }
    }
    api = @{
        baseUrl = $apiUrl
        endpoints = @{
            customerReferences = "/customer-references"
            packagedOfferings = "/packaged-offerings"
            apnDesignations = "/apn-designations"
        }
    }
    database = @{
        tableName = $dynamoTableName
    }
    app = @{
        name = "AWS Partner Alliance Suite Frontend"
        version = "1.0.0"
        environment = $Environment
    }
}

# Création du répertoire de destination si nécessaire
$configDir = Split-Path -Parent $FrontendConfigPath
if (-not (Test-Path $configDir)) {
    New-Item -ItemType Directory -Path $configDir -Force | Out-Null
}

# Écriture du fichier de configuration
Write-Host "Génération du fichier de configuration..." -ForegroundColor Yellow
try {
    $configJson = $config | ConvertTo-Json -Depth 10 -Compress:$false
    # Utiliser UTF8NoBOM pour éviter les problèmes de BOM
    [System.IO.File]::WriteAllText($FrontendConfigPath, $configJson, [System.Text.UTF8Encoding]::new($false))
    Write-Host "Configuration générée avec succès: $FrontendConfigPath" -ForegroundColor Green
} catch {
    Write-Host "Erreur lors de l'écriture du fichier de configuration: $_" -ForegroundColor Red
    exit 1
}

# Affichage du résumé
Write-Host ""
Write-Host "Configuration générée avec succès!" -ForegroundColor Green
Write-Host ""
Write-Host "Résumé de la configuration:" -ForegroundColor Cyan
Write-Host "Fichier: $FrontendConfigPath" -ForegroundColor White
Write-Host "Région AWS: $region" -ForegroundColor White
Write-Host "User Pool ID: $userPoolId" -ForegroundColor White
Write-Host "User Pool Client ID: $userPoolClientId" -ForegroundColor White
if ($identityPoolId) { Write-Host "Identity Pool ID: $identityPoolId" -ForegroundColor White }
Write-Host "URL API: $apiUrl" -ForegroundColor White
if ($cognitoDomain) { Write-Host "Domaine Cognito: $cognitoDomain" -ForegroundColor White }
if ($dynamoTableName) { Write-Host "Table DynamoDB: $dynamoTableName" -ForegroundColor White }
Write-Host ""
Write-Host "Pour utiliser cette configuration dans votre frontend:" -ForegroundColor Yellow
Write-Host "1. Importez le fichier aws-config.json dans votre code" -ForegroundColor White
Write-Host "2. Utilisez les valeurs pour configurer vos services AWS" -ForegroundColor White
Write-Host ""
Write-Host "Exemple d'import TypeScript:" -ForegroundColor Yellow
Write-Host "import awsConfig from './aws-config.json';" -ForegroundColor Gray
Write-Host "const { aws, cognito, api } = awsConfig;" -ForegroundColor Gray