<#
.SYNOPSIS
Builds a release package for Prosjektportalen 365

.DESCRIPTION
Builds a release package for Prosjektportalen 365. The release package contains all files needed to install Prosjektportalen 365 in a tenant.
#>
[Diagnostics.CodeAnalysis.SuppressMessageAttribute("PSUseDeclaredVarsMoreThanAssignments", "")]
Param(
    [Parameter(Mandatory = $false, HelpMessage = "Skip building of SharePoint Framework solutions")]
    [switch]$SkipBuildSharePointFramework,
    [Parameter(Mandatory = $false, HelpMessage = "Skip building of PnP templates")]
    [switch]$SkipBuildPnPTemplates,
    [Parameter(Mandatory = $false, HelpMessage = "Clean node_modules for all SharePoint Framework solutions")]
    [switch]$Force,
    [Parameter(Mandatory = $false)]
    [string[]]$Solutions = @("shared-library", "PortfolioExtensions", "PortfolioWebParts", "ProgramWebParts", "ProjectExtensions", "ProjectWebParts"),
    [Parameter(Mandatory = $false, HelpMessage = "CI mode. Installs PnP.PowerShell.")]
    [switch]$CI,
    [Parameter(Mandatory = $false)]
    [switch]$SkipBundle,
    [Parameter(Mandatory = $false)]
    # main builds the release with the main channel's ids, which are the source's own, so that
    # PP365_BUILD_NUMBER can stamp the run number into the versions (ci-releases.yml).
    [ValidateSet("main", "test", "kurs", "i18n")]
    [string]$Channel,
    [Parameter(Mandatory = $false, HelpMessage = "Skip import of PnP.PowerShell module")]
    [switch]$SkipImportModule,
    [Parameter(Mandatory = $false, HelpMessage = "Do not install, import or check PnP.PowerShell; only the PnP templates need it, so this requires -SkipBuildPnPTemplates")]
    [switch]$SkipPnPPowerShell,
    [Parameter(Mandatory = $false, HelpMessage = "Run the rebuild with Rush's --timeline and print the per-project times")]
    [switch]$RushTimeline
)

# Native output (rush, npm, node) is decoded with the console's encoding, which on Windows is the
# OEM code page: without this the build logs garble ✓, ● and æøå there. macOS and Linux use UTF-8.
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$OutputEncoding = [Console]::OutputEncoding

#region Normalize selected solutions
# Canonical SPFx solution folder names. The -Solutions parameter (and the
# [apps-only:<names>] CI commit tag) is matched case- and dash-insensitively
# against these, so 'SharedLibrary'/'sharedlibrary' resolves to 'shared-library',
# 'portfolioextensions' to 'PortfolioExtensions', and so on.
$ALL_SOLUTIONS = @("shared-library", "PortfolioExtensions", "PortfolioWebParts", "ProgramWebParts", "ProjectExtensions", "ProjectWebParts")
$Solutions = @($Solutions | ForEach-Object {
        $Name = $_.Trim()
        $Match = $ALL_SOLUTIONS | Where-Object { ($_ -replace '-', '') -ieq ($Name -replace '-', '') }
        if ($Match) { $Match } else { Write-Host "[WARNING] Unknown solution '$Name' - skipping" -ForegroundColor Yellow }
    })
if ($Solutions.Count -eq 0) {
    Write-Host "[ERROR] No valid solutions selected. Aborting build of release." -ForegroundColor Red
    exit 1
}
#endregion

#region Variables and functions
$USE_CHANNEL_CONFIG = -not ([string]::IsNullOrEmpty($Channel))
$CHANNEL_CONFIG_NAME = "main"

$global:ACTIONS_COUNT = $USE_CHANNEL_CONFIG ? 14 : 13
$global:ACTION_INDEX = 1

<#
If running in CI mode, set the number of actions to 11. This is used to display the progress of the script.
#>
if ($CI.IsPresent) {
    $global:ACTIONS_COUNT = 11
}

<#
Starts an action and writes the action name to the console. Make sure to update the $global:ACTIONS_COUNT before
adding a new action. Uses -NoNewline to avoid a line break before the elapsed time is written.
#>
function StartAction($Action) {
    $global:ACTION_SW = [Diagnostics.Stopwatch]::StartNew()
    Write-Host "[$($global:ACTION_INDEX)/$($global:ACTIONS_COUNT)] $Action... " -NoNewline
    $global:ACTION_INDEX++
}

<#
Ends an action and writes the elapsed time to the console.
#>
function EndAction() {
    $global:ACTION_SW.Stop()
    $ElapsedSeconds = [math]::Round(($global:ACTION_SW.ElapsedMilliseconds) / 1000, 2)
    Write-Host "Completed in $($ElapsedSeconds)s" -ForegroundColor Green
}

<#
Runs an npm script that writes part of what the release packs. On failure it prints the last 50 lines
of the script's output and ends the build; on success the output stays out of the log. Run silenced
and unchecked, a failed generator let the templates be packed without the JSON project templates or
a channel's Portfolio template, and the build stayed green.
#>
function Invoke-NpmGenerator($ScriptName) {
    $Output = npm run $ScriptName 2>&1
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERROR] npm run $ScriptName failed with exit code $LASTEXITCODE. Last 50 lines of its output:" -ForegroundColor Red
        $Output | Select-Object -Last 50 | ForEach-Object { Write-Host "$_" }
        exit 1
    }
}

