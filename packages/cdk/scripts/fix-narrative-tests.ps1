# Script pour corriger les tests narrative-generation qui manquent le deuxième mock
$file = "test/domains/narratives/services/narrative-generation.service.test.ts"
$content = Get-Content $file -Raw

# Pattern pour trouver les tests qui ont besoin de correction
$pattern = '(it\(''should detect missing (?:SWOT analysis|weaknesses|opportunities|threats|items without action plans|strengths)'', async \(\) => \{[\s\S]*?)(vi\.mocked\(sourceDataService\.getSourceData\)\.mockResolvedValueOnce\()(\{[\s\S]*?\}\);)([\s\S]*?const result = await service\.generateNarrativeWithMissingElementsDetection)'

# Remplacer par le pattern avec deux mocks
$replacement = '$1$2$3' + [Environment]::NewLine + '      vi.mocked(sourceDataService.getSourceData).mockResolvedValueOnce($3' + [Environment]::NewLine + '$4'

$newContent = $content -replace $pattern, $replacement

Set-Content -Path $file -Value $newContent -NoNewline

Write-Host "Tests corrigés avec succès!" -ForegroundColor Green
