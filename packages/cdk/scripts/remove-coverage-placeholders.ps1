# Script pour supprimer les tests placeholders de coverage
$files = Get-ChildItem -Path "test" -Recurse -Filter "*.test.ts" | Where-Object { (Get-Content $_.FullName -Raw) -match "expect\(true\)\.toBe\(false\)" }

$totalRemoved = 0

foreach ($file in $files) {
    Write-Host "Processing: $($file.Name)" -ForegroundColor Cyan
    
    $content = Get-Content $file.FullName -Raw
    $originalLength = $content.Length
    
    $pattern = '(?s)  describe\(''Coverage Placeholders - Auto-generated''.*?\n  \}\);\n'
    
    if ($content -match $pattern) {
        $replacement = "  // Coverage Placeholders supprimés - voir COVERAGE-IMPROVEMENTS-2025-10-20.md" + [Environment]::NewLine
        $content = $content -replace $pattern, $replacement
        
        Set-Content -Path $file.FullName -Value $content -NoNewline
        
        $newLength = $content.Length
        $removed = $originalLength - $newLength
        $totalRemoved += $removed
        
        Write-Host "  OK Removed $removed characters" -ForegroundColor Green
    } else {
        Write-Host "  WARNING No placeholder section found" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "========================================"
Write-Host "Total removed: $totalRemoved characters from $($files.Count) files"
Write-Host "========================================"
