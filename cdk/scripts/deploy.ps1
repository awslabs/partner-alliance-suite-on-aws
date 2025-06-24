# Script de deploiement AWS CDK DDD API pour Windows PowerShell
# Usage: .\scripts\deploy.ps1 [environment] [aws-profile]

param(
    [string]$Environment = "dev",
    [string]$AwsProfile = "dev"
)

$ErrorActionPreference = "Stop"

# Configuration
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectDir = Split-Path -Parent $ScriptDir

# Configuration du profil AWS
$env:AWS_PROFILE = $AwsProfile
Write-Host "Utilisation du profil AWS: $AwsProfile" -ForegroundColor Yellow

Write-Host "Deploiement AWS CDK DDD API" -ForegroundColor Green
Write-Host "Repertoire du projet: $ProjectDir" -ForegroundColor Cyan
Write-Host "Environnement: $Environment" -ForegroundColor Cyan
Write-Host "Profil AWS: $AwsProfile" -ForegroundColor Cyan

# Verification des prerequis
Write-Host "Verification des prerequis..." -ForegroundColor Yellow

# Verifier Node.js
try {
    $nodeVersion = & node --version 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Node.js detecte: $nodeVersion" -ForegroundColor Green
    } else {
        throw "Node.js non trouve"
    }
} catch {
    Write-Host "Node.js n'est pas installe" -ForegroundColor Red
    exit 1
}

# Verifier AWS CLI
try {
    $awsVersion = & aws --version 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "AWS CLI detecte" -ForegroundColor Green
    } else {
        throw "AWS CLI non trouve"
    }
} catch {
    Write-Host "AWS CLI n'est pas installe" -ForegroundColor Red
    exit 1
}

# Verifier CDK CLI
try {
    $cdkVersion = & cdk --version 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "AWS CDK CLI detecte: $cdkVersion" -ForegroundColor Green
    } else {
        throw "CDK CLI non trouve"
    }
} catch {
    Write-Host "AWS CDK CLI n'est pas installe" -ForegroundColor Red
    Write-Host "Installez-le avec: npm install -g aws-cdk" -ForegroundColor Yellow
    exit 1
}

# Verifier la configuration AWS
Write-Host "Verification de la configuration AWS pour le profil: $AwsProfile" -ForegroundColor Yellow
try {
    $awsIdentityJson = & aws sts get-caller-identity --profile $AwsProfile --output json 2>$null
    if ($LASTEXITCODE -eq 0) {
        $awsIdentity = $awsIdentityJson | ConvertFrom-Json
        Write-Host "Connecte au compte AWS: $($awsIdentity.Account)" -ForegroundColor Green
        Write-Host "Utilisateur/Role: $($awsIdentity.Arn)" -ForegroundColor Green
        $AccountId = $awsIdentity.Account
    } else {
        throw "Erreur de configuration AWS"
    }
} catch {
    Write-Host "AWS CLI n'est pas configure correctement pour le profil: $AwsProfile" -ForegroundColor Red
    Write-Host "Configurez-le avec: aws configure --profile $AwsProfile" -ForegroundColor Yellow
    exit 1
}

Write-Host "Tous les prerequis sont satisfaits" -ForegroundColor Green

# Aller dans le repertoire du projet
Set-Location $ProjectDir

# Installation des dependances
Write-Host "Installation des dependances..." -ForegroundColor Yellow
& npm ci
if ($LASTEXITCODE -ne 0) {
    Write-Host "Erreur lors de l'installation des dependances" -ForegroundColor Red
    exit 1
}

# Compilation TypeScript
Write-Host "Compilation TypeScript..." -ForegroundColor Yellow
& npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "Erreur lors de la compilation" -ForegroundColor Red
    exit 1
}

# Tests unitaires
Write-Host "Execution des tests..." -ForegroundColor Yellow
& npm test
if ($LASTEXITCODE -ne 0) {
    Write-Host "Les tests ont echoue" -ForegroundColor Red
    exit 1
}

# Bootstrap CDK si necessaire
Write-Host "Verification du bootstrap CDK pour le profil: $AwsProfile..." -ForegroundColor Yellow
try {
    & cdk bootstrap --profile $AwsProfile --show-template 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "CDK deja bootstrappe pour le profil: $AwsProfile" -ForegroundColor Green
    } else {
        Write-Host "Bootstrap CDK en cours pour le profil: $AwsProfile..." -ForegroundColor Yellow
        & cdk bootstrap --profile $AwsProfile
        if ($LASTEXITCODE -ne 0) {
            Write-Host "Erreur lors du bootstrap CDK" -ForegroundColor Red
            exit 1
        }
    }
} catch {
    Write-Host "Bootstrap CDK en cours pour le profil: $AwsProfile..." -ForegroundColor Yellow
    & cdk bootstrap --profile $AwsProfile
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Erreur lors du bootstrap CDK" -ForegroundColor Red
        exit 1
    }
}

