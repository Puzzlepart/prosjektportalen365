# The PP365 standard per version and language, built from the sources at the git tag (decided
# 2026-12-04), and the history of the resource texts across all tags. Only read-only git commands:
# rev-parse, tag --list, cat-file -e, archive and show (Tests/Safety.Tests.ps1 checks that).

$script:ProjectTemplateNames = @{
    'nb-NO' = @{ Project = 'Standardmal'; Program = 'Programmal'; Parent = 'Overordnet' }
    'en-US' = @{ Project = 'DefaultTemplate'; Program = 'ProgramTemplate'; Parent = 'ParentTemplate' }
}

function Get-PP365DefaultCacheFolder {
    Join-Path ([Environment]::GetFolderPath('UserProfile')) '.pp365/kartlegging'
}

# The prosjektportalen365 clone the standard is read from: -Repo, or the repo the tool is in.
function Get-PP365SourceRepo {
    param([string]$Repo)
    $start = if ($Repo) { $Repo } else { $script:ToolRoot }
    if (-not (Test-PP365GitAvailable)) { throw 'git finnes ikke. Standarden leses fra git-taggene i en klone av prosjektportalen365.' }
    $root = Get-PP365GitRoot -Directory $start
    if (-not $root -or -not (Test-PP365SourceRepo -Root $root)) {
        throw "Fant ikke en klone av prosjektportalen365 ($start). Gi stien med -Repo."
    }
    $root
}

function Get-PP365VersionTags {
    param([string]$Repo)
    @(& git -C $Repo tag --list 'v*' 2>$null | ForEach-Object {
            if ($_ -match '^v(\d+\.\d+\.\d+)$') { [pscustomobject]@{ Tag = $_; Version = [version]$Matches[1] } }
        } | Sort-Object Version)
}

function Test-PP365TagPath {
    param([string]$Repo, [string]$Tag, [string]$Path)
    & git -C $Repo cat-file -e "$($Tag):$Path" 2>$null
    $LASTEXITCODE -eq 0
}

# Writes the given folders at the tag to a new temp folder and gives back its path.
function Export-PP365TagFiles {
    param([string]$Repo, [string]$Tag, [string[]]$Paths)
    $existing = @($Paths | Where-Object { Test-PP365TagPath -Repo $Repo -Tag $Tag -Path $_ })
    if ($existing.Count -eq 0) { throw "Taggen $Tag har ingen av $($Paths -join ', ')." }
    $folder = Join-Path ([System.IO.Path]::GetTempPath()) "kartlegging-$($Tag)-$([guid]::NewGuid().ToString('N').Substring(0, 8))"
    New-Item -ItemType Directory -Path $folder -Force | Out-Null
    $archive = Join-Path $folder 'tag.tar'
    & git -C $Repo archive --format=tar -o $archive $Tag -- @existing 2>$null
    if ($LASTEXITCODE -ne 0) { throw "git archive feilet for $Tag." }
    & tar -xf $archive -C $folder 2>$null
    if ($LASTEXITCODE -ne 0) { throw "Kunne ikke pakke ut $archive." }
    Remove-Item -LiteralPath $archive -Force
    $folder
}

<#
.SYNOPSIS
    Lager modellen av standarden i en versjon og et språk, fra kildene ved git-taggen.

.DESCRIPTION
    Leser hubmalen (Templates/Portfolio) med xi:include og ressurstokens løst opp, prosjektmalene
    (Templates/JsonTemplates) og termsettene (Templates/Taxonomy) ved taggen v<versjon>. Resultatet
    legges i en buffer og brukes igjen neste gang.

.PARAMETER Version
    Versjonen, for eksempel 1.10.0. Taggen v1.10.0 må finnes i klonen (git fetch --tags).

.PARAMETER Language
    nb-NO eller en-US.

.PARAMETER Repo
    En klone av prosjektportalen365. Standard er repoet verktøyet ligger i.

.PARAMETER CacheFolder
    Bufferen. Standard er ~/.pp365/kartlegging.

.PARAMETER Force
    Lager modellen på nytt selv om den finnes i bufferen.
