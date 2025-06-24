param(
    [string]$UserPoolId = "us-east-1_bzRl47wtY",
    [string]$ClientId = "2el45jh56tdded4sskm50e6a30"
)

Write-Host "Debug du token JWT Cognito" -ForegroundColor Cyan
Write-Host "===========================" -ForegroundColor Cyan

# Créer un utilisateur de test
$TestUsername = "debuguser-$(Get-Date -Format 'yyyyMMddHHmmss')"
$TestPassword = "TempPass123!"

Write-Host "Creation utilisateur: $TestUsername" -ForegroundColor Yellow

try {
    aws cognito-idp admin-create-user --user-pool-id $UserPoolId --username $TestUsername --temporary-password $TestPassword --message-action SUPPRESS --region us-east-1
    aws cognito-idp admin-set-user-password --user-pool-id $UserPoolId --username $TestUsername --password $TestPassword --permanent --region us-east-1
    
    Write-Host "Utilisateur cree avec succes" -ForegroundColor Green
}
catch {
    Write-Host "Erreur creation utilisateur: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Obtention des tokens..." -ForegroundColor Yellow

try {
    $authResult = aws cognito-idp admin-initiate-auth --user-pool-id $UserPoolId --client-id $ClientId --auth-flow ADMIN_NO_SRP_AUTH --auth-parameters USERNAME=$TestUsername,PASSWORD=$TestPassword --region us-east-1 --output json | ConvertFrom-Json
    
    $accessToken = $authResult.AuthenticationResult.AccessToken
    $idToken = $authResult.AuthenticationResult.IdToken
    
    Write-Host "Access Token obtenu: $($accessToken.Length) caracteres" -ForegroundColor Green
    Write-Host "ID Token obtenu: $($idToken.Length) caracteres" -ForegroundColor Green
    
    Write-Host ""
    Write-Host "=== ACCESS TOKEN ===" -ForegroundColor Magenta
    Write-Host "Debut: $($accessToken.Substring(0, 100))..." -ForegroundColor Cyan
    
    Write-Host ""
    Write-Host "=== ID TOKEN ===" -ForegroundColor Magenta  
    Write-Host "Debut: $($idToken.Substring(0, 100))..." -ForegroundColor Cyan
    
    Write-Host ""
    Write-Host "Test avec Access Token..." -ForegroundColor Yellow
    try {
        $headers = @{
            'Authorization' = "Bearer $accessToken"
            'Content-Type' = 'application/json'
        }
        $response = Invoke-WebRequest -Uri "https://sf9itlnsad.execute-api.us-east-1.amazonaws.com/prod/customer-references" -Method GET -Headers $headers
        Write-Host "Access Token: SUCCESS - Status $($response.StatusCode)" -ForegroundColor Green
    }
    catch {
        Write-Host "Access Token: FAILED - Status $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    }
    
    Write-Host ""
    Write-Host "Test avec ID Token..." -ForegroundColor Yellow
    try {
        $headers = @{
            'Authorization' = "Bearer $idToken"
            'Content-Type' = 'application/json'
        }
        $response = Invoke-WebRequest -Uri "https://sf9itlnsad.execute-api.us-east-1.amazonaws.com/prod/customer-references" -Method GET -Headers $headers
        Write-Host "ID Token: SUCCESS - Status $($response.StatusCode)" -ForegroundColor Green
    }
    catch {
        Write-Host "ID Token: FAILED - Status $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    }
    
    Write-Host ""
    Write-Host "Test avec Authorization header different..." -ForegroundColor Yellow
    try {
        $headers = @{
            'Authorization' = $idToken
            'Content-Type' = 'application/json'
        }
        $response = Invoke-WebRequest -Uri "https://sf9itlnsad.execute-api.us-east-1.amazonaws.com/prod/customer-references" -Method GET -Headers $headers
        Write-Host "ID Token sans Bearer: SUCCESS - Status $($response.StatusCode)" -ForegroundColor Green
    }
    catch {
        Write-Host "ID Token sans Bearer: FAILED - Status $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    }
}
catch {
    Write-Host "Erreur obtention tokens: $($_.Exception.Message)" -ForegroundColor Red
}

# Nettoyage
Write-Host ""
Write-Host "Nettoyage..." -ForegroundColor Blue
try {
    aws cognito-idp admin-delete-user --user-pool-id $UserPoolId --username $TestUsername --region us-east-1
    Write-Host "Utilisateur supprime" -ForegroundColor Green
}
catch {
    Write-Host "Erreur suppression: $($_.Exception.Message)" -ForegroundColor Yellow
}