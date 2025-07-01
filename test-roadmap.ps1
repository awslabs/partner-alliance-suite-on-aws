# ============================================================================
# SCRIPT DE TEST - FONCTIONNALITÉ ROADMAP
# ============================================================================
# Ce script teste la nouvelle fonctionnalité de roadmap pour les matrices de solutions
# Il utilise le profil AWS "dev" et teste toutes les opérations CRUD

param(
    [string]$Profile = "dev",
    [string]$BaseUrl = "https://your-api-gateway-url.amazonaws.com/dev",
    [string]$MatrixId = ""
)

# Configuration
$Headers = @{
    "Content-Type" = "application/json"
    "Authorization" = "Bearer your-token-here"
}

Write-Host "🚀 Test de la fonctionnalité Roadmap" -ForegroundColor Green
Write-Host "Profile AWS: $Profile" -ForegroundColor Yellow
Write-Host "Base URL: $BaseUrl" -ForegroundColor Yellow

# ============================================================================
# FONCTIONS UTILITAIRES
# ============================================================================

function Write-TestStep {
    param([string]$Message)
    Write-Host "`n📋 $Message" -ForegroundColor Cyan
}

function Write-Success {
    param([string]$Message)
    Write-Host "✅ $Message" -ForegroundColor Green
}

function Write-Error {
    param([string]$Message)
    Write-Host "❌ $Message" -ForegroundColor Red
}

function Invoke-ApiRequest {
    param(
        [string]$Method,
        [string]$Url,
        [object]$Body = $null
    )
    
    try {
        $params = @{
            Uri = $Url
            Method = $Method
            Headers = $Headers
        }
        
        if ($Body) {
            $params.Body = ($Body | ConvertTo-Json -Depth 10)
        }
        
        $response = Invoke-RestMethod @params
        return $response
    }
    catch {
        Write-Error "Erreur API: $($_.Exception.Message)"
        return $null
    }
}

# ============================================================================
# TESTS DE LA ROADMAP
# ============================================================================

# Vérifier qu'un MatrixId est fourni
if (-not $MatrixId) {
    Write-Error "Veuillez fournir un MatrixId avec le paramètre -MatrixId"
    exit 1
}

Write-TestStep "1. Récupération de la matrice existante"
$matrix = Invoke-ApiRequest -Method "GET" -Url "$BaseUrl/solution-matrix/$MatrixId"
if ($matrix) {
    Write-Success "Matrice récupérée: $($matrix.name)"
} else {
    Write-Error "Impossible de récupérer la matrice"
    exit 1
}

Write-TestStep "2. Création d'une roadmap"
$createRoadmapData = @{
    startQuarter = "Q1 2026"
    endQuarter = "Q4 2027"
}

$roadmap = Invoke-ApiRequest -Method "POST" -Url "$BaseUrl/solution-matrix/$MatrixId/roadmap" -Body $createRoadmapData
if ($roadmap) {
    Write-Success "Roadmap créée avec succès"
    Write-Host "Période: $($roadmap.startQuarter) - $($roadmap.endQuarter)" -ForegroundColor White
} else {
    Write-Error "Échec de la création de la roadmap"
    exit 1
}

Write-TestStep "3. Récupération de la roadmap"
$retrievedRoadmap = Invoke-ApiRequest -Method "GET" -Url "$BaseUrl/solution-matrix/$MatrixId/roadmap"
if ($retrievedRoadmap) {
    Write-Success "Roadmap récupérée avec succès"
    Write-Host "Nombre de chantiers: $($retrievedRoadmap.workstreams.Count)" -ForegroundColor White
} else {
    Write-Error "Échec de la récupération de la roadmap"
}

Write-TestStep "4. Création d'un chantier personnalisé"
$createWorkstreamData = @{
    name = "TEST WORKSTREAM"
    color = "#FF5733"
}

$workstream = Invoke-ApiRequest -Method "POST" -Url "$BaseUrl/solution-matrix/$MatrixId/roadmap/workstreams" -Body $createWorkstreamData
if ($workstream) {
    Write-Success "Chantier créé: $($workstream.name)"
    $workstreamId = $workstream.id
} else {
    Write-Error "Échec de la création du chantier"
    $workstreamId = $null
}