<#
Starts a log of the machine's memory in CI: one line every half minute, written straight to the job
log from a thread of its own, with what is in use and the four largest processes. Returns the job
to stop, or nothing outside CI and where /proc/meminfo is missing (Windows, macOS).

The rebuild's own output goes to a file, so the job log is silent for a quarter of an hour, and a
runner that is stopped from outside leaves no trace of why: on 2026-11-30 two builds ended with
«The runner has received a shutdown signal» twelve minutes into the rebuild. These lines are in
the log whatever happens to the process, and they show what a change to the tests or the build
costs in memory.
#>
function Start-MemoryLog() {
    if (-not $CI.IsPresent -or -not (Test-Path '/proc/meminfo')) { return $null }
    return Start-ThreadJob -ScriptBlock {
        while ($true) {
            try {
                $Kb = @{}
                foreach ($Line in [System.IO.File]::ReadAllLines('/proc/meminfo')) {
                    if ($Line -match '^(\w+):\s+(\d+) kB') { $Kb[$Matches[1]] = [long]$Matches[2] }
                }
                $Largest = Get-Process |
                    Sort-Object WorkingSet64 -Descending |
                    Select-Object -First 4 |
                    ForEach-Object {
                        # A Jest worker and Heft's own process are both `node`: the command line tells.
                        $Name = $_.ProcessName
                        if ("$($_.CommandLine)" -match 'processChild') { $Name = 'jest' }
                        elseif ("$($_.CommandLine)" -match '[\\/]heft[\\/]') { $Name = 'heft' }
                        "$Name $([math]::Round($_.WorkingSet64 / 1MB))"
                    }
                $InUse = [math]::Round(($Kb.MemTotal - $Kb.MemAvailable) / 1024)
                $Total = [math]::Round($Kb.MemTotal / 1024)
                $SwapInUse = [math]::Round(($Kb.SwapTotal - $Kb.SwapFree) / 1024)
                $SwapTotal = [math]::Round($Kb.SwapTotal / 1024)
                $Time = [DateTime]::UtcNow.ToString('HH:mm:ss')
                # Written to the process's own output: a job's output stream is not shown until it is received.
                [Console]::Out.WriteLine(
                    "[memory] $Time UTC: $InUse of $Total MB in use, swap $SwapInUse of $SwapTotal MB; largest: $($Largest -join ', ')")
            }
            catch { [Console]::Out.WriteLine("[memory] could not be read: $($_.Exception.Message)") }
            Start-Sleep -Seconds 30
        }
    }
}

<#
Stops the memory log, if one was started.
#>
function Stop-MemoryLog($MemoryLog) {
    if ($null -eq $MemoryLog) { return }
    Stop-Job $MemoryLog
    Remove-Job $MemoryLog -Force
}

<#
Checks if parameter $CHANNEL_CONFIG_PATH is set and if so, loads the channel config,
stores it as JSON in the root of the project and sets the $CHANNEL_CONFIG variable
#>
if ($USE_CHANNEL_CONFIG) {
    StartAction("Preparing channel configuration for channel $Channel")
    $CHANNEL_CONFIG_PATH = "$PSScriptRoot/../channels/$Channel.json"
    if (-not (Test-Path $CHANNEL_CONFIG_PATH)) {
        Write-Host "Channel config file not found at $CHANNEL_CONFIG_PATH. Aborting build of release." -ForegroundColor Red
        exit 1
    }
    $CHANNEL_CONFIG_SCHEMA = Get-Content "$PSScriptRoot/../channels/`$schema.json" -Raw
    $CHANNEL_CONFIG_JSON = Get-Content $CHANNEL_CONFIG_PATH -Raw
    $VALID_CONFIG_JSON = Test-Json -Json $CHANNEL_CONFIG_JSON -Schema $CHANNEL_CONFIG_SCHEMA -ErrorAction SilentlyContinue -ErrorVariable CHANNEL_CONFIG_ERRORS
    $CHANNEL_CONFIG = $CHANNEL_CONFIG_JSON | ConvertFrom-Json
    $CHANNEL_CONFIG_NAME = $CHANNEL_CONFIG.name
    $CHANNEL_CONFIG_JSON | Out-File -Path "$PSScriptRoot/../.current-channel-config.json" -Encoding UTF8 -Force
    EndAction
    if (-not $VALID_CONFIG_JSON) {
        Write-Host "Channel configuration might not be valid (the JSON does not match the schema: $($CHANNEL_CONFIG_ERRORS | Select-Object -First 1)). Manually check schema, build continues..." -ForegroundColor Yellow
    }
}

$NPM_PACKAGE_FILE = Get-Content "$PSScriptRoot/../package.json" -Raw | ConvertFrom-Json

$StopWatch = [Diagnostics.Stopwatch]::StartNew()
$global:ACTION_SW = $null
#endregion

