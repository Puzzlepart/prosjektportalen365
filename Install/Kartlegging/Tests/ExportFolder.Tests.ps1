# Assert-PP365ExportFolder: an export is never written in prosjektportalen365, and in another git
# repo only to a folder git ignores. Uses real git repos in the temp folder.

. (Join-Path $PSScriptRoot 'TestHarness.ps1')
Import-Module (Join-Path $PSScriptRoot '../Kartlegging.psd1') -Force

if (-not (Get-Command git -CommandType Application -ErrorAction SilentlyContinue)) {
    Write-Host '  Hoppet over: git finnes ikke.' -ForegroundColor Yellow
    Complete-Tests
}

function Assert-ExportFolder {
    param([string]$Path)
    & (Get-Module Kartlegging) { param($p) Assert-PP365ExportFolder -Path $p } $Path
}

function New-GitRepo {
    param([string]$Ignore)
    $folder = New-TestFolder
    & git -C $folder init --quiet 2>&1 | Out-Null
    if ($Ignore) { Set-Content -LiteralPath (Join-Path $folder '.gitignore') -Value $Ignore }
    $folder
}

Test-Case 'En mappe utenfor git godtas' {
    $folder = New-TestFolder
    $target = Join-Path $folder 'Eksport'
    Assert-Equal ([System.IO.Path]::GetFullPath($target)) (Assert-ExportFolder $target) 'Full sti tilbake'
}

Test-Case 'En mappe i et git-repo som ikke er ignorert, stoppes' {
    $repo = New-GitRepo
    Assert-Throws { Assert-ExportFolder (Join-Path $repo 'Eksport') } 'git ignorerer den ikke' 'Ikke ignorert'
}

Test-Case 'En ignorert mappe godtas, også før den finnes og dypere ned' {
    $repo = New-GitRepo -Ignore 'Oppgradering/Eksport/'
    Assert-ExportFolder (Join-Path $repo 'Oppgradering/Eksport') | Out-Null
    Assert-ExportFolder (Join-Path $repo 'Oppgradering/Eksport/prod/2026') | Out-Null
    New-Item -ItemType Directory -Path (Join-Path $repo 'Oppgradering/Eksport') -Force | Out-Null
    Assert-ExportFolder (Join-Path $repo 'Oppgradering/Eksport') | Out-Null
    Assert-Throws { Assert-ExportFolder (Join-Path $repo 'Oppgradering') } 'git ignorerer den ikke' 'Mappen over den ignorerte er ikke ignorert'
}

Test-Case 'prosjektportalen365 stoppes, også i en ignorert mappe' {
    $repoRoot = (& git -C $PSScriptRoot rev-parse --show-toplevel).Trim()
    Assert-Throws { Assert-ExportFolder (Join-Path $repoRoot '.dist/kartlegging') } 'prosjektportalen365-repoet' 'Dette repoet'
}

Test-Case 'En annen klone av prosjektportalen365 stoppes' {
    $repo = New-GitRepo -Ignore 'Eksport/'
    Set-Content -LiteralPath (Join-Path $repo 'rush.json') -Value '{}'
    New-Item -ItemType Directory -Path (Join-Path $repo 'Templates/Portfolio') -Force | Out-Null
    Set-Content -LiteralPath (Join-Path $repo 'Templates/Portfolio/Portfolio.xml') -Value '<x/>'
    Assert-Throws { Assert-ExportFolder (Join-Path $repo 'Eksport') } 'prosjektportalen365-repoet' 'En klone'
}

Complete-Tests
