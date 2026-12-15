# Shared helpers: where the tool and its data are, JSON output, and the progress lines.

$script:ToolRoot = Split-Path -Parent $PSScriptRoot

# The same app as the default in Install.ps1, so a manifest without clientId logs in like the installer.
$script:DefaultClientId = 'da6c31a6-b557-4ac3-9994-7315da06ea3a'

$script:SupportedLanguages = @('nb-NO', 'en-US')
$script:WebLanguages = @{ 1044 = 'nb-NO'; 1033 = 'en-US' }

function Get-PP365ToolVersion {
    (Import-PowerShellDataFile -Path (Join-Path $script:ToolRoot 'Kartlegging.psd1')).ModuleVersion
}

function Get-PP365ConfigLists {
    if (-not $script:ConfigLists) {
        $script:ConfigLists = Get-Content -Raw -LiteralPath (Join-Path $script:ToolRoot 'Data/config-lists.json') | ConvertFrom-Json
    }
    $script:ConfigLists
}

function Write-PP365Json {
    param(
        [Parameter(Mandatory)][AllowNull()]$InputObject,
        [Parameter(Mandatory)][string]$Path
    )
    $directory = Split-Path -Parent $Path
    if (-not (Test-Path -LiteralPath $directory)) { New-Item -ItemType Directory -Path $directory -Force | Out-Null }
    ConvertTo-Json -InputObject $InputObject -Depth 32 | Set-Content -LiteralPath $Path -Encoding utf8NoBOM
}

# A value from a list item's FieldValues. The real collection is a Dictionary, whose indexer throws
# on a missing key.
function Get-PP365FieldValue {
    param($Item, [string]$Name)
    if ($Item.FieldValues.ContainsKey($Name)) { return $Item.FieldValues[$Name] }
    $null
}

function Test-PP365Empty {
    param($Value)
    if ($null -eq $Value) { return $true }
    if ($Value -is [string]) { return $Value -eq '' }
    if ($Value -is [System.Collections.ICollection]) { return $Value.Count -eq 0 }
    $false
}

# Runs one part of an export, prints «<label> ... ok» or the error, and records the outcome. The
# action runs in a child scope and sees the caller's variables, so the parameter names here are
# chosen not to shadow them; state is shared through the $ExportState hashtable.
function Invoke-PP365Part {
    param(
        [Parameter(Mandatory)][string]$PartKey,
        [Parameter(Mandatory)][string]$PartLabel,
        [Parameter(Mandatory)][scriptblock]$PartAction,
        [Parameter(Mandatory)][System.Collections.IDictionary]$PartState
    )
    Write-Host "  $PartLabel ... " -NoNewline
    try {
        $note = & $PartAction
        $PartState.parts[$PartKey] = 'ok'
        Write-Host "ok$(if ($note) { " ($note)" })" -ForegroundColor Green
        return $true
    }
    catch {
        $PartState.parts[$PartKey] = 'failed'
        $PartState.errors.Add([ordered]@{ part = $PartKey; message = $_.Exception.Message })
        Write-Host "feilet: $($_.Exception.Message)" -ForegroundColor Yellow
        return $false
    }
}

# People in free text become tokens: a claims identity (i:0#.f|membership|kari@contoso.no) becomes
# {user}, an e-mail address {email}. Groups have no such identity and are kept. A file name such as
# logo@2x.png is not an address. The PnP template has users in the role assignments of lists with
# unique permissions, and page text and templates can have addresses.
$script:ClaimsPattern = 'i:0[^|"''<>\s]*\|[^|"''<>\s]+\|[^"''<>\s,;)]+'
$script:EmailPattern = '[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.(?!(png|jpe?g|gif|svg|webp|aspx|txt|json|css|js)\b)[A-Za-z]{2,24}\b'
# Web parts keep people as lists of objects with a display name, which no pattern for an identity
# finds: the page title's authors (seen on the test hub on 2026-12-04) and the people web part. The
# lists are emptied. In the template the JSON is XML-escaped, so the quote is &quot;.
$script:PeopleListPattern = '(?<q>&quot;|")(?<k>authors|authorByline|persons|people)\k<q>\s*:\s*\[[^\]]*\]'
$script:Redactions = 0

function Protect-PP365Identities {
    param([string]$Text)
    if ([string]::IsNullOrEmpty($Text)) { return $Text }
    $lists = @([regex]::Matches($Text, $script:PeopleListPattern) | Where-Object { $_.Value -notmatch '\[\s*\]$' }).Count
    $Text = [regex]::Replace($Text, $script:PeopleListPattern, '${q}${k}${q}:[]')
    $script:Redactions += $lists
    $claims = [regex]::Matches($Text, $script:ClaimsPattern).Count
    $result = [regex]::Replace($Text, $script:ClaimsPattern, '{user}')
    $emails = [regex]::Matches($result, $script:EmailPattern).Count
    $script:Redactions += $claims + $emails
    if ($emails -eq 0) { return $result }
    [regex]::Replace($result, $script:EmailPattern, '{email}')
}

function Add-PP365Warning {
    param([System.Collections.IDictionary]$State, [string]$Text)
    $State.warnings.Add($Text)
    Write-Host "  [ADVARSEL] $Text" -ForegroundColor Yellow
}