#region Paths
$START_PATH = Get-Location
$ROOT_PATH = "$PSScriptRoot/.."
$SHAREPOINT_FRAMEWORK_BASEPATH = "$ROOT_PATH/SharePointFramework"
$PNP_TEMPLATES_BASEPATH = "$ROOT_PATH/Templates"
$SITE_SCRIPTS_BASEPATH = "$ROOT_PATH/SiteScripts/src"
$PNP_BUNDLE_PATH = "$PSScriptRoot/PnP.PowerShell"
# Get-PnPVersion hentes fra SharedFunctions.ps1 i et isolert scope,
# slik at StartAction/EndAction definert i denne filen ikke overskrives
$PNP_VERSION = & {
    . "$PSScriptRoot/Scripts/SharedFunctions.ps1"
    Get-PnPVersion
}
$GIT_HASH = git log --pretty=format:'%h' -n 1
$RELEASE_NAME = "$($NPM_PACKAGE_FILE.name)-$($NPM_PACKAGE_FILE.version).$($GIT_HASH)"
if ($USE_CHANNEL_CONFIG) {
    $RELEASE_NAME = "$($RELEASE_NAME)-$($CHANNEL_CONFIG_NAME)"
}
$RELEASE_PATH = "$ROOT_PATH/release/$($RELEASE_NAME)"
#endregion

#region Node version guard
# The repo builds on one Node major, 26 (see rush.json nodeSupportedVersionRange and the .nvmrc
# files); SPFx 1.24 allows 22, 24 and 26, and one is pinned so every build is the same build.
# Building on another major silently produces a stale or broken .sppkg, so fail here rather than
# shipping one.
$NODE_VERSION_RAW = (node -v) 2>$null
if ($LASTEXITCODE -ne 0 -or -not $NODE_VERSION_RAW) {
    Write-Host "[ERROR] Node.js was not found on PATH. Node.js 26 is required." -ForegroundColor Red
    exit 1
}
$NODE_MAJOR = [int]($NODE_VERSION_RAW.TrimStart('v').Split('.')[0])
if ($NODE_MAJOR -ne 26) {
    Write-Host "[ERROR] Node.js 26 is required for the SPFx Heft toolchain, found $NODE_VERSION_RAW." -ForegroundColor Red
    Write-Host "        Run 'nvm install' and 'nvm use' in the repository root (see .nvmrc) and try again." -ForegroundColor Yellow
    exit 1
}
#endregion

#region Channel ids in the source
# A watch or channel build that did not finish leaves another channel's ids in
# config/package-solution.json and the manifests, and a commit can carry them. The source must carry
# the main channel's ids, whichever channel this builds: a channel build swaps its own in from them,
# a main build packages them as they are. Stop here rather than package another channel's solution.
# The same check stops when EnsureFooterExtension.ps1 does not list every channel's footer id.
node "$ROOT_PATH/.tasks/check-channel-ids.js" @Solutions
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] The channel ids do not match channels/ (listed above). Aborting build of release." -ForegroundColor Red
    exit 1
}
#endregion

#region No tests among the strings
# SPFx makes every lib/loc/<name>.js a locale of the strings module (localizedResources'
# "lib/loc/{locale}.js"), so a test file in src/loc ships as one: shared-library's strings test went
# out as SharedLibraryStrings_strings.test.js until it moved. Keep tests out of src/loc.
$LOC_TESTS = @($Solutions | ForEach-Object {
        Get-ChildItem -Path "$ROOT_PATH/SharePointFramework/$_/src/loc" -Recurse -File -Filter "*.test.*" -ErrorAction SilentlyContinue
    })
if ($LOC_TESTS.Count -gt 0) {
    Write-Host "[ERROR] Test files in src/loc would ship as locale bundles; move them next to what they test:" -ForegroundColor Red
    $LOC_TESTS | ForEach-Object { Write-Host "        $($_.FullName)" -ForegroundColor Red }
    exit 1
}
#endregion

#region Node heap
# Heft runs TypeScript and webpack in one Node process per solution, and the largest solution
# (PortfolioWebParts) needs more than V8's default heap on machines with 8 GB or less (it fails at
# a 2 GB cap and passes at 3 GB). Give every heft process the same 8 GB ceiling the gulp toolchain
# used, unless the caller already set NODE_OPTIONS. RUSH_PARALLELISM is left to the caller.
if ([string]::IsNullOrEmpty($env:NODE_OPTIONS)) {
    $env:NODE_OPTIONS = "--max-old-space-size=8192"
}
#endregion

#region Pre-build
if ($null -ne $CHANNEL_CONFIG) {
    Write-Host "[Building release $RELEASE_NAME for channel $($CHANNEL_CONFIG_NAME)]" -ForegroundColor Cyan
    Write-Host "IMPORTANT: Make sure to delete the .current-channel-config.json file if you abort the build process" -ForegroundColor Yellow
}
else {
    Write-Host "[Building release $RELEASE_NAME]" -ForegroundColor Cyan
}


