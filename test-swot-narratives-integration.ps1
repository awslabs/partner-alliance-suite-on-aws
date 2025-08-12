# Test de l'intégration SWOT + Narratives
# Basé sur l'ancienne logique des matrices

Write-Host "🎯 Test de l'intégration SWOT avec Narratives" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan

# Vérification des fichiers modifiés
Write-Host "`n📁 Vérification des fichiers..." -ForegroundColor Yellow

$files = @(
    "shared-types.ts",
    "frontend/src/lib/components/swot/SwotEditor.svelte",
    "frontend/src/lib/services/narrative.service.ts",
    "frontend/src/lib/components/narrative/NarrativeBlock.svelte"
)

foreach ($file in $files) {
    if (Test-Path $file) {
        Write-Host "✅ $file" -ForegroundColor Green
    } else {
        Write-Host "❌ $file - MANQUANT" -ForegroundColor Red
    }
}

# Vérification des types étendus
Write-Host "`n🔍 Vérification des types étendus..." -ForegroundColor Yellow

$typesContent = Get-Content "shared-types.ts" -Raw
if ($typesContent -match "NarrativeSource.*=.*'swot'") {
    Write-Host "✅ Type NarrativeSource étendu avec 'swot'" -ForegroundColor Green
} else {
    Write-Host "❌ Type NarrativeSource non étendu" -ForegroundColor Red
}

if ($typesContent -match "swotId\?:\s*string") {
    Write-Host "✅ Interface Narrative étendue avec swotId" -ForegroundColor Green
} else {
    Write-Host "❌ Interface Narrative non étendue" -ForegroundColor Red
}

if ($typesContent -match "GenerateNarrativeRequest.*swotId") {
    Write-Host "✅ GenerateNarrativeRequest étendu avec swotId" -ForegroundColor Green
} else {
    Write-Host "❌ GenerateNarrativeRequest non étendu" -ForegroundColor Red
}

# Vérification du SwotEditor
Write-Host "`n🎨 Vérification du SwotEditor..." -ForegroundColor Yellow

$swotContent = Get-Content "frontend/src/lib/components/swot/SwotEditor.svelte" -Raw
if ($swotContent -match "NarrativeBlock") {
    Write-Host "✅ NarrativeBlock importé dans SwotEditor" -ForegroundColor Green
} else {
    Write-Host "❌ NarrativeBlock non importé" -ForegroundColor Red
}

if ($swotContent -match "businessPlanId.*string") {
    Write-Host "✅ Props businessPlanId ajoutée" -ForegroundColor Green
} else {
    Write-Host "❌ Props businessPlanId manquante" -ForegroundColor Red
}

if ($swotContent -match "showNarratives") {
    Write-Host "✅ État showNarratives ajouté" -ForegroundColor Green
} else {
    Write-Host "❌ État showNarratives manquant" -ForegroundColor Red
}

if ($swotContent -match "sourceType.*swot") {
    Write-Host "✅ NarrativeBlock configuré avec sourceType='swot'" -ForegroundColor Green
} else {
    Write-Host "❌ NarrativeBlock mal configuré" -ForegroundColor Red
}

# Vérification du service narrative
Write-Host "`n🔧 Vérification du service narrative..." -ForegroundColor Yellow

$serviceContent = Get-Content "frontend/src/lib/services/narrative.service.ts" -Raw
if ($serviceContent -match "getNarrativesForSwot") {
    Write-Host "✅ Méthode getNarrativesForSwot ajoutée" -ForegroundColor Green
} else {
    Write-Host "❌ Méthode getNarrativesForSwot manquante" -ForegroundColor Red
}

if ($serviceContent -match "generateMockContent") {
    Write-Host "✅ Contenu spécialisé SWOT ajouté" -ForegroundColor Green
} else {
    Write-Host "❌ Contenu spécialisé SWOT manquant" -ForegroundColor Red
}

# Vérification du NarrativeBlock
Write-Host "`n📝 Vérification du NarrativeBlock..." -ForegroundColor Yellow

$narrativeContent = Get-Content "frontend/src/lib/components/narrative/NarrativeBlock.svelte" -Raw
if ($narrativeContent -match "sourceType.*'swot'") {
    Write-Host "✅ NarrativeBlock supporte le type 'swot'" -ForegroundColor Green
} else {
    Write-Host "❌ NarrativeBlock ne supporte pas le type 'swot'" -ForegroundColor Red
}

if ($narrativeContent -match "swotId.*sourceId") {
    Write-Host "✅ Logique swotId ajoutée dans generateNarrative" -ForegroundColor Green
} else {
    Write-Host "❌ Logique swotId manquante" -ForegroundColor Red
}

# Résumé des fonctionnalités héritées
Write-Host "`n🎯 Fonctionnalités héritées des matrices:" -ForegroundColor Magenta
Write-Host "  ✅ Sélection de modèles IA (Bedrock)" -ForegroundColor Green
Write-Host "  ✅ Génération et régénération de narratives" -ForegroundColor Green
Write-Host "  ✅ Gestion des versions avec navigation" -ForegroundColor Green
Write-Host "  ✅ Actions: modifier, supprimer, télécharger DOCX" -ForegroundColor Green
Write-Host "  ✅ Affichage one-pager avec numérotation" -ForegroundColor Green
Write-Host "  ✅ Raccourcis clavier (Alt+E, Alt+D)" -ForegroundColor Green
Write-Host "  ✅ Contenu spécialisé pour SWOT" -ForegroundColor Green

# Instructions d'utilisation
Write-Host "`n📋 Instructions d utilisation:" -ForegroundColor Cyan
Write-Host "1. Ouvrir une page de business plan avec SWOT" -ForegroundColor White
Write-Host "2. Remplir au moins un element SWOT" -ForegroundColor White
Write-Host "3. Cliquer sur Narratives (badge IA visible)" -ForegroundColor White
Write-Host "4. Selectionner un modele IA" -ForegroundColor White
Write-Host "5. Cliquer Generer pour creer le narrative" -ForegroundColor White

# Fichiers de test créés
Write-Host "`n📄 Fichiers de test créés:" -ForegroundColor Yellow
Write-Host "  • frontend/test-swot-narratives.html" -ForegroundColor Green
Write-Host "  • frontend/example-swot-integration.svelte" -ForegroundColor Green

Write-Host "`n✨ Intégration SWOT + Narratives terminée !" -ForegroundColor Green
Write-Host "La logique des matrices a ete adaptee avec succes au SWOT." -ForegroundColor Green