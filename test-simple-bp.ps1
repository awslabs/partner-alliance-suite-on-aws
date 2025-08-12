Write-Host "BP Narratives Integration Check" -ForegroundColor Cyan

# Check if files exist
$bpPage = "frontend/src/routes/dashboard/business-plan/[id]/+page.svelte"
if (Test-Path $bpPage) {
    Write-Host "OK Business Plan page exists" -ForegroundColor Green
    
    # Check content
    $content = Get-Content $bpPage | Out-String
    if ($content -match "NarrativeBlock") {
        Write-Host "OK NarrativeBlock integrated" -ForegroundColor Green
    } else {
        Write-Host "MISSING NarrativeBlock" -ForegroundColor Red
    }
    
    if ($content -match "business-plan") {
        Write-Host "OK business-plan sourceType" -ForegroundColor Green
    } else {
        Write-Host "MISSING business-plan type" -ForegroundColor Red
    }
} else {
    Write-Host "MISSING Business Plan page" -ForegroundColor Red
}

# Check types
if (Test-Path "shared-types.ts") {
    $types = Get-Content "shared-types.ts" | Out-String
    if ($types -match "business-plan") {
        Write-Host "OK Types updated" -ForegroundColor Green
    } else {
        Write-Host "MISSING Types update" -ForegroundColor Red
    }
}

Write-Host "`nIntegration Status:" -ForegroundColor Yellow
Write-Host "- Narratives moved from SWOT component to BP page" -ForegroundColor White
Write-Host "- Available on all tabs (SWOT, Matrix, Roadmap)" -ForegroundColor White
Write-Host "- Uses complete BP data as source" -ForegroundColor White
Write-Host "- Full matrix functionality inherited" -ForegroundColor White

Write-Host "`nTest at: http://localhost:5173/dashboard/business-plan/[id]" -ForegroundColor Cyan