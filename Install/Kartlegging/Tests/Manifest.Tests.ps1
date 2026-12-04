# Read-PP365Manifest: a valid manifest is resolved, and every error in a bad one is reported at once.

. (Join-Path $PSScriptRoot 'TestHarness.ps1')
Import-Module (Join-Path $PSScriptRoot '../Kartlegging.psd1') -Force

function New-ManifestFile {
    param([string]$Folder, $Content)
    $path = Join-Path $Folder 'pp365-kartlegging.json'
    $text = if ($Content -is [string]) { $Content } else { ConvertTo-Json -InputObject $Content -Depth 10 }
    Set-Content -LiteralPath $path -Value $text -Encoding utf8NoBOM
    $path
}

function New-ValidManifest {
    [ordered]@{
        '$schema'       = 'https://raw.githubusercontent.com/Puzzlepart/prosjektportalen365/main/Install/Kartlegging/Data/manifest.schema.json'
        manifestVersion = 1
        customer        = 'contoso'
        tenant          = 'contoso.sharepoint.com'
        exportFolder    = 'Oppgradering/Eksport'
        hubs            = @(
            [ordered]@{
                id          = 'prod'
                url         = 'https://contoso.sharepoint.com/sites/pp/'
                role        = 'production'
                channel     = 'main'
                language    = 'nb-NO'
                sampleSites = @('https://contoso.sharepoint.com/sites/prosjekt1')
            }
        )
        sources         = [ordered]@{
            hubTemplates     = @([ordered]@{ path = 'Maler/Portfolio'; hubs = @('prod') })
            projectTemplates = @('Maler/Prosjektmaler/*.txt')
            extensions       = @('Maler/Tillegg/*.txt')
        }
        ownedRows       = @([ordered]@{ list = 'TemplateOptions'; keys = @('Contoso*') })
    }
}

Test-Case 'Modulen eksporterer kommandoene i fase 1–4, og bare dem' {
    $commands = @((Get-Module Kartlegging).ExportedCommands.Keys | Sort-Object)
    Assert-Equal @('Compare-PP365Model', 'ConvertTo-PP365Model', 'Export-PP365Tenant', 'Invoke-PP365UpgradeRules', 'New-PP365Baseline', 'Read-PP365Manifest', 'Start-PP365Kartlegging', 'Write-PP365Report') $commands 'Eksporterte kommandoer'
}

Test-Case 'Et gyldig manifest får fulle stier og standardverdier' {
    $folder = New-TestFolder
    New-Item -ItemType Directory -Path (Join-Path $folder 'Maler/Portfolio'), (Join-Path $folder 'Maler/Prosjektmaler'), (Join-Path $folder 'Maler/Tillegg') -Force | Out-Null
    Set-Content -LiteralPath (Join-Path $folder 'Maler/Prosjektmaler/Standard.txt') -Value '{}'
    Set-Content -LiteralPath (Join-Path $folder 'Maler/Tillegg/Meny.txt') -Value '{}'
    $manifest = Read-PP365Manifest -Path (New-ManifestFile $folder (New-ValidManifest)) -WarningVariable warnings -WarningAction SilentlyContinue

    Assert-Equal 'contoso' $manifest.Customer 'Kunden'
    Assert-Equal 'da6c31a6-b557-4ac3-9994-7315da06ea3a' $manifest.ClientId 'Standard-app-ID-en fra Install.ps1'
    Assert-Equal ([System.IO.Path]::GetFullPath((Join-Path $folder 'Oppgradering/Eksport'))) $manifest.ExportFolder 'Eksportmappen er relativ til manifestet'
    Assert-Equal 'https://contoso.sharepoint.com/sites/pp' $manifest.Hubs[0].Url 'Adressen uten skråstrek til slutt'
    Assert-Equal @('https://contoso.sharepoint.com/sites/prosjekt1') $manifest.Hubs[0].SampleSites 'Eksempelområdene'
    Assert-Equal @((Join-Path $folder 'Maler/Prosjektmaler/Standard.txt')) $manifest.Sources.ProjectTemplates 'Mønsteret for prosjektmalene er løst opp'
    Assert-Equal @('prod') $manifest.Sources.HubTemplates[0].Hubs 'Hubene malen gjelder'
    Assert-Equal 'TemplateOptions' $manifest.OwnedRows[0].List 'Listen i ownedRows'
    Assert-Equal 0 @($warnings).Count 'Ingen advarsler'
}

