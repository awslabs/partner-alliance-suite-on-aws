# Script de nettoyage des ressources AWS en mode RETAIN
# Usage: .\scripts\clean-retained-resources.ps1 [aws-profile]

param(
    [string]$AwsProfile = "dev"
)

$ErrorActionPreference = "Stop"

Write-Host "Nettoyage des ressources AWS en mode RETAIN" -ForegroundColor Green
Write-Host "Profil AWS: $AwsProfile" -ForegroundColor Cyan

# Configuration du profil AWS
$env:AWS_PROFILE = $AwsProfile

# Vérifier la configuration AWS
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
    exit 1
}

Write-Host ""
Write-Host "⚠️  ATTENTION: Ce script va supprimer définitivement les ressources suivantes:" -ForegroundColor Red
Write-Host "- Tous les User Pools Cognito" -ForegroundColor Yellow
Write-Host "- Tous les domaines Cognito" -ForegroundColor Yellow
Write-Host "- Toutes les tables DynamoDB" -ForegroundColor Yellow
Write-Host ""

$confirmation = Read-Host "Êtes-vous sûr de vouloir continuer? (tapez 'OUI' pour confirmer)"
if ($confirmation -ne "OUI") {
    Write-Host "Opération annulée." -ForegroundColor Yellow
    exit 0
}

Write-Host ""
Write-Host "Début du nettoyage..." -ForegroundColor Green

# 1. Supprimer les User Pools Cognito
Write-Host "1. Suppression des User Pools Cognito..." -ForegroundColor Cyan
try {
    $userPoolsJson = & aws cognito-idp list-user-pools --max-results 50 --region us-east-1 --profile $AwsProfile --output json 2>$null
    if ($LASTEXITCODE -eq 0) {
        $userPools = ($userPoolsJson | ConvertFrom-Json).UserPools
        
        if ($userPools.Count -gt 0) {
            foreach ($pool in $userPools) {
                Write-Host "  Suppression du User Pool: $($pool.Name) ($($pool.Id))" -ForegroundColor White
                
                # Supprimer d'abord le domaine s'il existe
                try {
                    $domainJson = & aws cognito-idp describe-user-pool-domain --domain $pool.Id --region us-east-1 --profile $AwsProfile --output json 2>$null
                    if ($LASTEXITCODE -eq 0) {
                        Write-Host "    Suppression du domaine Cognito..." -ForegroundColor Gray
                        & aws cognito-idp delete-user-pool-domain --domain $pool.Id --region us-east-1 --profile $AwsProfile 2>$null
                    }
                } catch {
                    # Domaine n'existe pas, continuer
                }
                
                # Supprimer le User Pool
                & aws cognito-idp delete-user-pool --user-pool-id $pool.Id --region us-east-1 --profile $AwsProfile
                if ($LASTEXITCODE -eq 0) {
                    Write-Host "    ✅ User Pool supprimé" -ForegroundColor Green
                } else {
                    Write-Host "    ❌ Erreur lors de la suppression du User Pool" -ForegroundColor Red
                }
            }
        } else {
            Write-Host "  Aucun User Pool trouvé" -ForegroundColor Gray
        }
    }
} catch {
    Write-Host "  ❌ Erreur lors de la récupération des User Pools" -ForegroundColor Red
}

# 2. Supprimer les tables DynamoDB
Write-Host ""
Write-Host "2. Suppression des tables DynamoDB..." -ForegroundColor Cyan
try {
    $tablesJson = & aws dynamodb list-tables --region us-east-1 --profile $AwsProfile --output json 2>$null
    if ($LASTEXITCODE -eq 0) {
        $tables = ($tablesJson | ConvertFrom-Json).TableNames
        
        # Filtrer les tables de notre application
        $appTables = $tables | Where-Object {
            $_ -eq "CustomerReferences" -or
            $_ -eq "PackagedOfferings" -or
            $_ -eq "APNDesignations" -or
            $_ -eq "SolutionMatrix" -or
            $_ -eq "CVP"
        }
        
        if ($appTables.Count -gt 0) {
            foreach ($table in $appTables) {
                Write-Host "  Suppression de la table: $table" -ForegroundColor White
                & aws dynamodb delete-table --table-name $table --region us-east-1 --profile $AwsProfile
                if ($LASTEXITCODE -eq 0) {
                    Write-Host "    ✅ Table supprimée" -ForegroundColor Green
                } else {
                    Write-Host "    ❌ Erreur lors de la suppression de la table" -ForegroundColor Red
                }
            }
        } else {
            Write-Host "  Aucune table d'application trouvée" -ForegroundColor Gray
        }
    }
} catch {
    Write-Host "  ❌ Erreur lors de la récupération des tables DynamoDB" -ForegroundColor Red
}

# 3. Attendre que les suppressions se terminent
Write-Host ""
Write-Host "3. Attente de la finalisation des suppressions..." -ForegroundColor Cyan
Write-Host "  Attente de 30 secondes pour que les suppressions se propagent..." -ForegroundColor Gray
Start-Sleep -Seconds 30

Write-Host ""
Write-Host "✅ Nettoyage terminé!" -ForegroundColor Green
Write-Host ""
Write-Host "Vous pouvez maintenant redéployer vos stacks CDK sans conflit." -ForegroundColor Cyan
Write-Host "Commande suggérée: cdk deploy --all --profile $AwsProfile --require-approval never" -ForegroundColor White