# Synthese CDK
Write-Host "Synthese de l'infrastructure..." -ForegroundColor Yellow
& cdk synth --profile $AwsProfile
if ($LASTEXITCODE -ne 0) {
    Write-Host "Erreur lors de la synthese" -ForegroundColor Red
    exit 1
}

# Deploiement par etapes
Write-Host "Deploiement de l'infrastructure..." -ForegroundColor Green

Write-Host "1. Deploiement du stack d'authentification (persistant)..." -ForegroundColor Cyan
& cdk deploy AuthStack --profile $AwsProfile --require-approval never
if ($LASTEXITCODE -ne 0) {
    Write-Host "Erreur lors du deploiement du stack d'authentification" -ForegroundColor Red
    exit 1
}

Write-Host "2. Deploiement du stack de base de donnees..." -ForegroundColor Cyan
& cdk deploy DatabaseStack --profile $AwsProfile --require-approval never
if ($LASTEXITCODE -ne 0) {
    Write-Host "Erreur lors du deploiement du stack de base de donnees" -ForegroundColor Red
    exit 1
}

Write-Host "3. Deploiement du stack API..." -ForegroundColor Cyan
& cdk deploy ApiStack --profile $AwsProfile --require-approval never
if ($LASTEXITCODE -ne 0) {
    Write-Host "Erreur lors du deploiement du stack API" -ForegroundColor Red
    exit 1
}

# Recuperation des outputs
Write-Host "Recuperation des informations de deploiement..." -ForegroundColor Yellow

try {
    $apiUrl = & aws cloudformation describe-stacks --stack-name ApiStack --profile $AwsProfile --query "Stacks[0].Outputs[?OutputKey=='ApiUrl'].OutputValue" --output text 2>$null
    if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrEmpty($apiUrl)) { 
        $apiUrl = "Non disponible" 
    }
} catch {
    $apiUrl = "Non disponible"
}

try {
    $userPoolId = & aws cloudformation describe-stacks --stack-name AuthStack --profile $AwsProfile --query "Stacks[0].Outputs[?OutputKey=='UserPoolId'].OutputValue" --output text 2>$null
    if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrEmpty($userPoolId)) { 
        $userPoolId = "Non disponible" 
    }
} catch {
    $userPoolId = "Non disponible"
}

try {
    $userPoolClientId = & aws cloudformation describe-stacks --stack-name AuthStack --profile $AwsProfile --query "Stacks[0].Outputs[?OutputKey=='UserPoolClientId'].OutputValue" --output text 2>$null
    if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrEmpty($userPoolClientId)) { 
        $userPoolClientId = "Non disponible" 
    }
} catch {
    $userPoolClientId = "Non disponible"
}

Write-Host ""
Write-Host "Deploiement termine avec succes!" -ForegroundColor Green
Write-Host ""
Write-Host "Informations de deploiement:" -ForegroundColor Cyan
Write-Host "Environnement: $Environment" -ForegroundColor White
Write-Host "Profil AWS: $AwsProfile" -ForegroundColor White
Write-Host "Compte AWS: $AccountId" -ForegroundColor White
Write-Host "URL de l'API: $apiUrl" -ForegroundColor White
Write-Host "User Pool ID: $userPoolId" -ForegroundColor White
Write-Host "User Pool Client ID: $userPoolClientId" -ForegroundColor White
Write-Host "Date: $(Get-Date)" -ForegroundColor White
Write-Host ""
Write-Host "Endpoints disponibles:" -ForegroundColor Cyan
Write-Host "GET    $apiUrl/customer-references" -ForegroundColor White
Write-Host "POST   $apiUrl/customer-references" -ForegroundColor White
Write-Host "GET    $apiUrl/packaged-offerings" -ForegroundColor White
Write-Host "POST   $apiUrl/packaged-offerings" -ForegroundColor White
Write-Host "GET    $apiUrl/apn-designations" -ForegroundColor White
Write-Host "POST   $apiUrl/apn-designations" -ForegroundColor White
Write-Host ""
Write-Host "Pour tester l'API:" -ForegroundColor Yellow
Write-Host "1. Creer un utilisateur via AWS Cognito (profil: $AwsProfile)" -ForegroundColor White
Write-Host "2. Obtenir un token JWT" -ForegroundColor White
Write-Host "3. Utiliser le token dans l'header Authorization: Bearer [token]" -ForegroundColor White
Write-Host ""
Write-Host "Exemples de commandes avec profil AWS:" -ForegroundColor Yellow
Write-Host "aws cognito-idp admin-create-user --profile $AwsProfile --user-pool-id $userPoolId --username testuser" -ForegroundColor Gray
Write-Host ""
Write-Host "Consultez le README.md pour plus d'informations" -ForegroundColor Cyan