if ($CI.IsPresent) {
    Write-Host "[Running in CI mode]" -ForegroundColor Yellow
    StartAction("Updating npm packages using rush")
    npm ci >$null 2>&1
    # Rush is launched through the repo-pinned bootstrap script, so the version always
    # follows rush.json (no global install to keep in sync). `install` requires the
    # committed lockfile to match; use `update` locally when dependencies change.
    $RUSH_INSTALL_COMMAND = "install"
}
else {
    StartAction("Updating npm packages using rush")
    $RUSH_INSTALL_COMMAND = "update"
    # The root's own scripts (the channel maps and site scripts below) need the root's packages,
    # which CI installs with npm ci above; a fresh clone has none.
    if (-not (Test-Path "$ROOT_PATH/node_modules")) {
        Push-Location $ROOT_PATH
        npm ci --no-audit --no-fund >$null 2>&1
        Pop-Location
    }
}
# The output is kept and the exit code checked: a failed install (a lockfile out of date, a registry
# or the SheetJS CDN not answering) otherwise surfaces only later, as a rebuild that cannot link.
$RUSH_INSTALL_LOG = "$SHAREPOINT_FRAMEWORK_BASEPATH/rush-$RUSH_INSTALL_COMMAND.build.log"
node "$ROOT_PATH/common/scripts/install-run-rush.js" $RUSH_INSTALL_COMMAND 2>&1 | Out-File -FilePath $RUSH_INSTALL_LOG -Encoding utf8
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] rush $RUSH_INSTALL_COMMAND failed with exit code $LASTEXITCODE. Last 50 lines of $($RUSH_INSTALL_LOG):" -ForegroundColor Red
    Get-Content $RUSH_INSTALL_LOG -Tail 50 | Write-Host
    exit 1
}
npm run generate-channel-replace-map >$null 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] npm run generate-channel-replace-map failed with exit code $LASTEXITCODE. Run npm ci in the repository root and try again." -ForegroundColor Red
    exit 1
}
EndAction

if ($SkipPnPPowerShell.IsPresent) {
    # Only the PnP templates (Convert-PnPFolderToSiteTemplate below) use the module.
    if (-not $SkipBuildPnPTemplates.IsPresent) {
        Write-Host "[ERROR] -SkipPnPPowerShell needs -SkipBuildPnPTemplates: the PnP templates are built with PnP.PowerShell." -ForegroundColor Red
        exit 1
    }
}
else {
    if ($CI.IsPresent) {
        StartAction("Installing module PnP.PowerShell")
        # With SharedFunctions.ps1's retries, in their own scope like Get-PnPVersion above.
        & {
            . "$PSScriptRoot/Scripts/SharedFunctions.ps1"
            Install-ModuleWithRetry -Name PnP.PowerShell
        }
        EndAction
    }
    else {
        if (-not $SkipImportModule.IsPresent) {
            Import-Module $PNP_BUNDLE_PATH/$PNP_VERSION/PnP.PowerShell.psd1 -DisableNameChecking -ErrorAction SilentlyContinue
        }
    }

    # A missing module stops the build as a failure: with exit 0 a CI job went green without packages.
    if ($null -eq (Get-Command Connect-PnPOnline -ErrorAction SilentlyContinue) -or (Get-Command Connect-PnPOnline).Version -lt [version]$PNP_VERSION) {
        Write-Host "[ERROR] Correct PnP.PowerShell module not found. Please install it from PowerShell Gallery or do not use -SkipLoadingBundle." -ForegroundColor Red
        exit 1
    }
}

if ($CI.IsPresent) {
    $RELEASE_PATH = "$ROOT_PATH/release"
}
#endregion

#region Creating release folder
$RELEASE_FOLDER = New-Item -Path "$RELEASE_PATH" -ItemType Directory -Force
$RELEASE_PATH = $RELEASE_FOLDER.FullName
StartAction("Creating release folder release/$($RELEASE_FOLDER.BaseName)")
$RELEASE_PATH_TEMPLATES = (New-Item -Path "$RELEASE_PATH/Templates" -ItemType Directory -Force).FullName
$PNP_TEMPLATES_DIST_BASEPATH = "$ROOT_PATH/.dist/Templates"
$RELEASE_PATH_SITESCRIPTS = (New-Item -Path "$RELEASE_PATH/SiteScripts" -ItemType Directory -Force).FullName
$RELEASE_PATH_SCRIPTS = (New-Item -Path "$RELEASE_PATH/Scripts" -ItemType Directory -Force).FullName
$RELEASE_PATH_APPS = (New-Item -Path "$RELEASE_PATH/Apps" -ItemType Directory -Force).FullName
EndAction
#endregion  

#region Copying source files
StartAction("Copying Install.ps1, PostInstall.ps1 and site script source files")
if ($USE_CHANNEL_CONFIG) {
    npm run generate-site-scripts
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERROR] npm run generate-site-scripts failed with exit code $LASTEXITCODE" -ForegroundColor Red
        exit 1
    }
    $SITE_SCRIPTS_BASEPATH = "$ROOT_PATH/.dist/SiteScripts"
    Copy-Item -Path "$SITE_SCRIPTS_BASEPATH/*.txt" -Filter *.txt -Destination $RELEASE_PATH_SITESCRIPTS -Force 
}
else {
    Copy-Item -Path "$SITE_SCRIPTS_BASEPATH/*.txt" -Filter *.txt -Destination $RELEASE_PATH_SITESCRIPTS -Force
}
Copy-Item -Path "$PSScriptRoot/../Templates/Portfolio/*.resx" -Filter *.resx -Destination $RELEASE_PATH -Force
Copy-Item -Path "$PSScriptRoot/Install.ps1" -Destination $RELEASE_PATH -Force
Copy-Item -Path "$PSScriptRoot/Scripts/*" -Recurse -Destination $RELEASE_PATH_SCRIPTS -Force
Copy-Item -Path "$PSScriptRoot/SearchConfiguration.xml" -Destination $RELEASE_PATH -Force
Copy-Item -Path "$PSScriptRoot/../.current-channel-config.json" -Destination $RELEASE_PATH -Force -ErrorAction SilentlyContinue
EndAction