if ($workstreamId) {
    Write-TestStep "5. Ajout d'une activité au chantier"
    $createActivityData = @{
        name = "Activité de test"
        startDate = "2026-03-01"
        endDate = "2026-06-30"
    }
    
    $activity = Invoke-ApiRequest -Method "POST" -Url "$BaseUrl/solution-matrix/$MatrixId/roadmap/workstreams/$workstreamId/activities" -Body $createActivityData
    if ($activity) {
        Write-Success "Activité créée: $($activity.name)"
        $activityId = $activity.id
    } else {
        Write-Error "Échec de la création de l'activité"
        $activityId = $null
    }
    
    Write-TestStep "6. Ajout d'un milestone au chantier"
    $createMilestoneData = @{
        name = "Milestone de test"
        date = "2026-04-15"
        metric = "100% completion"
    }
    
    $milestone = Invoke-ApiRequest -Method "POST" -Url "$BaseUrl/solution-matrix/$MatrixId/roadmap/workstreams/$workstreamId/milestones" -Body $createMilestoneData
    if ($milestone) {
        Write-Success "Milestone créé: $($milestone.name)"
        $milestoneId = $milestone.id
    } else {
        Write-Error "Échec de la création du milestone"
        $milestoneId = $null
    }
    
    Write-TestStep "7. Mise à jour de l'activité"
    if ($activityId) {
        $updateActivityData = @{
            name = "Activité de test - Mise à jour"
            endDate = "2026-07-31"
        }
        
        $updatedActivity = Invoke-ApiRequest -Method "PUT" -Url "$BaseUrl/solution-matrix/$MatrixId/roadmap/workstreams/$workstreamId/activities/$activityId" -Body $updateActivityData
        if ($updatedActivity) {
            Write-Success "Activité mise à jour"
        } else {
            Write-Error "Échec de la mise à jour de l'activité"
        }
    }
    
    Write-TestStep "8. Mise à jour du milestone"
    if ($milestoneId) {
        $updateMilestoneData = @{
            metric = "Phase 1 completed"
        }
        
        $updatedMilestone = Invoke-ApiRequest -Method "PUT" -Url "$BaseUrl/solution-matrix/$MatrixId/roadmap/workstreams/$workstreamId/milestones/$milestoneId" -Body $updateMilestoneData
        if ($updatedMilestone) {
            Write-Success "Milestone mis à jour"
        } else {
            Write-Error "Échec de la mise à jour du milestone"
        }
    }
}

Write-TestStep "9. Mise à jour de la configuration de la roadmap"
$updateRoadmapData = @{
    endQuarter = "Q2 2028"
}

$updatedRoadmap = Invoke-ApiRequest -Method "PUT" -Url "$BaseUrl/solution-matrix/$MatrixId/roadmap" -Body $updateRoadmapData
if ($updatedRoadmap) {
    Write-Success "Configuration de la roadmap mise à jour"
    Write-Host "Nouvelle période: $($updatedRoadmap.startQuarter) - $($updatedRoadmap.endQuarter)" -ForegroundColor White
} else {
    Write-Error "Échec de la mise à jour de la roadmap"
}

Write-TestStep "10. Vérification finale de la roadmap"
$finalRoadmap = Invoke-ApiRequest -Method "GET" -Url "$BaseUrl/solution-matrix/$MatrixId/roadmap"
if ($finalRoadmap) {
    Write-Success "Roadmap finale récupérée"
    Write-Host "Chantiers: $($finalRoadmap.workstreams.Count)" -ForegroundColor White
    
    foreach ($ws in $finalRoadmap.workstreams) {
        Write-Host "  - $($ws.name): $($ws.activities.Count) activités, $($ws.milestones.Count) milestones" -ForegroundColor Gray
    }
} else {
    Write-Error "Échec de la récupération finale"
}

# ============================================================================
# TESTS DE NETTOYAGE (OPTIONNEL)
# ============================================================================

Write-TestStep "11. Nettoyage (optionnel)"
$cleanup = Read-Host "Voulez-vous supprimer la roadmap de test? (y/N)"
if ($cleanup -eq "y" -or $cleanup -eq "Y") {
    $deleted = Invoke-ApiRequest -Method "DELETE" -Url "$BaseUrl/solution-matrix/$MatrixId/roadmap"
    if ($deleted -ne $null) {
        Write-Success "Roadmap supprimée avec succès"
    } else {
        Write-Error "Échec de la suppression de la roadmap"
    }
} else {
    Write-Host "Roadmap conservée pour inspection manuelle" -ForegroundColor Yellow
}

Write-Host "`n🎉 Tests terminés!" -ForegroundColor Green
Write-Host "Vérifiez les résultats ci-dessus pour identifier d'éventuels problèmes." -ForegroundColor Yellow

# ============================================================================
# EXEMPLES D'UTILISATION
# ============================================================================

<#
.SYNOPSIS
Script de test pour la fonctionnalité roadmap des matrices de solutions

.DESCRIPTION
Ce script teste toutes les opérations CRUD de la fonctionnalité roadmap :
- Création d'une roadmap
- Gestion des chantiers (workstreams)
- Gestion des activités et milestones
- Mise à jour et suppression

.PARAMETER Profile
Profil AWS à utiliser (par défaut: "dev")

.PARAMETER BaseUrl
URL de base de l'API (doit être configurée selon votre déploiement)

.PARAMETER MatrixId
ID de la matrice de solutions pour laquelle tester la roadmap

.EXAMPLE
.\test-roadmap.ps1 -MatrixId "matrix-123" -Profile "dev"

.EXAMPLE
.\test-roadmap.ps1 -MatrixId "matrix-456" -BaseUrl "https://api.example.com/dev"

.NOTES
Assurez-vous que :
1. Le profil AWS est configuré
2. L'API Gateway est déployé
3. La matrice de solutions existe
4. Les permissions sont correctement configurées
#>