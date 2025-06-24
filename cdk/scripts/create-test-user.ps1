# Script de création d'utilisateur de test Cognito
# Usage: .\scripts\create-test-user.ps1 [aws-profile] [username] [email] [password]

param(
    [string]$AwsProfile = "dev",
    [string]$Username = "testuser",
    [string]$Email = "testuser@example.com",
    [string]$Password = "TestPassword123!"
)

$ErrorActionPreference = "Stop"

Write-Host "Création d'utilisateur de test Cognito" -ForegroundColor Green
Write-Host "Profil AWS: $AwsProfile" -ForegroundColor Cyan
Write-Host "Nom d'utilisateur: $Username" -ForegroundColor Cyan
Write-Host "Email: $Email" -ForegroundColor Cyan

# Configuration du profil AWS
$env:AWS_PROFILE = $AwsProfile

# Vérifier la configuration AWS
Write-Host "Vérification de la configuration AWS..." -ForegroundColor Yellow
try {
    $awsIdentityJson = & aws sts get-caller-identity --profile $AwsProfile --output json 2>$null
    if ($LASTEXITCODE -eq 0) {
        $awsIdentity = $awsIdentityJson | ConvertFrom-Json
        Write-Host "Connecté au compte AWS: $($awsIdentity.Account)" -ForegroundColor Green
    } else {
        throw "Erreur de configuration AWS"
    }
} catch {
    Write-Host "AWS CLI n'est pas configuré correctement pour le profil: $AwsProfile" -ForegroundColor Red
    exit 1
}

# Récupérer les User Pools
Write-Host "Recherche des User Pools..." -ForegroundColor Yellow
try {
    $userPoolsJson = & aws cognito-idp list-user-pools --max-results 50 --region us-east-1 --profile $AwsProfile --output json 2>$null
    if ($LASTEXITCODE -eq 0) {
        $userPools = ($userPoolsJson | ConvertFrom-Json).UserPools
        
        if ($userPools.Count -eq 0) {
            Write-Host "❌ Aucun User Pool trouvé. Déployez d'abord le stack AuthStack." -ForegroundColor Red
            exit 1
        }
        
        # Prendre le User Pool le plus récent (dernier créé)
        $latestUserPool = $userPools | Sort-Object CreationDate -Descending | Select-Object -First 1
        $userPoolId = $latestUserPool.Id
        $userPoolName = $latestUserPool.Name
        
        Write-Host "User Pool trouvé: $userPoolName ($userPoolId)" -ForegroundColor Green
    } else {
        throw "Erreur lors de la récupération des User Pools"
    }
} catch {
    Write-Host "❌ Erreur lors de la récupération des User Pools" -ForegroundColor Red
    exit 1
}

# Vérifier si l'utilisateur existe déjà
Write-Host "Vérification de l'existence de l'utilisateur..." -ForegroundColor Yellow
try {
    $existingUserJson = & aws cognito-idp admin-get-user --user-pool-id $userPoolId --username $Username --region us-east-1 --profile $AwsProfile --output json 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "⚠️  L'utilisateur '$Username' existe déjà." -ForegroundColor Yellow
        $overwrite = Read-Host "Voulez-vous le supprimer et le recréer? (o/N)"
        if ($overwrite -eq "o" -or $overwrite -eq "O") {
            Write-Host "Suppression de l'utilisateur existant..." -ForegroundColor Yellow
            & aws cognito-idp admin-delete-user --user-pool-id $userPoolId --username $Username --region us-east-1 --profile $AwsProfile
            if ($LASTEXITCODE -eq 0) {
                Write-Host "✅ Utilisateur existant supprimé" -ForegroundColor Green
            } else {
                Write-Host "❌ Erreur lors de la suppression de l'utilisateur existant" -ForegroundColor Red
                exit 1
            }
        } else {
            Write-Host "Opération annulée." -ForegroundColor Yellow
            exit 0
        }
    }
} catch {
    # L'utilisateur n'existe pas, c'est normal
    Write-Host "L'utilisateur n'existe pas encore, création en cours..." -ForegroundColor Gray
}

# Créer l'utilisateur
Write-Host "Création de l'utilisateur de test..." -ForegroundColor Yellow
try {
    $createUserJson = & aws cognito-idp admin-create-user --user-pool-id $userPoolId --username $Username --user-attributes Name=email,Value=$Email Name=email_verified,Value=true --temporary-password "TempPass123!" --message-action SUPPRESS --region us-east-1 --profile $AwsProfile --output json 2>$null
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Utilisateur créé avec succès" -ForegroundColor Green
        
        # Définir le mot de passe permanent
        Write-Host "Configuration du mot de passe permanent..." -ForegroundColor Yellow
        & aws cognito-idp admin-set-user-password --user-pool-id $userPoolId --username $Username --password $Password --permanent --region us-east-1 --profile $AwsProfile
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ Mot de passe configuré" -ForegroundColor Green
        } else {
            Write-Host "❌ Erreur lors de la configuration du mot de passe" -ForegroundColor Red
            exit 1
        }
    } else {
        throw "Erreur lors de la création de l'utilisateur"
    }
} catch {
    Write-Host "❌ Erreur lors de la création de l'utilisateur" -ForegroundColor Red
    exit 1
}

# Récupérer les informations de l'utilisateur créé
Write-Host "Récupération des informations utilisateur..." -ForegroundColor Yellow
try {
    $userInfoJson = & aws cognito-idp admin-get-user --user-pool-id $userPoolId --username $Username --region us-east-1 --profile $AwsProfile --output json 2>$null
    if ($LASTEXITCODE -eq 0) {
        $userInfo = $userInfoJson | ConvertFrom-Json
        
        Write-Host ""
        Write-Host "✅ Utilisateur de test créé avec succès!" -ForegroundColor Green
        Write-Host ""
        Write-Host "Informations de connexion:" -ForegroundColor Cyan
        Write-Host "User Pool ID: $userPoolId" -ForegroundColor White
        Write-Host "Nom d'utilisateur: $Username" -ForegroundColor White
        Write-Host "Email: $Email" -ForegroundColor White
        Write-Host "Mot de passe: $Password" -ForegroundColor White
        Write-Host "Statut: $($userInfo.UserStatus)" -ForegroundColor White
        Write-Host ""
        Write-Host "Vous pouvez maintenant vous connecter à l'application avec ces identifiants." -ForegroundColor Cyan
        Write-Host "URL de l'application: http://localhost:5173" -ForegroundColor White
    }
} catch {
    Write-Host "⚠️  Utilisateur créé mais impossible de récupérer les détails" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Script terminé." -ForegroundColor Green