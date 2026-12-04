# Assertions and test cases for the Kartlegging tests. A test file dot-sources this file, runs
# its cases with Test-Case, and ends with Complete-Tests, which exits 1 when a case failed.

$ErrorActionPreference = 'Stop'
$script:TestCount = 0
$script:AssertCount = 0
$script:TestFailures = [System.Collections.Generic.List[string]]::new()

# Load the PowerShell modules the tool uses, then turn module autoloading off, so a PnP cmdlet the
# mocks do not cover fails the test instead of loading an installed PnP.PowerShell.
Import-Module Microsoft.PowerShell.Utility, Microsoft.PowerShell.Management
$global:PSModuleAutoLoadingPreference = 'None'

function Test-Case {
    param([Parameter(Mandatory)][string]$Name, [Parameter(Mandatory)][scriptblock]$Body)
    $script:TestCount++
    try {
        & $Body
        Write-Host "  ok    $Name" -ForegroundColor Green
    }
    catch {
        $script:TestFailures.Add("$($Name): $($_.Exception.Message)")
        Write-Host "  FEIL  $Name" -ForegroundColor Red
        Write-Host "        $($_.Exception.Message)" -ForegroundColor Red
        Write-Host "        $($_.InvocationInfo.ScriptName):$($_.InvocationInfo.ScriptLineNumber)" -ForegroundColor DarkGray
    }
}

function Assert-True {
    param([bool]$Condition, [Parameter(Mandatory)][string]$Message)
    $script:AssertCount++
    if (-not $Condition) { throw $Message }
}

function ConvertTo-TestText {
    param($Value)
    if ($null -eq $Value) { return '<null>' }
    if ($Value -is [string] -or $Value -is [ValueType]) { return "$Value" }
    ConvertTo-Json -InputObject $Value -Depth 20 -Compress
}

# Compares values as compact JSON, so arrays, hashtables and objects compare by content.
function Assert-Equal {
    param($Expected, $Actual, [Parameter(Mandatory)][string]$Message)
    $script:AssertCount++
    $expectedText = ConvertTo-TestText $Expected
    $actualText = ConvertTo-TestText $Actual
    if ($expectedText -cne $actualText) { throw "$Message`n        ventet: $expectedText`n        fikk:   $actualText" }
}

function Assert-Throws {
    param([Parameter(Mandatory)][scriptblock]$Body, [Parameter(Mandatory)][string]$Pattern, [Parameter(Mandatory)][string]$Message)
    $script:AssertCount++
    try { & $Body }
    catch {
        if ($_.Exception.Message -notmatch $Pattern) { throw "$Message`n        feilmeldingen var: $($_.Exception.Message)" }
        return
    }
    throw "$Message (ingen feil)"
}

function New-TestFolder {
    $path = Join-Path ([System.IO.Path]::GetTempPath()) "kartlegging-test-$([guid]::NewGuid().ToString('N').Substring(0, 8))"
    New-Item -ItemType Directory -Path $path -Force | Out-Null
    $path
}

function Complete-Tests {
    $name = Split-Path -Leaf $MyInvocation.PSCommandPath
    if ($script:TestFailures.Count -gt 0) {
        Write-Host "$($name): $($script:TestFailures.Count) av $($script:TestCount) tester feilet ($($script:AssertCount) kontroller)." -ForegroundColor Red
        exit 1
    }
    Write-Host "$($name): $($script:TestCount) tester, $($script:AssertCount) kontroller, alle ok." -ForegroundColor Green
    exit 0
}