if (-not $SkipBundle.IsPresent) {
    StartAction("Copying PnP.PowerShell bundle")
    Copy-Item -Path $PNP_BUNDLE_PATH -Filter * -Destination $RELEASE_PATH -Force -Recurse
    EndAction
}

(Get-Content "$RELEASE_PATH/Install.ps1") -Replace '{VERSION_PLACEHOLDER}', "$($NPM_PACKAGE_FILE.version).$($GIT_HASH)" -Replace "{CHANNEL_PLACEHOLDER}", $CHANNEL_CONFIG_NAME | Set-Content "$RELEASE_PATH/Install.ps1"
#endregion

#region Build PnP templates
if (-not $SkipBuildPnPTemplates.IsPresent) {
    Set-Location $PSScriptRoot
    StartAction("Building Portfolio PnP template")
    if ($USE_CHANNEL_CONFIG) {
        Invoke-NpmGenerator "generate-pnp-templates"
        Convert-PnPFolderToSiteTemplate -Out "$RELEASE_PATH_TEMPLATES/Portfolio.pnp" -Folder "$PNP_TEMPLATES_DIST_BASEPATH/Portfolio" -Force
    }
    else {
        Convert-PnPFolderToSiteTemplate -Out "$RELEASE_PATH_TEMPLATES/Portfolio.pnp" -Folder "$PNP_TEMPLATES_BASEPATH/Portfolio" -Force
    }
    EndAction

    StartAction("Building PnP content templates")
    Set-Location $PNP_TEMPLATES_BASEPATH

    # Templates is a Rush project, so the rush install/update above has installed its packages.
    # Running npm here broke that: `npm install` rewrote the pnpm links in Templates/node_modules
    # to targets that do not exist, and `npm ci` failed silently on the missing package-lock.json.
    Invoke-NpmGenerator "generate-project-templates"

    Get-ChildItem "./Content" -Directory | ForEach-Object {
        Convert-PnPFolderToSiteTemplate -Out "$RELEASE_PATH_TEMPLATES/$($_.BaseName).pnp" -Folder $_.FullName -Force
    }
    EndAction

    StartAction("Building PnP upgrade templates")
    Set-Location $PNP_TEMPLATES_BASEPATH

    Get-ChildItem "./Upgrade" -Directory | ForEach-Object {
        Convert-PnPFolderToSiteTemplate -Out "$RELEASE_PATH_TEMPLATES/$($_.BaseName).pnp" -Folder $_.FullName -Force
    }
    EndAction

    Set-Location $PSScriptRoot

    StartAction("Building Taxonomy PnP template")
    Convert-PnPFolderToSiteTemplate -Out "$RELEASE_PATH_TEMPLATES/Taxonomy.pnp" -Folder "$PNP_TEMPLATES_BASEPATH/Taxonomy" -Force
    EndAction
}
#endregion

#region Clean node_modules for all SharePoint Framework solutions
if ($Force.IsPresent) {
    $Solutions | ForEach-Object {
        StartAction("Clearing node_modules for SPFx solution [$_]")
        # Remove-Item instead of rimraf, which is not a dependency of this repo.
        Remove-Item -Path "$SHAREPOINT_FRAMEWORK_BASEPATH/$_/node_modules" -Recurse -Force -ErrorAction SilentlyContinue
        EndAction
    }
}
#endregion