#>
function New-PP365Baseline {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string]$Version,
        [ValidateSet('nb-NO', 'en-US')][string]$Language = 'nb-NO',
        [string]$Repo,
        [string]$CacheFolder = (Get-PP365DefaultCacheFolder),
        [switch]$Force
    )
    $version = ConvertTo-PP365Version $Version
    if (-not $version) { throw "«$Version» er ikke en versjon." }
    $cacheFile = Join-Path $CacheFolder "baseline-$version-$Language.json"
    if (-not $Force -and (Test-Path -LiteralPath $cacheFile)) {
        $cached = Get-Content -Raw -LiteralPath $cacheFile | ConvertFrom-Json -AsHashtable -Depth 64
        if ($cached.source.tool -eq (Get-PP365ToolVersion)) { return $cached }
    }
    $root = Get-PP365SourceRepo -Repo $Repo
    $tag = "v$version"
    & git -C $root rev-parse --verify --quiet "refs/tags/$tag" *> $null
    if ($LASTEXITCODE -ne 0) { throw "Taggen $tag finnes ikke i $root. Hent taggene med git fetch --tags." }
    $commit = "$(& git -C $root rev-parse "$tag^{commit}" 2>$null)".Trim()

    $folder = Export-PP365TagFiles -Repo $root -Tag $tag -Paths @('Templates/Portfolio', 'Templates/JsonTemplates', 'Templates/Taxonomy')
    try {
        $fileLanguage = $script:ResxFileLanguages[$Language]
        $resxPath = Join-Path $folder "Templates/Portfolio/Resources.$fileLanguage.resx"
        if (-not (Test-Path -LiteralPath $resxPath)) { throw "Taggen $tag har ikke Resources.$fileLanguage.resx." }
        $resx = ConvertFrom-PP365ResxText (Get-Content -Raw -LiteralPath $resxPath)
        Add-PP365ListUrlAliases -Resx $resx

        $model = New-PP365EmptyModel -Kind 'standard' -Source ([ordered]@{ version = $version; language = $Language; tag = $tag; commit = $commit })
        $structure = ConvertFrom-PP365TemplateDocument -Document (Read-PP365TemplateXml -Path (Join-Path $folder 'Templates/Portfolio/Portfolio.xml')) -Resx $resx
        Merge-PP365Structure -Model $model -Structure $structure

        foreach ($type in 'Project', 'Program', 'Parent') {
            $path = Join-Path $folder "Templates/JsonTemplates/_JsonTemplate$type.json"
            if (-not (Test-Path -LiteralPath $path)) { continue }
            $info = Read-PP365JsonTemplateInfo -Text (Get-Content -Raw -LiteralPath $path) -Resx $resx
            $info.type = $type
            $model.files["ProjectTemplates/$($script:ProjectTemplateNames[$Language][$type]).txt"] = $info
        }

        $taxonomy = Join-Path $folder 'Templates/Taxonomy/Taxonomy.xml'
        if (Test-Path -LiteralPath $taxonomy) {
            $model.termSets = @((ConvertFrom-PP365TemplateDocument -Document (Read-PP365TemplateXml -Path $taxonomy) -Resx $resx).termSets)
        }
    }
    finally {
        Remove-Item -LiteralPath $folder -Recurse -Force -ErrorAction SilentlyContinue
    }
    Write-PP365Json -InputObject $model -Path $cacheFile
    # Read back, so a fresh model and a cached one have the same types.
    Get-Content -Raw -LiteralPath $cacheFile | ConvertFrom-Json -AsHashtable -Depth 64
}

<#
    Every value each resource key has had, per language, from the first tag to -UpTo. A value on a
    hub that is not the standard in the hub's version may be the standard in an older one: a site
    created on 1.4 keeps the 1.4 texts.