Test-Case 'En egen clientId beholdes' {
    $folder = New-TestFolder
    $content = New-ValidManifest
    $content.clientId = '11111111-2222-3333-4444-555555555555'
    $manifest = Read-PP365Manifest -Path (New-ManifestFile $folder $content) -WarningAction SilentlyContinue
    Assert-Equal '11111111-2222-3333-4444-555555555555' $manifest.ClientId 'clientId fra manifestet'
}

Test-Case 'Alle feilene meldes samlet' {
    $folder = New-TestFolder
    $content = [ordered]@{
        manifestVersion = 2
        customer        = 'Contoso AS'
        tenant          = 'contoso.sharepoint.com'
        clientId        = 'ikke-en-guid'
        hubs            = @(
            [ordered]@{ id = 'prod'; url = 'https://fabrikam.sharepoint.com/sites/pp'; role = 'prod'; channel = 'main'; language = 'sv-SE' }
            [ordered]@{ id = 'prod'; url = 'https://contoso.sharepoint.com/sites/pp2'; role = 'test'; channel = 'test'; language = 'nb-NO'; sampleSites = @('https://contoso.sharepoint.com/') }
        )
        sources         = [ordered]@{ hubTemplates = @([ordered]@{ path = 'Maler'; hubs = @('ukjent') }) }
        ownedRows       = @([ordered]@{ list = 'Projects'; keys = @('x') }, [ordered]@{ list = 'DataSources'; keys = @() })
    }
    $path = New-ManifestFile $folder $content
    try {
        Read-PP365Manifest -Path $path -WarningAction SilentlyContinue | Out-Null
        throw 'Manifestet ble godtatt'
    }
    catch {
        $message = $_.Exception.Message
    }
    foreach ($expected in @(
            'manifestVersion 2 er ukjent'
            'customer må være et kortnavn'
            'clientId «ikke-en-guid» er ikke en GUID'
            'exportFolder mangler'
            'url må være https://contoso.sharepoint.com/sites/<navn>'
            'role må være production'
            'language må være nb-NO eller en-US'
            'id «prod» er brukt før'
            'eksempelområdet «https://contoso.sharepoint.com/» er ikke et område'
            'viser til huben «ukjent»'
            'listen «Projects» er ikke en konfigurasjonsliste'
            'keys må ha minst én nøkkel'
        )) {
        Assert-True ($message.Contains($expected)) "Feilmeldingen mangler «$expected»:`n$message"
    }
}

Test-Case 'Advarsler stopper ikke' {
    $folder = New-TestFolder
    $content = New-ValidManifest
    $content.notes = 'skrivefeil'
    $content.hubs[0].channel = 'beta'
    $content.hubs[0].sampleSites = @('https://contoso.sharepoint.com/sites/pp')
    $manifest = Read-PP365Manifest -Path (New-ManifestFile $folder $content) -WarningVariable warnings -WarningAction SilentlyContinue
    $text = @($warnings | ForEach-Object { "$_" }) -join "`n"
    Assert-True ($text.Contains('Ukjent felt i manifestet: notes')) "Advarsel om ukjent felt: $text"
    Assert-True ($text.Contains('kanalen «beta»')) "Advarsel om kanalen: $text"
    Assert-True ($text.Contains('eksempelområdet er huben selv')) "Advarsel om eksempelområdet: $text"
    Assert-True ($text.Contains('treffer ingen filer')) "Advarsel om mønster uten treff: $text"
    Assert-Equal 0 $manifest.Hubs[0].SampleSites.Count 'Huben er ikke et eksempelområde'
}

Test-Case 'Ugyldig JSON og en fil som mangler, stopper' {
    $folder = New-TestFolder
    $path = New-ManifestFile $folder '{ "manifestVersion": 1, '
    Assert-Throws { Read-PP365Manifest -Path $path } 'ikke gyldig JSON' 'Ugyldig JSON'
    Assert-Throws { Read-PP365Manifest -Path (Join-Path $folder 'finnes-ikke.json') } 'Fant ikke manifestet' 'Manglende fil'
}

Test-Case 'Listene i skjemaet er de samme som i config-lists.json' {
    $schema = Get-Content -Raw (Join-Path $PSScriptRoot '../Data/manifest.schema.json') | ConvertFrom-Json
    $config = Get-Content -Raw (Join-Path $PSScriptRoot '../Data/config-lists.json') | ConvertFrom-Json
    Assert-Equal @($config.lists.stem | Sort-Object) @($schema.properties.ownedRows.items.properties.list.enum | Sort-Object) 'ownedRows.list i skjemaet'
}

Complete-Tests