#region Package SharePoint Framework solutions
if (-not $SkipBuildSharePointFramework.IsPresent) {
    StartAction("Packaging SPFx solutions")
    if ($USE_CHANNEL_CONFIG) {
        foreach ($Solution in $Solutions) {
            Set-Location "$SHAREPOINT_FRAMEWORK_BASEPATH/$Solution"
            $SOLUTION_CONFIG = $CHANNEL_CONFIG.spfx.solutions.($Solution)
            $SOLUTION_CONFIG_JSON = ($SOLUTION_CONFIG | ConvertTo-Json)
            $SOLUTION_CONFIG_JSON | Out-File -FilePath "./config/.generated-solution-config.json" -Encoding UTF8 -Force
            node ../.tasks/modifySolutionFiles.js --force >$null 2>&1
            # The swap's output is silenced, so check what it wrote: a channel package with the
            # source's solution id would install over the main channel's app, and a CI package
            # without the run number in its version can leave clients on manifests they cached.
            $PACKAGE_SOLUTION = (Get-Content "./config/package-solution.json" -Raw | ConvertFrom-Json).solution
            $SWAP_ERROR = $null
            if ($PACKAGE_SOLUTION.id -ne $SOLUTION_CONFIG.id) {
                $SWAP_ERROR = "has the solution id $($PACKAGE_SOLUTION.id), not channel $($CHANNEL_CONFIG_NAME)'s $($SOLUTION_CONFIG.id)"
            }
            elseif ($env:PP365_BUILD_NUMBER -match '^\d+$' -and -not "$($PACKAGE_SOLUTION.version)".EndsWith(".$($env:PP365_BUILD_NUMBER)")) {
                $SWAP_ERROR = "has the version $($PACKAGE_SOLUTION.version), without the run number $($env:PP365_BUILD_NUMBER)"
            }
            if ($SWAP_ERROR) {
                Write-Host "[ERROR] [$Solution] config/package-solution.json $SWAP_ERROR after the channel swap. In each solution run 'node ../.tasks/modifySolutionFiles.js --revert --force', delete .current-channel-config.json and build again." -ForegroundColor Red
                exit 1
            }
            # The version the package carries, stamped with the run number in CI, so the log shows
            # what the tenant will get and a stale deployment can be told from a cached one.
            Write-Host "[$Solution] solution version $($PACKAGE_SOLUTION.version)" -ForegroundColor Cyan
        }
    }
    Set-Location $SHAREPOINT_FRAMEWORK_BASEPATH
    # Always run the full, dependency-ordered `rush rebuild`. Building a subset
    # with `rush --to <project>` did not reliably emit the .sppkg in CI (shared-library
    # is a workspace-linked dependency), so the scope is applied at the *packaging*
    # step below instead: only the selected solutions' .sppkg are copied into the
    # release, and Install.ps1 deploys every .sppkg in the Apps folder — so an
    # [apps-only:<solution>] run still packages and deploys only those apps.
    # The build output is captured to a log file (kept out of the release and
    # gitignored via **/*.build.log) and dumped if the build fails, so compile
    # errors are never silently swallowed.
    $RUSH_REBUILD_LOG = "$SHAREPOINT_FRAMEWORK_BASEPATH/rush-rebuild.build.log"
    $RUSH_REBUILD_STARTED = (Get-Date).ToUniversalTime()
    $RUSH_REBUILD_ARGS = @("rebuild")
    if ($RushTimeline.IsPresent) { $RUSH_REBUILD_ARGS += "--timeline" }
    $MEMORY_LOG = Start-MemoryLog
    node "$ROOT_PATH/common/scripts/install-run-rush.js" @RUSH_REBUILD_ARGS 2>&1 | Out-File -FilePath $RUSH_REBUILD_LOG -Encoding utf8
    $RUSH_REBUILD_EXIT_CODE = $LASTEXITCODE
    Stop-MemoryLog $MEMORY_LOG
    if ($RUSH_REBUILD_EXIT_CODE -ne 0) {
        Write-Host "[ERROR] rush rebuild failed with exit code $RUSH_REBUILD_EXIT_CODE. Last 200 lines of $($RUSH_REBUILD_LOG):" -ForegroundColor Red
        Get-Content $RUSH_REBUILD_LOG -Tail 200 | Write-Host
        # Rush's summary omits the middle of a long failing log, which is where Jest names the
        # test that failed and prints its assertion; the tail above then only says how many failed.
        # Each project's own log under rush-logs/ is complete, so print the failure blocks from
        # those. The bullet Jest marks a failure with is built from its code point, so this file
        # needs no non-ASCII characters.
        $JEST_FAILURE_MARK = [string][char]0x25CF
        Get-ChildItem -Path $SHAREPOINT_FRAMEWORK_BASEPATH -Recurse -Depth 2 -Filter "*.build.log" |
            Where-Object { $_.DirectoryName -like "*rush-logs*" } |
            ForEach-Object {
                $jestFailures = Select-String -Path $_.FullName -Pattern "$JEST_FAILURE_MARK|\[test:jest\] FAIL" -Context 0, 30
                if ($jestFailures) {
                    Write-Host "[ERROR] Jest failures in $($_.FullName):" -ForegroundColor Red
                    $jestFailures | ForEach-Object { $_.Line; $_.Context.PostContext } | Write-Host
                }
            }
        exit 1
    }
    if ($RushTimeline.IsPresent) {
        # Rush logs '"<project>" completed successfully in 12.34 seconds.' per project ('2 minutes
        # 24.7 seconds' past a minute), then the --timeline chart, which ends with a LEGEND block
        # (total work, wall clock, parallelism).
        $REBUILD_LINES = @(Get-Content $RUSH_REBUILD_LOG)
        $REPORT = @("Time per project, longest first:")
        $REPORT += $REBUILD_LINES |
            Select-String -Pattern '^"(.+)" completed (?:successfully|with warnings) in (?:(\d+) minutes? )?([\d.]+) seconds' |
            ForEach-Object {
                $Groups = $_.Matches[0].Groups
                [pscustomobject]@{
                    Project = $Groups[1].Value
                    Seconds = [double]$Groups[3].Value + $(if ($Groups[2].Success) { 60 * [int]$Groups[2].Value } else { 0 })
                }
            } |
            Sort-Object Seconds -Descending |
            ForEach-Object { [string]::Format([cultureinfo]::InvariantCulture, "  {0,8:F1} s  {1}", $_.Seconds, $_.Project) }
        $LEGEND = [array]::FindIndex($REBUILD_LINES, [Predicate[string]] { param($Line) $Line -match '^LEGEND:' })
        if ($LEGEND -gt 1) {
            $CHART_START = $LEGEND - 2
            while ($CHART_START -gt 0 -and $REBUILD_LINES[$CHART_START] -notmatch '^=+$') { $CHART_START-- }
            $CHART_END = $LEGEND
            while ($CHART_END + 1 -lt $REBUILD_LINES.Count -and $REBUILD_LINES[$CHART_END + 1].Trim() -ne '') { $CHART_END++ }
            $REPORT += ""
            $REPORT += $REBUILD_LINES[$CHART_START..$CHART_END]
        }
        Write-Host "[Rush rebuild timeline]" -ForegroundColor Cyan
        $REPORT | Write-Host
        if ($env:GITHUB_STEP_SUMMARY) {
            @("### Rush rebuild timeline", "", '```') + $REPORT + @('```') | Out-File -FilePath $env:GITHUB_STEP_SUMMARY -Append -Encoding utf8
        }
    }
    # Each solution's coverage against its floors, from Jest's summary, in the log and the job
    # summary: the floors are raised from what CI measures, since the fast local loop compiles
    # with tsc rather than Heft and can count a little differently. Printed before the floor check
    # below, so a missed floor shows its numbers too.
    $COVERAGE_KINDS = @("statements", "branches", "functions", "lines")
    $COVERAGE_REPORT = @("| Solution | Statements | Branches | Functions | Lines |", "| --- | --- | --- | --- | --- |")
    foreach ($Solution in $ALL_SOLUTIONS) {
        $COVERAGE_SUMMARY = "$SHAREPOINT_FRAMEWORK_BASEPATH/$Solution/jest-output/coverage/coverage-summary.json"
        if (-not (Test-Path $COVERAGE_SUMMARY)) { continue }
        $COVERAGE_TOTAL = (Get-Content $COVERAGE_SUMMARY -Raw | ConvertFrom-Json).total
        $COVERAGE_FLOORS = (Get-Content "$SHAREPOINT_FRAMEWORK_BASEPATH/$Solution/config/jest.config.json" -Raw | ConvertFrom-Json).coverageThreshold.global
        $COVERAGE_CELLS = $COVERAGE_KINDS | ForEach-Object {
            [string]::Format([cultureinfo]::InvariantCulture, "{0:F2} (floor {1})", [double]$COVERAGE_TOTAL.$_.pct, $COVERAGE_FLOORS.$_)
        }
        $COVERAGE_REPORT += "| $Solution | $($COVERAGE_CELLS -join ' | ') |"
    }
    Write-Host "[Coverage per solution]" -ForegroundColor Cyan
    $COVERAGE_REPORT | Write-Host
    if ($env:GITHUB_STEP_SUMMARY) {
        @("### Coverage per solution", "") + $COVERAGE_REPORT | Out-File -FilePath $env:GITHUB_STEP_SUMMARY -Append -Encoding utf8
    }
    # Jest reports a missed coverage floor (`coverageThreshold` in a solution's jest.config.json)
    # but Heft's test phase still succeeds, so the floors are only enforced by this check.
    $missedFloors = Get-ChildItem -Path $SHAREPOINT_FRAMEWORK_BASEPATH -Recurse -Depth 2 -Filter "*.build.log" |
        Where-Object { $_.DirectoryName -like "*rush-logs*" } |
        Select-String -Pattern "coverage threshold for .* not met"
    if ($missedFloors) {
        Write-Host "[ERROR] A coverage floor was missed. Add tests to raise the coverage; the floors in that solution's config/jest.config.json are raised as coverage grows, never lowered:" -ForegroundColor Red
        $missedFloors | ForEach-Object { "$($_.Filename): $($_.Line)" } | Write-Host
        exit 1
    }
    foreach ($Solution in $Solutions) {
        # Copy ONLY the package this solution declares in config/package-solution.json, not every
        # .sppkg lying in sharepoint/solution. That folder is gitignored build output and accumulates
        # stale packages from earlier channel builds (pp-*-test.sppkg) and older releases
        # (pp-*-arkiv.sppkg); Install.ps1 deploys every .sppkg it finds in Apps, so copying them all
        # would deploy obsolete and wrong-channel apps to the tenant. On a fresh CI clone the folder
        # happens to hold only the current build, which is why this never bit in CI.
        $SOLUTION_CONFIG_PATH = "$SHAREPOINT_FRAMEWORK_BASEPATH/$Solution/config/package-solution.json"
        $ZIPPED_PACKAGE = (Get-Content $SOLUTION_CONFIG_PATH -Raw | ConvertFrom-Json).paths.zippedPackage
        $SPPKG_PATH = "$SHAREPOINT_FRAMEWORK_BASEPATH/$Solution/sharepoint/$ZIPPED_PACKAGE"
        # Packaging proof, part 1: every selected solution must have emitted its declared package
        # during THIS run. A missing or stale .sppkg (left over from an earlier build) means the
        # build did not produce what Install.ps1 will deploy, so fail instead of shipping it.
        if (-not (Test-Path $SPPKG_PATH)) {
            Write-Host "[ERROR] $Solution did not emit $ZIPPED_PACKAGE. See $RUSH_REBUILD_LOG." -ForegroundColor Red
            exit 1
        }
        if ((Get-Item $SPPKG_PATH).LastWriteTimeUtc -lt $RUSH_REBUILD_STARTED) {
            Write-Host "[ERROR] $ZIPPED_PACKAGE for $Solution predates this build ($((Get-Item $SPPKG_PATH).LastWriteTimeUtc) UTC); rush rebuild did not re-emit it." -ForegroundColor Red
            exit 1
        }
        # Packaging proof, part 2: the shared library must be bundled, never a runtime dependency
        # (Decision A in docs/plans/spfx-1.23-heft-toolchain.md). Heft externalizes a linked
        # workspace package when its dist holds exactly one manifest, and the only symptom at
        # runtime is a missing-module error in the browser. Catch it here: no AMD define header
        # in dist may list a pp365-* package.
        $ExternalHits = Get-ChildItem "$SHAREPOINT_FRAMEWORK_BASEPATH/$Solution/dist" -Filter *.js -File -ErrorAction SilentlyContinue |
            Select-String -Pattern 'define\(\[[^\]]*pp365-[^\]]*\]' -List
        if ($ExternalHits) {
            Write-Host "[ERROR] $Solution bundles reference a pp365-* package as an external (shared library not bundled):" -ForegroundColor Red
            $ExternalHits | ForEach-Object { Write-Host "        $($_.Filename)" -ForegroundColor Red }
            exit 1
        }
        # Packaging proof, part 3: third-party stylesheets must stay global. The Heft rig compiles
        # every .css as a CSS module unless spfx-customize-webpack.js exempts node_modules; when that
        # exemption is missing, react-calendar-timeline's and Fabric's class names are hashed, the
        # library DOM no longer matches its own rules, and the timeline renders as an unclickable
        # overlay. A hashed third-party class name in a bundle is therefore a build error.
        $HashedCssHits = Get-ChildItem "$SHAREPOINT_FRAMEWORK_BASEPATH/$Solution/dist" -Filter *.js -File -ErrorAction SilentlyContinue |
            Select-String -Pattern '(react-calendar-timeline|rct-(outer|scroll|header-root|sidebar|calendar-header|items)|ms-Fabric|ms-Grid-row|ms-Grid-col)_[0-9a-f]{8}\b' -List
        if ($HashedCssHits) {
            Write-Host "[ERROR] $Solution bundles contain hashed class names from third-party stylesheets (node_modules CSS compiled as CSS modules):" -ForegroundColor Red
            $HashedCssHits | ForEach-Object { Write-Host "        $($_.Filename): $($_.Matches[0].Value)" -ForegroundColor Red }
            exit 1
        }
        Copy-Item $SPPKG_PATH -Destination $RELEASE_PATH_APPS -Force
    }
    # Fail loudly rather than ship a release with no apps (e.g. an unrecognised
    # solution name, or a solution that built without emitting an .sppkg).
    $PackagedApps = @(Get-ChildItem "$RELEASE_PATH_APPS" -Filter *.sppkg -ErrorAction SilentlyContinue)
    if ($PackagedApps.Count -eq 0) {
        Write-Host "[ERROR] No .sppkg were packaged for solutions: $($Solutions -join ', '). See $RUSH_REBUILD_LOG for build output. Aborting." -ForegroundColor Red
        exit 1
    }
    Write-Host "Packaged $($PackagedApps.Count) app(s): $(($PackagedApps | ForEach-Object { $_.Name }) -join ', ')" -ForegroundColor Green
    if ($USE_CHANNEL_CONFIG) {
        foreach ($Solution in $Solutions) {
            Set-Location "$SHAREPOINT_FRAMEWORK_BASEPATH/$Solution"
            node ../.tasks/modifySolutionFiles.js --revert --force >$null 2>&1 
        }
    }
    EndAction
}
#endregion

#region Compressing release to a zip file
if (-not $CI.IsPresent) {
    # Remove-Item instead of rimraf: rimraf is not a dependency of this repo, so the call only
    # worked on machines that happened to have it installed globally.
    Remove-Item -Path "$($RELEASE_PATH).zip" -Force -ErrorAction SilentlyContinue
    Add-Type -Assembly "System.IO.Compression.FileSystem"
    [IO.Compression.ZipFile]::CreateFromDirectory($RELEASE_PATH, "$($RELEASE_PATH).zip")  
    $StopWatch.Stop()
    Write-Host "Done building release $RELEASE_NAME in $($StopWatch.ElapsedMilliseconds/1000)s" -ForegroundColor Green
    Set-Location $START_PATH
}
else {
    $StopWatch.Stop()
    Write-Host "Done building release $RELEASE_NAME in $($StopWatch.ElapsedMilliseconds/1000)s" -ForegroundColor Green
    Set-Location $START_PATH
}

if ($USE_CHANNEL_CONFIG) {
    Remove-Item -Path "$PSScriptRoot/../.current-channel-config.json" -Force -ErrorAction SilentlyContinue
}

exit 0
#endregion