#>
function Get-PP365ResxHistory {
    param([string]$Repo, [Parameter(Mandatory)][string]$UpTo, [string]$CacheFolder = (Get-PP365DefaultCacheFolder))
    $upTo = [version](ConvertTo-PP365Version $UpTo)
    $cacheFile = Join-Path $CacheFolder "resx-history-$upTo.json"
    if (Test-Path -LiteralPath $cacheFile) { return (Get-Content -Raw -LiteralPath $cacheFile | ConvertFrom-Json -AsHashtable -Depth 16) }
    $root = Get-PP365SourceRepo -Repo $Repo
    $history = [ordered]@{ upTo = "$upTo"; languages = [ordered]@{} }
    $encoding = [Console]::OutputEncoding
    [Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
    try {
    foreach ($language in $script:SupportedLanguages) {
        $keys = @{}
        $fileLanguage = $script:ResxFileLanguages[$language]
        foreach ($tag in @(Get-PP365VersionTags -Repo $root | Where-Object { $_.Version -le $upTo })) {
            $text = (& git -C $root show "$($tag.Tag):Templates/Portfolio/Resources.$fileLanguage.resx" 2>$null) -join "`n"
            if (($LASTEXITCODE -ne 0 -or -not $text) -and $language -eq 'nb-NO') {
                # 1.0.3 to 1.2.2 had one resource file, without the Resources prefix.
                $text = (& git -C $root show "$($tag.Tag):Templates/Portfolio/no-NB.resx" 2>$null) -join "`n"
            }
            if ($LASTEXITCODE -ne 0 -or -not $text) {
                # Before 1.2.3 the texts were in the templates themselves, in Norwegian only.
                $resx = if ($language -eq 'nb-NO') { Get-PP365TemplateTexts -Repo $root -Tag $tag.Tag } else { $null }
                if (-not $resx) { continue }
            }
            else {
                try { $resx = ConvertFrom-PP365ResxText $text } catch { continue }
            }
            foreach ($name in $resx.Keys) {
                $value = $resx[$name]
                if (-not $value -or $value.Contains('{resource:')) { continue }
                if (-not $keys.ContainsKey($name)) { $keys[$name] = [System.Collections.Generic.List[object]]::new() }
                $last = if ($keys[$name].Count -gt 0) { $keys[$name][$keys[$name].Count - 1] } else { $null }
                if ($last -and $last.value -ceq $value) { $last.to = "$($tag.Version)" }
                else { $keys[$name].Add([ordered]@{ value = $value; from = "$($tag.Version)"; to = "$($tag.Version)" }) }
            }
        }
        $sorted = [ordered]@{}
        foreach ($name in ($keys.Keys | Sort-Object)) { $sorted[$name] = @($keys[$name]) }
        $history.languages[$language] = $sorted
    }
    }
    finally { [Console]::OutputEncoding = $encoding }
    Write-PP365Json -InputObject $history -Path $cacheFile
    Get-Content -Raw -LiteralPath $cacheFile | ConvertFrom-Json -AsHashtable -Depth 16
}

# The texts of a tag from before the resource files: a column's DisplayName and Description under the
# names the resource files later got (SiteFields_<name>_DisplayName), and other titles under the file
# they are in. A table like a resource file.
function Get-PP365TemplateTexts {
    param([string]$Repo, [string]$Tag)
    if (-not (Test-PP365TagPath -Repo $Repo -Tag $Tag -Path 'Templates')) { return $null }
    $folder = Export-PP365TagFiles -Repo $Repo -Tag $Tag -Paths @('Templates')
    try {
        $table = [System.Collections.Generic.Dictionary[string, string]]::new([System.StringComparer]::Ordinal)
        foreach ($file in @(Get-ChildItem -LiteralPath $folder -Recurse -File -Include '*.xml', '*.json', '*.txt')) {
            $text = Get-Content -Raw -LiteralPath $file.FullName
            foreach ($field in [regex]::Matches($text, '<Field\s[^>]*>')) {
                $name = [regex]::Match($field.Value, '\sName="([^"]+)"').Groups[1].Value
                if (-not $name) { continue }
                foreach ($attribute in 'DisplayName', 'Description') {
                    $value = [regex]::Match($field.Value, "\s$attribute=`"([^`"]*)`"").Groups[1].Value
                    if ($value) { $table["SiteFields_$($name)_$attribute"] = [System.Net.WebUtility]::HtmlDecode($value) }
                }
            }
            $index = 0
            foreach ($match in [regex]::Matches($text, '(?:\sTitle="([^"]+)"|"Title"\s*:\s*"([^"]+)")')) {
                $value = if ($match.Groups[1].Success) { [System.Net.WebUtility]::HtmlDecode($match.Groups[1].Value) } else { $match.Groups[2].Value }
                $table["(mal)$($file.Name)#$((++$index))"] = $value
            }
        }
        , $table
    }
    finally {
        Remove-Item -LiteralPath $folder -Recurse -Force -ErrorAction SilentlyContinue
    }
}

# A table from a value to where it was a standard text: { key, from, to }. Built once per history.
function Get-PP365StandardValueIndex {
    param($History, [string]$Language)
    $index = @{}
    $languages = if ($Language) { @($Language) } else { @($History.languages.Keys) }
    foreach ($lang in $languages) {
        $keys = $History.languages[$lang]
        foreach ($name in $keys.Keys) {
            foreach ($entry in @($keys[$name])) {
                $text = "$($entry.value)".Trim()
                if (-not $index.ContainsKey($text)) { $index[$text] = [ordered]@{ key = $name; from = $entry.from; to = $entry.to; language = $lang } }
            }
        }
    }
    $index
}
