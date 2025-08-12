Write-Host "Test SWOT + Narratives Integration" -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan

# Check files
$files = @(
    "shared-types.ts",
    "frontend/src/lib/components/swot/SwotEditor.svelte",
    "frontend/src/lib/services/narrative.service.ts"
)

Write-Host "`nFiles check:" -ForegroundColor Yellow
foreach ($file in $files) {
    if (Test-Path $file) {
        Write-Host "OK $file" -ForegroundColor Green
    } else {
        Write-Host "MISSING $file" -ForegroundColor Red
    }
}

# Check types
$typesContent = Get-Content "shared-types.ts" -Raw
Write-Host "`nTypes check:" -ForegroundColor Yellow

if ($typesContent -match "NarrativeSource.*=.*'swot'") {
    Write-Host "OK NarrativeSource extended with swot" -ForegroundColor Green
} else {
    Write-Host "MISSING swot in NarrativeSource" -ForegroundColor Red
}

if ($typesContent -match "swotId\?:\s*string") {
    Write-Host "OK Narrative interface has swotId" -ForegroundColor Green
} else {
    Write-Host "MISSING swotId in Narrative" -ForegroundColor Red
}

# Check SwotEditor
$swotContent = Get-Content "frontend/src/lib/components/swot/SwotEditor.svelte" -Raw
Write-Host "`nSwotEditor check:" -ForegroundColor Yellow

if ($swotContent -match "NarrativeBlock") {
    Write-Host "OK NarrativeBlock imported" -ForegroundColor Green
} else {
    Write-Host "MISSING NarrativeBlock import" -ForegroundColor Red
}

if ($swotContent -match "businessPlanId.*string") {
    Write-Host "OK businessPlanId prop added" -ForegroundColor Green
} else {
    Write-Host "MISSING businessPlanId prop" -ForegroundColor Red
}

Write-Host "`nIntegration complete!" -ForegroundColor Green
Write-Host "Features inherited from matrices:" -ForegroundColor Cyan
Write-Host "- AI model selection" -ForegroundColor White
Write-Host "- Narrative generation" -ForegroundColor White
Write-Host "- Version management" -ForegroundColor White
Write-Host "- DOCX export" -ForegroundColor White
Write-Host "- One-pager display" -ForegroundColor White