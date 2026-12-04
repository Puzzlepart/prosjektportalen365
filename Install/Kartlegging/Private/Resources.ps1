# The PP365 resource files (.resx), and the table from list URL to resource stem built from them,
# so a list is found on its address the same way on a Norwegian and an English hub.

# The resource files are named after no-NB, the hub language is nb-NO.
$script:ResxFileLanguages = @{ 'nb-NO' = 'no-NB'; 'en-US' = 'en-US' }

function Get-PP365ResxPath {
    param([Parameter(Mandatory)][ValidateSet('nb-NO', 'en-US')][string]$Language)
    $fileLanguage = $script:ResxFileLanguages[$Language]
    $candidates = @(
        # The release package has the resource files next to Install.ps1, one level above the tool.
        (Join-Path $script:ToolRoot "../Resources.$fileLanguage.resx")
        # The repo has them with the hub template.
        (Join-Path $script:ToolRoot "../../Templates/Portfolio/Resources.$fileLanguage.resx")
    )
    foreach ($candidate in $candidates) {
        if (Test-Path -LiteralPath $candidate) { return (Resolve-Path -LiteralPath $candidate).Path }
    }
    throw "Fant ikke Resources.$fileLanguage.resx, verken ved siden av verktøyet eller i Templates/Portfolio."
}

function Read-PP365Resx {
    param([Parameter(Mandatory)][ValidateSet('nb-NO', 'en-US')][string]$Language)
    if (-not $script:ResxCache) { $script:ResxCache = @{} }
    if (-not $script:ResxCache.ContainsKey($Language)) {
        $script:ResxCache[$Language] = ConvertFrom-PP365ResxText (Get-Content -Raw -LiteralPath (Get-PP365ResxPath -Language $Language))
    }
    $script:ResxCache[$Language]
}

# A resource file's text as a table from name to value.
function ConvertFrom-PP365ResxText {
    param([string]$Text)
    $xml = [System.Xml.XmlDocument]::new()
    $xml.LoadXml($Text.TrimStart([char]0xFEFF))
    $table = [System.Collections.Generic.Dictionary[string, string]]::new([System.StringComparer]::Ordinal)
    foreach ($data in $xml.SelectNodes('/root/data')) {
        $value = $data.SelectSingleNode('value')
        $table[$data.GetAttribute('name')] = if ($value) { $value.InnerText } else { '' }
    }
    , $table
}

# Adds the list addresses of another version's resource file to the address table, so a list whose
# address has changed since that version still gets its stem. Existing entries are kept.
function Add-PP365ListUrlAliases {
    param($Resx)
    $table = Get-PP365ListUrlTable
    foreach ($name in $Resx.Keys) {
        if ($name -notmatch '^Lists_(.+)_Url$' -or -not $Resx[$name]) { continue }
        $stem = $Matches[1]
        $key = ConvertTo-PP365UrlKey $Resx[$name]
        if (-not $table.Exact.ContainsKey($key)) { $table.Exact[$key] = $stem }
        $asciiKey = ConvertTo-PP365AsciiUrlKey $Resx[$name]
        if (-not $table.Ascii.ContainsKey($asciiKey)) { $table.Ascii[$asciiKey] = $stem }
    }
}

function ConvertTo-PP365UrlKey {
    param([string]$Url)
    if (-not $Url) { return '' }
    $Url.Trim().Trim('/').ToLowerInvariant()
}

# SharePoint may drop letters such as æ, ø and å from an address made from a title, so the table
# also has every address with only ASCII letters, digits and separators kept.
function ConvertTo-PP365AsciiUrlKey {
    param([string]$Url)
    (ConvertTo-PP365UrlKey $Url) -replace '[^a-z0-9/ _.-]', ''
}

function Get-PP365ListUrlTable {
    if (-not $script:ListUrlTable) {
        $exact = @{}
        $ascii = @{}
        foreach ($language in $script:SupportedLanguages) {
            $resx = Read-PP365Resx -Language $language
            foreach ($name in $resx.Keys) {
                if ($name -notmatch '^Lists_(.+)_Url$') { continue }
                $stem = $Matches[1]
                $key = ConvertTo-PP365UrlKey $resx[$name]
                if (-not $key) { continue }
                if (-not $exact.ContainsKey($key)) { $exact[$key] = $stem }
                $asciiKey = ConvertTo-PP365AsciiUrlKey $resx[$name]
                if (-not $ascii.ContainsKey($asciiKey)) { $ascii[$asciiKey] = $stem }
            }
        }
        $script:ListUrlTable = @{ Exact = $exact; Ascii = $ascii }
    }
    $script:ListUrlTable
}

# The resource stem of a list from its web-relative address, or $null for a list that is not a
# PP365 standard list.
function Resolve-PP365ListStem {
    param([string]$WebRelativeUrl)
    $table = Get-PP365ListUrlTable
    $key = ConvertTo-PP365UrlKey $WebRelativeUrl
    if ($table.Exact.ContainsKey($key)) { return $table.Exact[$key] }
    $asciiKey = ConvertTo-PP365AsciiUrlKey $WebRelativeUrl
    if ($table.Ascii.ContainsKey($asciiKey)) { return $table.Ascii[$asciiKey] }
    $null
}

# Every stem with a list address in the resource files, to check config-lists.json and manifests.
function Get-PP365KnownListStems {
    $stems = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::Ordinal)
    foreach ($language in $script:SupportedLanguages) {
        foreach ($name in (Read-PP365Resx -Language $language).Keys) {
            if ($name -match '^Lists_(.+)_Url$') { [void]$stems.Add($Matches[1]) }
        }
    }
    , $stems
}
